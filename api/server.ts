import { createServer } from "node:http"
import { getRequestListener } from "@hono/node-server"
import { createCaptionApp } from "../src/server/app.js"
import { attachCaptionWebSocket } from "../src/server/websocket.js"

const { app, registry } = createCaptionApp()
const server = createServer(getRequestListener(app.fetch))

attachCaptionWebSocket({
  fallbackHost: "localhost",
  registry,
  server,
})

export default server
