import type { RoomId } from "../../shared/protocol.js"
import type { TranscriptionCallbacks, TranscriptionSession } from "./types.js"

export class MockTranscriptionSession implements TranscriptionSession {
  readonly #roomId: RoomId
  readonly #callbacks: TranscriptionCallbacks
  #chunks = 0

  constructor(roomId: RoomId, callbacks: TranscriptionCallbacks) {
    this.#roomId = roomId
    this.#callbacks = callbacks
  }

  async start(): Promise<void> {
    this.#callbacks.onListening({
      roomId: this.#roomId,
      detail: "테스트 전사 엔진이 연결되었습니다.",
    })
  }

  appendAudio(_base64Pcm: string): void {
    this.#chunks += 1
    if (this.#chunks === 1) {
      this.#callbacks.onCaption({
        roomId: this.#roomId,
        itemId: "mock-1",
        text: "발표자의 음성이 실시간 자막으로 전달됩니다.",
        final: false,
      })
      return
    }
    if (this.#chunks === 2) {
      this.#callbacks.onCaption({
        roomId: this.#roomId,
        itemId: "mock-1",
        text: "발표자의 음성이 실시간 자막으로 전달됩니다.",
        final: true,
      })
    }
  }

  stop(): void {
    this.#chunks = 0
  }
}
