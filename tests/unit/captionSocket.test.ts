import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { CaptionSocket } from "../../src/client/services/captionSocket"
import { parseRoomId } from "../../src/shared/protocol"

class TestWebSocket extends EventTarget {
  static readonly CONNECTING = 0
  static readonly OPEN = 1
  static readonly CLOSING = 2
  static readonly CLOSED = 3
  static instances: TestWebSocket[] = []

  readonly sent: string[] = []
  readyState = TestWebSocket.CONNECTING

  constructor(readonly url: string) {
    super()
    TestWebSocket.instances.push(this)
  }

  open(): void {
    this.readyState = TestWebSocket.OPEN
    this.dispatchEvent(new Event("open"))
  }

  fail(): void {
    this.readyState = TestWebSocket.CLOSED
    this.dispatchEvent(new Event("close"))
  }

  send(data: string): void {
    this.sent.push(data)
  }

  close(): void {
    this.readyState = TestWebSocket.CLOSED
    this.dispatchEvent(new Event("close"))
  }
}

describe("CaptionSocket", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    TestWebSocket.instances = []
    vi.stubGlobal("WebSocket", TestWebSocket)
    window.history.replaceState(null, "", "/r/main-room/audience")
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it("rejoins the audience room when the WebSocket closes unexpectedly", async () => {
    // Given
    const onOpenChange = vi.fn()
    const socket = new CaptionSocket(parseRoomId("main-room"), "audience", {
      onOpenChange,
      onMessage: vi.fn(),
    })

    // When
    socket.connect()
    expect(TestWebSocket.instances).toHaveLength(1)
    TestWebSocket.instances[0]?.open()
    TestWebSocket.instances[0]?.fail()
    await vi.advanceTimersByTimeAsync(1_000)
    TestWebSocket.instances[1]?.open()

    // Then
    expect(TestWebSocket.instances).toHaveLength(2)
    expect(onOpenChange).toHaveBeenLastCalledWith(true)
    expect(TestWebSocket.instances[1]?.sent).toEqual([
      JSON.stringify({ type: "join", roomId: "main-room", role: "audience" }),
    ])
  })

  it("keeps a long audience session active with periodic ping messages", async () => {
    // Given
    const socket = new CaptionSocket(parseRoomId("main-room"), "audience", {
      onOpenChange: vi.fn(),
      onMessage: vi.fn(),
    })

    // When
    socket.connect()
    TestWebSocket.instances[0]?.open()
    await vi.advanceTimersByTimeAsync(20_000)

    // Then
    expect(TestWebSocket.instances[0]?.sent).toContain(
      JSON.stringify({ type: "ping", roomId: "main-room" }),
    )
  })
})
