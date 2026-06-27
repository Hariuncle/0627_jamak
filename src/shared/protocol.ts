import { z } from "zod"

export const RoleSchema = z.enum(["presenter", "audience"])
export type Role = z.infer<typeof RoleSchema>

export const RoomIdSchema = z
  .string()
  .min(6)
  .max(20)
  .regex(/^[a-z0-9-]+$/)
  .brand<"RoomId">()
export type RoomId = z.infer<typeof RoomIdSchema>
export const DEFAULT_ROOM_ID = RoomIdSchema.parse("main-room")

export const CaptionStatusSchema = z.enum([
  "idle",
  "waiting",
  "presenter_connected",
  "listening",
  "transcribing",
  "stt_unavailable",
  "presenter_stopped",
  "error",
])
export type CaptionStatus = z.infer<typeof CaptionStatusSchema>

const AudioChunkSchema = z.object({
  seq: z.number().int().nonnegative(),
  base64Pcm: z.string().min(1),
})
export type AudioChunk = z.infer<typeof AudioChunkSchema>

export const ClientMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("join"),
    roomId: RoomIdSchema,
    role: RoleSchema,
  }),
  z.object({
    type: z.literal("audio"),
    roomId: RoomIdSchema,
    chunk: AudioChunkSchema,
  }),
  z.object({
    type: z.literal("stop"),
    roomId: RoomIdSchema,
  }),
  z.object({
    type: z.literal("ping"),
    roomId: RoomIdSchema,
  }),
])
export type ClientMessage = z.infer<typeof ClientMessageSchema>

export const ServerMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("room"),
    roomId: RoomIdSchema,
    presenterActive: z.boolean(),
    audienceCount: z.number().int().nonnegative(),
  }),
  z.object({
    type: z.literal("status"),
    roomId: RoomIdSchema,
    status: CaptionStatusSchema,
    detail: z.string().optional(),
  }),
  z.object({
    type: z.literal("caption"),
    roomId: RoomIdSchema,
    itemId: z.string().min(1),
    text: z.string(),
    final: z.boolean(),
  }),
  z.object({
    type: z.literal("error"),
    roomId: RoomIdSchema.optional(),
    code: z.string().min(1),
    message: z.string().min(1),
  }),
  z.object({
    type: z.literal("pong"),
    roomId: RoomIdSchema,
  }),
])
export type ServerMessage = z.infer<typeof ServerMessageSchema>

export type ParseFailure = {
  readonly kind: "invalid_json" | "invalid_message"
  readonly message: string
}

export type ParseResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: ParseFailure }

export function parseRoomId(value: string): RoomId {
  return RoomIdSchema.parse(value)
}

export function parseClientMessageJson(raw: string): ParseResult<ClientMessage> {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch (error) {
    if (error instanceof SyntaxError) {
      return {
        ok: false,
        error: { kind: "invalid_json", message: "메시지 JSON 형식이 올바르지 않습니다." },
      }
    }
    throw error
  }

  const parsed = ClientMessageSchema.safeParse(data)
  if (!parsed.success) {
    return {
      ok: false,
      error: { kind: "invalid_message", message: "지원하지 않는 WebSocket 메시지입니다." },
    }
  }
  return { ok: true, value: parsed.data }
}

export function serializeServerMessage(message: ServerMessage): string {
  return JSON.stringify(ServerMessageSchema.parse(message))
}
