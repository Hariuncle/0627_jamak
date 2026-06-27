import {
  type AudioChunk,
  type ClientMessage,
  type Role,
  type RoomId,
  type ServerMessage,
  ServerMessageSchema,
} from "../../shared/protocol"

type CaptionSocketCallbacks = {
  readonly onMessage: (message: ServerMessage) => void
  readonly onOpenChange: (connected: boolean) => void
}

const RECONNECT_DELAY_MS = 1_000
const HEARTBEAT_INTERVAL_MS = 20_000

export class CaptionSocket {
  readonly #roomId: RoomId
  readonly #role: Role
  readonly #callbacks: CaptionSocketCallbacks
  #socket: WebSocket | null = null
  #reconnectTimer: number | null = null
  #heartbeatTimer: number | null = null
  #running = false

  constructor(roomId: RoomId, role: Role, callbacks: CaptionSocketCallbacks) {
    this.#roomId = roomId
    this.#role = role
    this.#callbacks = callbacks
  }

  connect(): void {
    this.#running = true
    this.#clearReconnect()
    this.#openSocket()
  }

  sendAudio(chunk: AudioChunk): boolean {
    return this.#send({ type: "audio", roomId: this.#roomId, chunk })
  }

  stop(): void {
    this.#running = false
    this.#clearReconnect()
    this.#stopHeartbeat()
    this.#send({ type: "stop", roomId: this.#roomId })
    this.#socket?.close()
    this.#socket = null
    this.#callbacks.onOpenChange(false)
  }

  #openSocket(): void {
    const protocol = window.location.protocol === "https:" ? "wss" : "ws"
    const socket = new WebSocket(`${protocol}://${window.location.host}/ws`)
    this.#socket = socket
    socket.addEventListener("open", () => {
      if (this.#socket !== socket) {
        return
      }
      this.#callbacks.onOpenChange(true)
      this.#send({ type: "join", roomId: this.#roomId, role: this.#role })
      this.#startHeartbeat()
    })
    socket.addEventListener("close", () => this.#handleDisconnect(socket))
    socket.addEventListener("error", () => this.#handleDisconnect(socket))
    socket.addEventListener("message", (event) => this.#handleMessage(event.data))
  }

  #handleDisconnect(socket: WebSocket): void {
    if (this.#socket !== socket) {
      return
    }
    this.#stopHeartbeat()
    this.#socket = null
    this.#callbacks.onOpenChange(false)
    if (this.#running) {
      this.#scheduleReconnect()
    }
  }

  #scheduleReconnect(): void {
    if (this.#reconnectTimer !== null) {
      return
    }
    this.#reconnectTimer = window.setTimeout(() => {
      this.#reconnectTimer = null
      if (this.#running) {
        this.#openSocket()
      }
    }, RECONNECT_DELAY_MS)
  }

  #clearReconnect(): void {
    if (this.#reconnectTimer !== null) {
      window.clearTimeout(this.#reconnectTimer)
      this.#reconnectTimer = null
    }
  }

  #startHeartbeat(): void {
    this.#stopHeartbeat()
    this.#heartbeatTimer = window.setInterval(() => {
      this.#send({ type: "ping", roomId: this.#roomId })
    }, HEARTBEAT_INTERVAL_MS)
  }

  #stopHeartbeat(): void {
    if (this.#heartbeatTimer !== null) {
      window.clearInterval(this.#heartbeatTimer)
      this.#heartbeatTimer = null
    }
  }

  #handleMessage(data: unknown): void {
    if (typeof data !== "string") {
      return
    }
    let parsedJson: unknown
    try {
      parsedJson = JSON.parse(data)
    } catch (error) {
      if (error instanceof SyntaxError) {
        return
      }
      throw error
    }
    const parsed = ServerMessageSchema.safeParse(parsedJson)
    if (parsed.success) {
      this.#callbacks.onMessage(parsed.data)
    }
  }

  #send(message: ClientMessage): boolean {
    if (this.#socket?.readyState === WebSocket.OPEN) {
      this.#socket.send(JSON.stringify(message))
      return true
    }
    return false
  }
}
