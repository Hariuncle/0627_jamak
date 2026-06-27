import { Broadcast, ClosedCaptioning, Microphone } from "@phosphor-icons/react"
import { QRCodeSVG } from "qrcode.react"
import { useMemo } from "react"
import { DEFAULT_ROOM_ID, type RoomId } from "../shared/protocol"
import { Shell } from "./components/Shell"
import { AudiencePage } from "./pages/AudiencePage"
import { PresenterPage } from "./pages/PresenterPage"
import { parseRoute, roomUrl } from "./routes"

export function App() {
  const route = useMemo(() => parseRoute(window.location.pathname), [])

  switch (route.kind) {
    case "home":
      return <RolePage roomId={DEFAULT_ROOM_ID} />
    case "role":
      return <RolePage roomId={route.roomId} />
    case "presenter":
      return <PresenterPage roomId={route.roomId} />
    case "audience":
      return <AudiencePage roomId={route.roomId} />
    case "not_found":
      return <NotFoundPage />
    default:
      return <NotFoundPage />
  }
}

function RolePage({ roomId }: { readonly roomId: RoomId }) {
  const url = roomUrl(roomId)
  return (
    <Shell>
      <section className="role-layout">
        <div className="qr-panel" role="img" aria-label="방 QR 코드">
          <QRCodeSVG value={url} size={180} level="M" />
          <p>{url}</p>
        </div>
        <div className="role-copy">
          <p className="eyebrow">하나의 공유 자막방</p>
          <h1>역할을 선택하세요.</h1>
          <p className="lead">
            발표자는 휴대폰 마이크 권한을 허용하고, 청중은 필요한 자막 언어를 선택합니다.
          </p>
          <div className="role-grid">
            <a className="role-card" href={`/r/${roomId}/presenter`}>
              <Microphone size={34} />
              <strong>발표자</strong>
              <span>마이크로 음성을 보냅니다.</span>
            </a>
            <a className="role-card" href={`/r/${roomId}/audience`}>
              <ClosedCaptioning size={34} />
              <strong>청중</strong>
              <span>실시간 자막을 크게 봅니다.</span>
            </a>
          </div>
        </div>
      </section>
    </Shell>
  )
}

function NotFoundPage() {
  return (
    <Shell>
      <section className="hero">
        <p className="eyebrow">방을 찾을 수 없음</p>
        <h1>QR 링크가 올바른지 다시 확인해주세요.</h1>
        <a className="primary-action" href="/">
          <Broadcast size={22} />새 방 만들기
        </a>
      </section>
    </Shell>
  )
}
