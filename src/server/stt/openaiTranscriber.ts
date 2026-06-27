import WebSocket from "ws"
import { z } from "zod"
import type { RoomId } from "../../shared/protocol.js"
import type { TranscriptionCallbacks, TranscriptionSession } from "./types.js"

const OpenAiEventSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("conversation.item.input_audio_transcription.delta"),
    item_id: z.string().optional(),
    delta: z.string(),
  }),
  z.object({
    type: z.literal("conversation.item.input_audio_transcription.completed"),
    item_id: z.string().optional(),
    transcript: z.string(),
  }),
  z.object({
    type: z.literal("session.updated"),
  }),
  z.object({
    type: z.literal("error"),
    error: z.object({
      message: z.string().optional(),
      code: z.string().optional(),
    }),
  }),
])

export type OpenAiTranscriptionConfig = {
  readonly apiKey: string
  readonly sessionModel: string
  readonly transcriptionModel: string
  readonly language: string
  readonly delay: string
  readonly realtimeUrl?: string
}

export class OpenAiTranscriptionSession implements TranscriptionSession {
  readonly #roomId: RoomId
  readonly #config: OpenAiTranscriptionConfig
  readonly #callbacks: TranscriptionCallbacks
  #socket: WebSocket | null = null

  constructor(
    roomId: RoomId,
    config: OpenAiTranscriptionConfig,
    callbacks: TranscriptionCallbacks,
  ) {
    this.#roomId = roomId
    this.#config = config
    this.#callbacks = callbacks
  }

  async start(): Promise<void> {
    const url =
      this.#config.realtimeUrl ??
      `wss://api.openai.com/v1/realtime?model=${encodeURIComponent(this.#config.sessionModel)}`
    const socket = new WebSocket(url, {
      headers: {
        Authorization: `Bearer ${this.#config.apiKey}`,
      },
    })
    this.#socket = socket
    socket.on("message", (data) => this.#handleMessage(data.toString()))
    socket.on("error", () => {
      this.#callbacks.onUnavailable({
        roomId: this.#roomId,
        detail: "OpenAI 실시간 전사 연결에 실패했습니다.",
      })
    })
    await this.#waitForOpen(socket)
    socket.send(JSON.stringify(this.#sessionUpdate()))
  }

  appendAudio(base64Pcm: string): void {
    const socket = this.#socket
    if (socket?.readyState !== WebSocket.OPEN) {
      return
    }
    socket.send(
      JSON.stringify({
        type: "input_audio_buffer.append",
        audio: base64Pcm,
      }),
    )
  }

  stop(): void {
    this.#socket?.close()
    this.#socket = null
  }

  #sessionUpdate(): unknown {
    return {
      type: "session.update",
      session: {
        type: "realtime",
        model: this.#config.sessionModel,
        audio: {
          input: {
            format: {
              type: "audio/pcm",
              rate: 24_000,
            },
            transcription: {
              model: this.#config.transcriptionModel,
              language: this.#config.language,
            },
            turn_detection: {
              type: "server_vad",
              threshold: 0.5,
              prefix_padding_ms: 300,
              silence_duration_ms: 500,
              create_response: false,
              interrupt_response: false,
            },
          },
        },
      },
    }
  }

  #handleMessage(raw: string): void {
    let data: unknown
    try {
      data = JSON.parse(raw)
    } catch (error) {
      if (error instanceof SyntaxError) {
        return
      }
      throw error
    }

    const parsed = OpenAiEventSchema.safeParse(data)
    if (!parsed.success) {
      return
    }

    switch (parsed.data.type) {
      case "session.updated":
        this.#callbacks.onListening({
          roomId: this.#roomId,
          detail: "OpenAI 전사 세션이 준비되었습니다.",
        })
        return
      case "conversation.item.input_audio_transcription.delta":
        this.#callbacks.onCaption({
          roomId: this.#roomId,
          itemId: parsed.data.item_id ?? "live",
          text: parsed.data.delta,
          final: false,
        })
        return
      case "conversation.item.input_audio_transcription.completed":
        this.#callbacks.onCaption({
          roomId: this.#roomId,
          itemId: parsed.data.item_id ?? "live",
          text: parsed.data.transcript,
          final: true,
        })
        return
      case "error":
        this.#callbacks.onUnavailable({
          roomId: this.#roomId,
          detail: parsed.data.error.message ?? "OpenAI 전사 오류가 발생했습니다.",
        })
        return
      default:
        return
    }
  }

  #waitForOpen(socket: WebSocket): Promise<void> {
    return new Promise((resolve, reject) => {
      socket.once("open", resolve)
      socket.once("error", (error) => {
        reject(error)
      })
    })
  }
}
