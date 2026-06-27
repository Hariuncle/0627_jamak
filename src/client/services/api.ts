import ky from "ky"
import { z } from "zod"
import { type RoomId, RoomIdSchema } from "../../shared/protocol"
import type { CaptionLanguage } from "../../shared/translation"

const CreateRoomResponseSchema = z.object({
  roomId: RoomIdSchema,
})

const TranslateResponseSchema = z.object({
  text: z.string(),
})

export async function createRoom(): Promise<RoomId> {
  const data = await ky.post("/api/rooms").json<unknown>()
  return CreateRoomResponseSchema.parse(data).roomId
}

export async function translateCaption(
  text: string,
  targetLanguage: CaptionLanguage,
): Promise<string> {
  if (targetLanguage === "ko") {
    return text
  }

  const data = await ky
    .post("/api/translate", {
      json: { text, targetLanguage },
      timeout: 15_000,
      retry: { limit: 1 },
    })
    .json<unknown>()
  return TranslateResponseSchema.parse(data).text
}
