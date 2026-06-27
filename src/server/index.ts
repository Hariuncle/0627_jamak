import { serve } from "@hono/node-server"
import { createCaptionApp } from "./app.js"
import { attachCaptionWebSocket } from "./websocket.js"

const { app, config, registry } = createCaptionApp()

const server = serve({
  fetch: app.fetch,
  port: config.port,
})

attachCaptionWebSocket({
  fallbackHost: `localhost:${config.port}`,
  registry,
  server,
})

console.log(`caption server listening on http://localhost:${config.port}`)
