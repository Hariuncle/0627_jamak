import { CircleNotch, WarningCircle, WifiHigh, WifiSlash } from "@phosphor-icons/react"
import type { CaptionStatus } from "../../shared/protocol"

type StatusPillProps = {
  readonly connected: boolean
  readonly status: CaptionStatus
  readonly detail: string | undefined
}

export function StatusPill({ connected, status, detail }: StatusPillProps) {
  const label = statusLabel(status, connected)
  const Icon = connected ? WifiHigh : WifiSlash
  const tone = status === "error" || status === "stt_unavailable" ? "danger" : "normal"

  return (
    <div className={`status-pill status-pill--${tone}`} aria-live="polite">
      {tone === "danger" ? <WarningCircle size={18} /> : <Icon size={18} />}
      <span>{label}</span>
      {status === "transcribing" ? <CircleNotch className="status-spin" size={16} /> : null}
      {detail === undefined ? null : <small>{detail}</small>}
    </div>
  )
}

function statusLabel(status: CaptionStatus, connected: boolean): string {
  if (!connected) {
    return "서버 연결 대기"
  }
  switch (status) {
    case "idle":
      return "준비"
    case "waiting":
      return "발표자 대기"
    case "presenter_connected":
      return "발표자 연결"
    case "listening":
      return "음성 수신 중"
    case "transcribing":
      return "자막 생성 중"
    case "stt_unavailable":
      return "전사 사용 불가"
    case "presenter_stopped":
      return "발표 종료"
    case "error":
      return "오류"
    default:
      return "상태 확인 중"
  }
}
