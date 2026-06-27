import { WebSocket } from "ws"
import {
  type ClientMessage,
  DEFAULT_ROOM_ID,
  parseClientMessageJson,
  type RoomId,
  serializeServerMessage,
} from "../../shared/protocol.js"
import { MockTranscriptionSession } from "../stt/mockTranscriber.js"
import {
  type OpenAiTranscriptionConfig,
  OpenAiTranscriptionSession,
} from "../stt/openaiTranscriber.js"
import type { TranscriptionFactory, TranscriptionSession } from "../stt/types.js"

type Room = {
  readonly id: RoomId
  presenter: WebSocket | null
  readonly audiences: Set<WebSocket>
  transcriber: TranscriptionSession | null
}

type Connection = {
  readonly roomId: RoomId
  readonly role: "presenter" | "audience"
}

type RegistryOptions = {
  readonly sttMode: "openai" | "mock"
  readonly openAiConfig: OpenAiTranscriptionConfig | null
  readonly factory?: TranscriptionFactory
}

export class RoomRegistry {
  readonly #rooms = new Map<RoomId, Room>()
  readonly #connections = new Map<WebSocket, Connection>()
  readonly #options: RegistryOptions

  constructor(options: RegistryOptions) {
    this.#options = options
    this.#rooms.set(DEFAULT_ROOM_ID, createRoom(DEFAULT_ROOM_ID))
  }

  createRoom(): RoomId {
    this.#ensureRoom(DEFAULT_ROOM_ID)
    return DEFAULT_ROOM_ID
  }

  handleSocket(socket: WebSocket): void {
    socket.on("message", (data) => this.#handleRawMessage(socket, data.toString()))
    socket.on("close", () => this.#removeSocket(socket))
    socket.on("error", () => this.#removeSocket(socket))
  }

  #handleRawMessage(socket: WebSocket, raw: string): void {
    const parsed = parseClientMessageJson(raw)
    if (!parsed.ok) {
      this.#send(socket, {
        type: "error",
        code: parsed.error.kind,
        message: parsed.error.message,
      })
      return
    }
    this.#handleClientMessage(socket, parsed.value)
  }

  #handleClientMessage(socket: WebSocket, message: ClientMessage): void {
    switch (message.type) {
      case "join":
        this.#join(socket, message.roomId, message.role)
        return
      case "audio":
        this.#appendAudio(socket, message.roomId, message.chunk.base64Pcm)
        return
      case "stop":
        this.#stopPresenter(socket, message.roomId)
        return
      case "ping":
        this.#send(socket, { type: "pong", roomId: message.roomId })
        return
      default:
        return
    }
  }

  #join(socket: WebSocket, _requestedRoomId: RoomId, role: "presenter" | "audience"): void {
    const roomId = DEFAULT_ROOM_ID
    const room = this.#ensureRoom(roomId)

    this.#removeSocket(socket)
    if (role === "audience") {
      this.#connections.set(socket, { roomId, role })
      room.audiences.add(socket)
      this.#broadcastRoom(room)
      this.#send(socket, {
        type: "status",
        roomId,
        status: "waiting",
        detail: "자막을 기다립니다.",
      })
      return
    }

    if (room.presenter !== null && room.presenter.readyState === WebSocket.OPEN) {
      const previousPresenter = room.presenter
      this.#send(previousPresenter, {
        type: "status",
        roomId,
        status: "presenter_stopped",
        detail: "새 발표자가 연결되어 이전 발표자 연결을 종료했습니다.",
      })
      this.#removeSocket(previousPresenter)
      previousPresenter.close(1000, "presenter replaced")
    }

    this.#connections.set(socket, { roomId, role })
    room.presenter = socket
    room.transcriber = this.#createTranscriber(roomId)
    this.#broadcast(room, { type: "status", roomId, status: "presenter_connected" })
    this.#broadcastRoom(room)
    void room.transcriber.start()
  }

  #ensureRoom(roomId: RoomId): Room {
    const existing = this.#rooms.get(roomId)
    if (existing !== undefined) {
      return existing
    }
    const room = createRoom(roomId)
    this.#rooms.set(roomId, room)
    return room
  }

  #appendAudio(socket: WebSocket, requestedRoomId: RoomId, base64Pcm: string): void {
    const connection = this.#connections.get(socket)
    const roomId = connection?.roomId ?? requestedRoomId
    const room = this.#rooms.get(roomId)
    if (connection?.role !== "presenter" || room === undefined || room.presenter !== socket) {
      this.#send(socket, {
        type: "error",
        roomId,
        code: "not_presenter",
        message: "발표자 연결에서만 음성을 보낼 수 있습니다.",
      })
      return
    }
    room.transcriber?.appendAudio(base64Pcm)
  }

  #stopPresenter(socket: WebSocket, requestedRoomId: RoomId): void {
    const connection = this.#connections.get(socket)
    const roomId = connection?.roomId ?? requestedRoomId
    const room = this.#rooms.get(roomId)
    if (room?.presenter !== socket) {
      return
    }
    room.transcriber?.stop()
    room.transcriber = null
    room.presenter = null
    this.#broadcast(room, { type: "status", roomId, status: "presenter_stopped" })
    this.#broadcastRoom(room)
  }

  #createTranscriber(roomId: RoomId): TranscriptionSession {
    if (this.#options.factory !== undefined) {
      return this.#options.factory(roomId, this.#callbacks())
    }
    if (this.#options.sttMode === "mock" || this.#options.openAiConfig === null) {
      return new MockTranscriptionSession(roomId, this.#callbacks())
    }
    return new OpenAiTranscriptionSession(roomId, this.#options.openAiConfig, this.#callbacks())
  }

  #callbacks() {
    return {
      onCaption: (caption) => {
        const room = this.#rooms.get(caption.roomId)
        if (room !== undefined) {
          this.#broadcast(room, {
            type: "caption",
            roomId: caption.roomId,
            itemId: caption.itemId,
            text: caption.text,
            final: caption.final,
          })
          this.#broadcast(room, { type: "status", roomId: caption.roomId, status: "transcribing" })
        }
      },
      onUnavailable: (status) => {
        const room = this.#rooms.get(status.roomId)
        if (room !== undefined) {
          this.#broadcast(room, {
            type: "status",
            roomId: status.roomId,
            status: "stt_unavailable",
            detail: status.detail,
          })
        }
      },
      onListening: (status) => {
        const room = this.#rooms.get(status.roomId)
        if (room !== undefined) {
          this.#broadcast(room, {
            type: "status",
            roomId: status.roomId,
            status: "listening",
            detail: status.detail,
          })
        }
      },
    } satisfies Parameters<TranscriptionFactory>[1]
  }

  #removeSocket(socket: WebSocket): void {
    const connection = this.#connections.get(socket)
    if (connection === undefined) {
      return
    }
    const room = this.#rooms.get(connection.roomId)
    if (room !== undefined) {
      if (connection.role === "audience") {
        room.audiences.delete(socket)
      } else if (room.presenter === socket) {
        room.transcriber?.stop()
        room.transcriber = null
        room.presenter = null
        this.#broadcast(room, {
          type: "status",
          roomId: room.id,
          status: "presenter_stopped",
        })
      }
      this.#broadcastRoom(room)
    }
    this.#connections.delete(socket)
  }

  #broadcastRoom(room: Room): void {
    this.#broadcast(room, {
      type: "room",
      roomId: room.id,
      presenterActive: room.presenter?.readyState === WebSocket.OPEN,
      audienceCount: room.audiences.size,
    })
  }

  #broadcast(room: Room, message: Parameters<typeof serializeServerMessage>[0]): void {
    if (room.presenter !== null) {
      this.#send(room.presenter, message)
    }
    for (const audience of room.audiences) {
      this.#send(audience, message)
    }
  }

  #send(socket: WebSocket, message: Parameters<typeof serializeServerMessage>[0]): void {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(serializeServerMessage(message))
    }
  }
}

function createRoom(roomId: RoomId): Room {
  return {
    id: roomId,
    presenter: null,
    audiences: new Set(),
    transcriber: null,
  }
}
