import { writeFile } from "node:fs/promises"
import WebSocket from "ws"
import { readServerConfig } from "../src/server/config"

const evidencePath = ".omo/evidence/task-6-openai-stt.txt"

async function runSmoke(): Promise<void> {
  const config = readServerConfig()
  if (config.openaiApiKey === undefined) {
    await writeFile(evidencePath, "OPENAI_API_KEY is missing; live smoke skipped.\n")
    return
  }

  const url = `wss://api.openai.com/v1/realtime?model=${encodeURIComponent(config.realtimeSessionModel)}`
  const socket = new WebSocket(url, {
    headers: {
      Authorization: `Bearer ${config.openaiApiKey}`,
    },
  })

  const result = await new Promise<string>((resolve) => {
    let settled = false
    const finish = (message: string): void => {
      if (settled) {
        return
      }
      settled = true
      clearTimeout(timeout)
      socket.close()
      resolve(message)
    }
    const timeout = setTimeout(() => {
      finish("Timed out before OpenAI realtime session acknowledged.\n")
    }, 10_000)

    socket.once("open", () => {
      socket.send(
        JSON.stringify({
          type: "session.update",
          session: {
            type: "realtime",
            model: config.realtimeSessionModel,
            audio: {
              input: {
                format: { type: "audio/pcm", rate: 24_000 },
                transcription: {
                  model: config.realtimeTranscriptionModel,
                  language: config.transcriptionLanguage,
                },
                turn_detection: {
                  type: "server_vad",
                  create_response: false,
                  interrupt_response: false,
                },
              },
            },
          },
        }),
      )
    })
    socket.on("message", (data) => {
      const text = data.toString()
      if (text.includes("session.updated") || text.includes('"type":"error"')) {
        finish(`${redactKey(text)}\n`)
      }
    })
    socket.on("error", (error) => {
      const message = error instanceof Error ? error.message : "unknown websocket error"
      finish(`OpenAI realtime websocket error: ${message}\n`)
    })
  })

  await writeFile(evidencePath, result)
}

function redactKey(value: string): string {
  return value.replace(/sk-[A-Za-z0-9_-]+/g, "sk-redacted")
}

await runSmoke()
