import ky from "ky"
import { z } from "zod"
import type { CaptionLanguage } from "../../shared/translation.js"
import { CaptionLanguageEnglishNames, type TranslationRequest } from "../../shared/translation.js"

type TranslationConfig = {
  readonly apiKey: string
  readonly model: string
}

export interface TranslationService {
  translate(request: TranslationRequest): Promise<string>
}

export class TranslationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "TranslationError"
  }
}

const ResponseContentSchema = z
  .object({
    text: z.string().optional(),
  })
  .passthrough()

const ResponseOutputSchema = z
  .object({
    content: z.array(ResponseContentSchema).optional(),
  })
  .passthrough()

const ResponsesApiSchema = z
  .object({
    output_text: z.string().optional(),
    output: z.array(ResponseOutputSchema).optional(),
  })
  .passthrough()

const MockTranslatedCaptions = {
  ko: "",
  en: "English: Presenter audio is delivered as live captions.",
  ja: "日本語: 発表者の音声がリアルタイム字幕として届きます。",
  zh: "中文: 演讲者的声音会作为实时字幕传递。",
  vi: "Tiếng Việt: Âm thanh của người trình bày được gửi thành phụ đề trực tiếp.",
} as const satisfies Record<CaptionLanguage, string>

export class MockTranslationService implements TranslationService {
  async translate(request: TranslationRequest): Promise<string> {
    if (request.targetLanguage === "ko") {
      return request.text
    }
    return MockTranslatedCaptions[request.targetLanguage]
  }
}

export class OpenAiTranslationService implements TranslationService {
  readonly #config: TranslationConfig

  constructor(config: TranslationConfig) {
    this.#config = config
  }

  async translate(request: TranslationRequest): Promise<string> {
    if (request.targetLanguage === "ko") {
      return request.text
    }

    const targetLanguage = CaptionLanguageEnglishNames[request.targetLanguage]
    const response = await ky
      .post("https://api.openai.com/v1/responses", {
        headers: {
          Authorization: `Bearer ${this.#config.apiKey}`,
        },
        json: {
          model: this.#config.model,
          instructions: [
            "Translate Korean live caption text for an accessibility caption screen.",
            `Target language: ${targetLanguage}.`,
            "Return only the translated caption text.",
            "Preserve names, numbers, and technical terms when they are already clear.",
          ].join(" "),
          input: request.text,
        },
        retry: { limit: 1 },
        timeout: 15_000,
      })
      .json<unknown>()

    const translated = extractResponseText(response)
    if (translated === null) {
      throw new TranslationError("번역 응답을 읽을 수 없습니다.")
    }
    return translated
  }
}

function extractResponseText(response: unknown): string | null {
  const parsed = ResponsesApiSchema.safeParse(response)
  if (!parsed.success) {
    return null
  }

  const direct = parsed.data.output_text?.trim()
  if (direct !== undefined && direct.length > 0) {
    return direct
  }

  const chunks =
    parsed.data.output
      ?.flatMap((item) => item.content ?? [])
      .map((content) => content.text?.trim())
      .filter((text) => text !== undefined && text.length > 0) ?? []

  if (chunks.length === 0) {
    return null
  }
  return chunks.join("\n")
}
