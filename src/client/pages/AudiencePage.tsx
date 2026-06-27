import { type ChangeEvent, useCallback, useEffect, useRef, useState } from "react"
import type { CaptionStatus, RoomId } from "../../shared/protocol"
import {
  type CaptionLanguage,
  CaptionLanguageLabels,
  CaptionLanguageSchema,
  CaptionLanguageValues,
} from "../../shared/translation"
import { Shell } from "../components/Shell"
import { StatusPill } from "../components/StatusPill"
import { translateCaption } from "../services/api"
import { CaptionSocket } from "../services/captionSocket"
import { handleStatusMessage } from "../services/statusMessages"

type CaptionLine = {
  readonly id: string
  readonly text: string
}

export function AudiencePage({ roomId }: { readonly roomId: RoomId }) {
  const [connected, setConnected] = useState(false)
  const [status, setStatus] = useState<CaptionStatus>("waiting")
  const [detail, setDetail] = useState<string | undefined>()
  const [partial, setPartial] = useState("")
  const [lines, setLines] = useState<readonly CaptionLine[]>([])
  const [large, setLarge] = useState(true)
  const [contrast, setContrast] = useState(false)
  const [language, setLanguage] = useState<CaptionLanguage>("ko")
  const [translating, setTranslating] = useState(false)
  const languageRef = useRef<CaptionLanguage>("ko")

  const appendLine = useCallback((id: string, text: string): void => {
    setLines((current) => [...current.slice(-5), { id, text }])
  }, [])

  const handleFinalCaption = useCallback(
    (itemId: string, text: string): void => {
      const targetLanguage = languageRef.current
      if (targetLanguage === "ko") {
        appendLine(itemId, text)
        setPartial(text)
        return
      }

      setTranslating(true)
      setPartial("번역 중입니다.")
      void translateCaption(text, targetLanguage)
        .then((translated) => {
          if (languageRef.current === targetLanguage) {
            appendLine(itemId, translated)
            setPartial(translated)
          }
        })
        .catch((caught: unknown) => {
          if (caught instanceof Error) {
            setStatus("error")
            setDetail(caught.message)
            return
          }
          throw caught
        })
        .finally(() => {
          if (languageRef.current === targetLanguage) {
            setTranslating(false)
          }
        })
    },
    [appendLine],
  )

  useEffect(() => {
    const socket = new CaptionSocket(roomId, "audience", {
      onOpenChange: setConnected,
      onMessage: (message) => {
        handleStatusMessage(message, setStatus, setDetail)
        if (message.type === "caption") {
          if (message.final) {
            handleFinalCaption(message.itemId, message.text)
          } else {
            setPartial(languageRef.current === "ko" ? message.text : "번역 중입니다.")
          }
        }
      },
    })
    socket.connect()
    return () => socket.stop()
  }, [roomId, handleFinalCaption])

  function handleLanguageChange(event: ChangeEvent<HTMLSelectElement>): void {
    const parsed = CaptionLanguageSchema.safeParse(event.currentTarget.value)
    if (!parsed.success) {
      return
    }
    languageRef.current = parsed.data
    setLanguage(parsed.data)
    setLines([])
    setPartial("")
    setDetail(undefined)
    setTranslating(false)
  }

  return (
    <Shell>
      <section className={`caption-stage ${contrast ? "caption-stage--contrast" : ""}`}>
        <div className="caption-toolbar">
          <StatusPill connected={connected} status={status} detail={detail} />
          <fieldset className="toolbar-controls">
            <legend className="visually-hidden">자막 표시 설정</legend>
            <button type="button" onClick={() => setLarge((value) => !value)}>
              {large ? "기본 글씨" : "큰 글씨"}
            </button>
            <button type="button" onClick={() => setContrast((value) => !value)}>
              {contrast ? "일반 대비" : "고대비"}
            </button>
            <label className="language-select">
              <span>자막 언어</span>
              <select value={language} onChange={handleLanguageChange} aria-label="자막 언어">
                {CaptionLanguageValues.map((value) => (
                  <option key={value} value={value}>
                    {CaptionLanguageLabels[value]}
                  </option>
                ))}
              </select>
            </label>
          </fieldset>
        </div>
        <div className={`caption-live ${large ? "caption-live--large" : ""}`} aria-live="polite">
          {partial.length > 0
            ? partial
            : translating
              ? "번역 중입니다."
              : "발표자의 음성을 기다리고 있습니다."}
        </div>
        <div className="caption-history" role="log" aria-label="완료된 자막">
          {lines.map((line) => (
            <p key={`${line.id}-${line.text}`}>{line.text}</p>
          ))}
        </div>
      </section>
    </Shell>
  )
}
