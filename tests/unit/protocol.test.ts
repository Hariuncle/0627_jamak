import { describe, expect, it } from "vitest"
import {
  parseClientMessageJson,
  parseRoomId,
  serializeServerMessage,
} from "../../src/shared/protocol"

describe("parseClientMessageJson", () => {
  it("returns a typed join message when JSON matches the protocol", () => {
    const roomId = parseRoomId("abc123")

    const result = parseClientMessageJson(
      JSON.stringify({ type: "join", roomId, role: "presenter" }),
    )

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value.type).toBe("join")
    }
    if (result.ok && result.value.type === "join") {
      expect(result.value.role).toBe("presenter")
    }
  })

  it("returns invalid_message when the role is not supported", () => {
    const result = parseClientMessageJson(
      JSON.stringify({ type: "join", roomId: "abc123", role: "host" }),
    )

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error.kind).toBe("invalid_message")
    }
  })

  it("returns invalid_json when the payload is not JSON", () => {
    const result = parseClientMessageJson("{")

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error.kind).toBe("invalid_json")
    }
  })
})

describe("serializeServerMessage", () => {
  it("serializes a caption event that clients can parse", () => {
    const roomId = parseRoomId("room77")
    const serialized = serializeServerMessage({
      type: "caption",
      roomId,
      itemId: "item-1",
      text: "테스트 자막",
      final: true,
    })

    expect(serialized).toContain("테스트 자막")
  })
})
