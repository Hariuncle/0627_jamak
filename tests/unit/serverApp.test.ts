import { describe, expect, it } from "vitest"
import { z } from "zod"
import { createCaptionApp } from "../../src/server/app"
import type { ServerConfig } from "../../src/server/config"
import { parseRoomId } from "../../src/shared/protocol"

const HealthResponseSchema = z.object({
  ok: z.literal(true),
  sttMode: z.enum(["mock", "openai"]),
})

const CreateRoomResponseSchema = z.object({
  roomId: z.string(),
})

const TranslateResponseSchema = z.object({
  text: z.string(),
})

const mockConfig = {
  port: 8787,
  realtimeSessionModel: "gpt-realtime",
  realtimeTranscriptionModel: "gpt-realtime-whisper",
  transcriptionLanguage: "ko",
  transcriptionDelay: "low",
  translationModel: "gpt-5.5",
  sttMode: "mock",
} satisfies ServerConfig

describe("createCaptionApp", () => {
  it("serves health and the shared room when configured for mock STT", async () => {
    // Given
    const { app } = createCaptionApp(mockConfig)

    // When
    const healthResponse = await app.request("/api/health")
    const roomResponse = await app.request("/api/rooms", { method: "POST" })

    // Then
    expect(healthResponse.status).toBe(200)
    expect(HealthResponseSchema.parse(await healthResponse.json())).toEqual({
      ok: true,
      sttMode: "mock",
    })
    expect(roomResponse.status).toBe(200)
    const body = CreateRoomResponseSchema.parse(await roomResponse.json())
    expect(body.roomId).toBe("main-room")
    expect(parseRoomId(body.roomId)).toBe(body.roomId)
  })

  it("translates captions with the mock translator when STT mode is mock", async () => {
    // Given
    const { app } = createCaptionApp(mockConfig)

    // When
    const response = await app.request("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: "발표자의 음성이 실시간 자막으로 전달됩니다.",
        targetLanguage: "en",
      }),
    })

    // Then
    expect(response.status).toBe(200)
    expect(TranslateResponseSchema.parse(await response.json())).toEqual({
      text: "English: Presenter audio is delivered as live captions.",
    })
  })
})
