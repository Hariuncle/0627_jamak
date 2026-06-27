import { Broadcast, UsersThree } from "@phosphor-icons/react"
import type { ReactNode } from "react"

export function Shell({ children }: { readonly children: ReactNode }) {
  return (
    <div className="app-shell">
      <header className="topbar">
        <a href="/" aria-label="실시간 자막 방 홈">
          <Broadcast size={24} />
          <span>실시간 자막 방</span>
        </a>
        <span className="topbar-meta">
          <UsersThree size={18} />
          QR 입장
        </span>
      </header>
      <main>{children}</main>
    </div>
  )
}
