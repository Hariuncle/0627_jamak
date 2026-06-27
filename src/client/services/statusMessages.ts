import type { CaptionStatus, ServerMessage } from "../../shared/protocol"

export function handleStatusMessage(
  message: ServerMessage,
  setStatus: (status: CaptionStatus) => void,
  setDetail: (detail: string | undefined) => void,
): void {
  if (message.type === "status") {
    setStatus(message.status)
    setDetail(message.detail)
  }
  if (message.type === "error") {
    setStatus("error")
    setDetail(message.message)
  }
}
