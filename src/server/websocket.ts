import type { ServerType } from "@hono/node-server"
import { WebSocketServer } from "ws"
import type { RoomRegistry } from "./rooms/roomRegistry.js"

type AttachWebSocketOptions = {
  readonly fallbackHost: string
  readonly registry: RoomRegistry
  readonly server: ServerType
}

export function attachCaptionWebSocket(options: AttachWebSocketOptions): WebSocketServer {
  const wsServer = new WebSocketServer({ noServer: true })
  wsServer.on("connection", (socket) => options.registry.handleSocket(socket))

  options.server.on("upgrade", (request, socket, head) => {
    const host = request.headers.host ?? options.fallbackHost
    const url = new URL(request.url ?? "/", `http://${host}`)
    if (url.pathname !== "/ws") {
      socket.destroy()
      return
    }
    wsServer.handleUpgrade(request, socket, head, (ws) => {
      wsServer.emit("connection", ws, request)
    })
  })

  return wsServer
}
