import { type RoomId, RoomIdSchema } from "../shared/protocol"

export type AppRoute =
  | { readonly kind: "home" }
  | { readonly kind: "role"; readonly roomId: RoomId }
  | { readonly kind: "presenter"; readonly roomId: RoomId }
  | { readonly kind: "audience"; readonly roomId: RoomId }
  | { readonly kind: "not_found" }

export function parseRoute(pathname: string): AppRoute {
  const parts = pathname.split("/").filter(Boolean)
  const roomPart = parts[1]
  if (parts.length === 0) {
    return { kind: "home" }
  }
  if (parts[0] !== "r" || roomPart === undefined) {
    return { kind: "not_found" }
  }
  const parsed = RoomIdSchema.safeParse(roomPart)
  if (!parsed.success) {
    return { kind: "not_found" }
  }
  const mode = parts[2]
  if (mode === undefined) {
    return { kind: "role", roomId: parsed.data }
  }
  if (mode === "presenter") {
    return { kind: "presenter", roomId: parsed.data }
  }
  if (mode === "audience") {
    return { kind: "audience", roomId: parsed.data }
  }
  return { kind: "not_found" }
}

export function roomUrl(roomId: RoomId): string {
  return `${window.location.origin}/r/${roomId}`
}
