import { Hono } from "hono"
import { TranslationRequestSchema } from "../shared/translation.js"
import { readServerConfig, type ServerConfig } from "./config.js"
import { RoomRegistry } from "./rooms/roomRegistry.js"
import {
  MockTranslationService,
  OpenAiTranslationService,
  TranslationError,
  type TranslationService,
} from "./translation/translator.js"

export type CaptionApp = {
  readonly app: Hono
  readonly config: ServerConfig
  readonly registry: RoomRegistry
}

export function createCaptionApp(config = readServerConfig()): CaptionApp {
  const app = new Hono()
  const registry = new RoomRegistry({
    sttMode: config.sttMode,
    openAiConfig:
      config.openaiApiKey === undefined
        ? null
        : {
            apiKey: config.openaiApiKey,
            sessionModel: config.realtimeSessionModel,
            transcriptionModel: config.realtimeTranscriptionModel,
            language: config.transcriptionLanguage,
            delay: config.transcriptionDelay,
          },
  })
  const translator = createTranslationService(config)

  app.get("/api/health", (context) =>
    context.json({
      ok: true,
      sttMode: config.openaiApiKey === undefined ? "mock" : config.sttMode,
    }),
  )

  app.post("/api/rooms", (context) => context.json({ roomId: registry.createRoom() }))

  app.post("/api/translate", async (context) => {
    const body = await readRequestJson(context.req)
    const parsed = TranslationRequestSchema.safeParse(body)
    if (!parsed.success) {
      return context.json({ message: "번역 요청 형식이 올바르지 않습니다." }, 400)
    }

    try {
      const text = await translator.translate(parsed.data)
      return context.json({ text })
    } catch (caught) {
      if (caught instanceof TranslationError) {
        return context.json({ message: caught.message }, 502)
      }
      throw caught
    }
  })

  return { app, config, registry }
}

function createTranslationService(config: ServerConfig): TranslationService {
  if (config.openaiApiKey === undefined || config.sttMode === "mock") {
    return new MockTranslationService()
  }
  return new OpenAiTranslationService({
    apiKey: config.openaiApiKey,
    model: config.translationModel,
  })
}

type JsonRequest = {
  readonly json: () => Promise<unknown>
}

async function readRequestJson(request: JsonRequest): Promise<unknown> {
  try {
    return await request.json()
  } catch (caught) {
    if (caught instanceof SyntaxError) {
      return undefined
    }
    throw caught
  }
}
