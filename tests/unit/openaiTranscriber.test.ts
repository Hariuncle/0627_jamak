import type { AddressInfo } from "node:net"
import { afterEach, describe, expect, it } from "vitest"
import { WebSocketServer } from "ws"
import {
  type OpenAiTranscriptionConfig,
  OpenAiTranscriptionSession,
} from "../../src/server/stt/openaiTranscriber"
import type { TranscriptionCallbacks } from "../../src/server/stt/types"
import { parseRoomId } from "../../src/shared/protocol"

type RealtimeHarness = {
  readonly close: () => Promise<void>
  readonly messages: string[]
  readonly url: string
  readonly waitForMessageCount: (count: number) => Promise<void>
}

const harnesses: RealtimeHarness[] = []

afterEach(async () => {
  await Promise.all(harnesses.splice(0).map((harness) => harness.close()))
})

describe("OpenAiTranscriptionSession", () => {
  it("does not manually commit while server VAD handles turn detection", async () => {
    // Given
    const harness = await createRealtimeHarness()
    const session = new OpenAiTranscriptionSession(
      parseRoomId("main-room"),
      testConfig(harness.url),
      noopCallbacks(),
    )

    // When
    await session.start()
    await harness.waitForMessageCount(1)
    session.appendAudio(Buffer.alloc(4_800).toString("base64"))
    session.appendAudio(Buffer.alloc(48_000).toString("base64"))
    await harness.waitForMessageCount(3)
    session.stop()

    // Then
    expect(countMessageType(harness.messages, "input_audio_buffer.append")).toBe(2)
    expect(countMessageType(harness.messages, "input_audio_buffer.commit")).toBe(0)
  })
})

async function createRealtimeHarness(): Promise<RealtimeHarness> {
  const server = new WebSocketServer({ port: 0 })
  const messages: string[] = []
  const waiters: Array<() => void> = []
  server.on("connection", (socket) => {
    socket.on("message", (data) => {
      const message = data.toString()
      messages.push(message)
      for (const resolve of waiters.splice(0)) {
        resolve()
      }
      if (message.includes('"session.update"')) {
        socket.send(JSON.stringify({ type: "session.updated" }))
      }
    })
  })
  await new Promise<void>((resolve) => {
    server.once("listening", () => resolve())
  })
  const address = server.address()
  if (!isAddressInfo(address)) {
    throw new Error("테스트 WebSocket 서버 주소를 확인할 수 없습니다.")
  }
  const harness = {
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error instanceof Error) {
            reject(error)
            return
          }
          resolve()
        })
      }),
    messages,
    url: `ws://127.0.0.1:${address.port}`,
    waitForMessageCount: (count: number) => waitForMessageCount(messages, waiters, count),
  } satisfies RealtimeHarness
  harnesses.push(harness)
  return harness
}

function isAddressInfo(address: AddressInfo | string | null): address is AddressInfo {
  return typeof address === "object" && address !== null
}

function testConfig(realtimeUrl: string): OpenAiTranscriptionConfig {
  return {
    apiKey: "test-key",
    delay: "low",
    language: "ko",
    realtimeUrl,
    sessionModel: "gpt-realtime",
    transcriptionModel: "gpt-realtime-whisper",
  }
}

function noopCallbacks(): TranscriptionCallbacks {
  return {
    onCaption: () => undefined,
    onListening: () => undefined,
    onUnavailable: () => undefined,
  }
}

function countMessageType(messages: readonly string[], type: string): number {
  return messages.filter((message) => message.includes(`"type":"${type}"`)).length
}

function waitForMessageCount(
  messages: readonly string[],
  waiters: Array<() => void>,
  count: number,
): Promise<void> {
  if (messages.length >= count) {
    return Promise.resolve()
  }
  return new Promise((resolve) => {
    const check = (): void => {
      if (messages.length >= count) {
        resolve()
        return
      }
      waiters.push(check)
    }
    waiters.push(check)
  })
}
