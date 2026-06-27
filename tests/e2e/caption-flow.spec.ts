import { mkdir } from "node:fs/promises"
import { expect, test } from "@playwright/test"

const evidenceDir = ".omo/evidence"

test.beforeAll(async () => {
  await mkdir(evidenceDir, { recursive: true })
})

test("mobile users enter the shared room by QR and choose presenter or audience", async ({
  page,
}) => {
  await page.goto("/")
  await expect(page.getByRole("link", { name: /발표자/ })).toBeVisible()
  await expect(page.getByRole("link", { name: /청중/ })).toBeVisible()
  await expect(page.locator("svg").first()).toBeVisible()
  await page.screenshot({ path: `${evidenceDir}/task-3-qr-role-flow.png`, fullPage: true })

  await page.getByRole("link", { name: /발표자/ }).click()
  await expect(page).toHaveURL(/\/r\/main-room\/presenter$/)
  await expect(page.getByRole("button", { name: "마이크 권한 허용" })).toBeVisible()
})

test("audience receives translated captions from the shared room websocket", async ({
  page,
  context,
}) => {
  await page.goto("/")
  const roomPath = "/r/main-room"
  const roomId = "main-room"

  const audience = await context.newPage()
  await audience.goto(`${roomPath}/audience`)
  await expect(audience.getByText("발표자의 음성을 기다리고 있습니다.")).toBeVisible()
  await audience.getByLabel("자막 언어").selectOption("en")

  await page.evaluate(async (activeRoomId) => {
    const protocol = window.location.protocol === "https:" ? "wss" : "ws"
    const socket = new WebSocket(`${protocol}://${window.location.host}/ws`)
    await new Promise<void>((resolve, reject) => {
      socket.addEventListener("open", () => resolve(), { once: true })
      socket.addEventListener("error", () => reject(new Error("websocket failed")), { once: true })
    })
    socket.send(JSON.stringify({ type: "join", roomId: activeRoomId, role: "presenter" }))
    const base64Pcm = btoa(String.fromCharCode(0, 0, 0, 0, 0, 0))
    socket.send(
      JSON.stringify({ type: "audio", roomId: activeRoomId, chunk: { seq: 1, base64Pcm } }),
    )
    socket.send(
      JSON.stringify({ type: "audio", roomId: activeRoomId, chunk: { seq: 2, base64Pcm } }),
    )
  }, roomId)

  await expect(
    audience
      .locator(".caption-live")
      .getByText("English: Presenter audio is delivered as live captions."),
  ).toBeVisible()
  await audience.screenshot({ path: `${evidenceDir}/task-7-audience-captions.png`, fullPage: true })
})

test("new presenter replaces a stale presenter before audio is transcribed", async ({
  page,
  context,
}) => {
  const roomId = "main-room"
  const audience = await context.newPage()
  await audience.goto("/r/main-room/audience")
  await expect(audience.getByText("발표자의 음성을 기다리고 있습니다.")).toBeVisible()

  await page.goto("/")
  await page.evaluate(async (activeRoomId) => {
    const protocol = window.location.protocol === "https:" ? "wss" : "ws"
    const url = `${protocol}://${window.location.host}/ws`
    const openSocket = async (): Promise<WebSocket> => {
      const socket = new WebSocket(url)
      await new Promise<void>((resolve, reject) => {
        socket.addEventListener("open", () => resolve(), { once: true })
        socket.addEventListener("error", () => reject(new Error("websocket failed")), {
          once: true,
        })
      })
      return socket
    }
    const waitForServerMessage = async (socket: WebSocket): Promise<void> => {
      await new Promise<void>((resolve) => {
        socket.addEventListener("message", () => resolve(), { once: true })
      })
    }

    const stalePresenter = await openSocket()
    stalePresenter.send(JSON.stringify({ type: "join", roomId: activeRoomId, role: "presenter" }))
    await waitForServerMessage(stalePresenter)

    const activePresenter = await openSocket()
    activePresenter.send(JSON.stringify({ type: "join", roomId: activeRoomId, role: "presenter" }))
    await waitForServerMessage(activePresenter)

    const base64Pcm = btoa(String.fromCharCode(0, 0, 0, 0, 0, 0))
    activePresenter.send(
      JSON.stringify({ type: "audio", roomId: activeRoomId, chunk: { seq: 1, base64Pcm } }),
    )
    activePresenter.send(
      JSON.stringify({ type: "audio", roomId: activeRoomId, chunk: { seq: 2, base64Pcm } }),
    )
    stalePresenter.close()
    activePresenter.close()
  }, roomId)

  await expect(
    audience.locator(".caption-live").getByText("발표자의 음성이 실시간 자막으로 전달됩니다."),
  ).toBeVisible()
})

test("legacy room links still enter the shared room", async ({ page, context }) => {
  const legacyRoomId = "legacy-room"
  const audience = await context.newPage()
  await audience.goto(`/r/${legacyRoomId}/audience`)
  await expect(audience.getByText("발표자의 음성을 기다리고 있습니다.")).toBeVisible()

  await page.goto("/")
  await page.evaluate(async (activeRoomId) => {
    const protocol = window.location.protocol === "https:" ? "wss" : "ws"
    const socket = new WebSocket(`${protocol}://${window.location.host}/ws`)
    await new Promise<void>((resolve, reject) => {
      socket.addEventListener("open", () => resolve(), { once: true })
      socket.addEventListener("error", () => reject(new Error("websocket failed")), {
        once: true,
      })
    })
    socket.send(JSON.stringify({ type: "join", roomId: activeRoomId, role: "presenter" }))
    await new Promise<void>((resolve) => {
      socket.addEventListener("message", () => resolve(), { once: true })
    })

    const base64Pcm = btoa(String.fromCharCode(0, 0, 0, 0, 0, 0))
    socket.send(
      JSON.stringify({ type: "audio", roomId: activeRoomId, chunk: { seq: 1, base64Pcm } }),
    )
    socket.send(
      JSON.stringify({ type: "audio", roomId: activeRoomId, chunk: { seq: 2, base64Pcm } }),
    )
  }, legacyRoomId)

  await expect(
    audience.locator(".caption-live").getByText("발표자의 음성이 실시간 자막으로 전달됩니다."),
  ).toBeVisible()
})

test("presenter sees microphone input and caption delivery feedback on mobile", async ({
  page,
  context,
}) => {
  const audience = await context.newPage()
  await audience.goto("/r/main-room/audience")
  await expect(audience.getByText("발표자의 음성을 기다리고 있습니다.")).toBeVisible()

  await page.goto("/r/main-room/presenter")
  await expect(page.getByText("청중 1명")).toBeVisible()
  await page.getByRole("button", { name: "마이크 권한 허용" }).click()

  await expect(page.getByText("마이크 입력")).toBeVisible()
  await expect(page.getByText(/송출 [1-9]\d*개/)).toBeVisible()
  await expect(page.getByText("최근 자막")).toBeVisible()
  await expect(page.getByText("발표자의 음성이 실시간 자막으로 전달됩니다.")).toBeVisible()
  await page.screenshot({ path: `${evidenceDir}/task-8-presenter-feedback.png`, fullPage: true })
})
