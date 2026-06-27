import { z } from "zod"

export const CaptionLanguageValues = ["ko", "en", "ja", "zh", "vi"] as const
export const CaptionLanguageSchema = z.enum(CaptionLanguageValues)
export type CaptionLanguage = z.infer<typeof CaptionLanguageSchema>

export const CaptionLanguageLabels = {
  ko: "한국어 원문",
  en: "English",
  ja: "日本語",
  zh: "中文",
  vi: "Tiếng Việt",
} as const satisfies Record<CaptionLanguage, string>

export const CaptionLanguageEnglishNames = {
  ko: "Korean",
  en: "English",
  ja: "Japanese",
  zh: "Chinese",
  vi: "Vietnamese",
} as const satisfies Record<CaptionLanguage, string>

export const TranslationRequestSchema = z.object({
  text: z.string().min(1).max(2_000),
  targetLanguage: CaptionLanguageSchema,
})
export type TranslationRequest = z.infer<typeof TranslationRequestSchema>
