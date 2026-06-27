import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

const serverPort = Number(process.env["PORT"] ?? "8787")

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: `http://localhost:${serverPort}`,
        changeOrigin: true,
      },
      "/ws": {
        target: `ws://localhost:${serverPort}`,
        ws: true,
      },
    },
  },
})
