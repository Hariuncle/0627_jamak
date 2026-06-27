import { config as loadEnv } from "dotenv"
import { z } from "zod"

loadEnv({ path: ".env.local", quiet: true })
loadEnv({ quiet: true })

const ServerConfigSchema = z.object({
  port: z.coerce.number().int().positive().default(8787),
  openaiApiKey: z.string().min(1).optional(),
  realtimeSessionModel: z.string().min(1).default("gpt-realtime"),
  realtimeTranscriptionModel: z.string().min(1).default("gpt-realtime-whisper"),
  transcriptionLanguage: z.string().min(2).default("ko"),
  transcriptionDelay: z.string().min(1).default("low"),
  translationModel: z.string().min(1).default("gpt-5.5"),
  sttMode: z.enum(["openai", "mock"]).default("openai"),
})

export type ServerConfig = z.infer<typeof ServerConfigSchema>

export function readServerConfig(): ServerConfig {
  return ServerConfigSchema.parse({
    port: process.env["PORT"],
    openaiApiKey: process.env["OPENAI_API_KEY"],
    realtimeSessionModel: process.env["OPENAI_REALTIME_SESSION_MODEL"],
    realtimeTranscriptionModel: process.env["OPENAI_REALTIME_TRANSCRIPTION_MODEL"],
    transcriptionLanguage: process.env["OPENAI_TRANSCRIPTION_LANGUAGE"],
    transcriptionDelay: process.env["OPENAI_TRANSCRIPTION_DELAY"],
    translationModel: process.env["OPENAI_TRANSLATION_MODEL"],
    sttMode: process.env["STT_MODE"],
  })
}
