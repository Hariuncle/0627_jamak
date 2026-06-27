import { Microphone, SpeakerHigh } from "@phosphor-icons/react"
import { useCallback, useEffect, useRef, useState } from "react"
import type { AudioChunk, CaptionStatus, RoomId, ServerMessage } from "../../shared/protocol"
import { type StopPresenterAudio, startPresenterAudio } from "../audio/presenterAudio"
import { Shell } from "../components/Shell"
import { StatusPill } from "../components/StatusPill"
import { CaptionSocket } from "../services/captionSocket"
import { handleStatusMessage } from "../services/statusMessages"

export function PresenterPage({ roomId }: { readonly roomId: RoomId }) {
  const [connected, setConnected] = useState(false)
  const [status, setStatus] = useState<CaptionStatus>("idle")
  const [detail, setDetail] = useState<string | undefined>()
  const [streaming, setStreaming] = useState(false)
  const [transcriptionReady, setTranscriptionReady] = useState(false)
  const [inputLevel, setInputLevel] = useState(0)
  const [chunksSent, setChunksSent] = useState(0)
  const [audienceCount, setAudienceCount] = useState(0)
  const [captionPreview, setCaptionPreview] = useState("아직 생성된 자막이 없습니다.")
  const socketRef = useRef<CaptionSocket | null>(null)
  const stopAudioRef = useRef<StopPresenterAudio | null>(null)
  const seqRef = useRef(0)

  const handlePresenterMessage = useCallback((message: ServerMessage): void => {
    handleStatusMessage(message, setStatus, setDetail)
    switch (message.type) {
      case "room":
        setAudienceCount(message.audienceCount)
        return
      case "caption":
        setCaptionPreview(message.text)
        return
      case "status":
        setTranscriptionReady(message.status === "listening" || message.status === "transcribing")
        return
      case "error":
        stopAudioRef.current?.()
        stopAudioRef.current = null
        setStreaming(false)
        setInputLevel(0)
        setTranscriptionReady(false)
        return
      case "pong":
        return
    }
  }, [])

  useEffect(() => {
    const socket = new CaptionSocket(roomId, "presenter", {
      onOpenChange: (isConnected) => {
        setConnected(isConnected)
        if (!isConnected) {
          setTranscriptionReady(false)
        }
      },
      onMessage: handlePresenterMessage,
    })
    socket.connect()
    socketRef.current = socket
    return () => {
      stopAudioRef.current?.()
      socket.stop()
    }
  }, [roomId, handlePresenterMessage])

  async function handleStart(): Promise<void> {
    if (!transcriptionReady) {
      setStatus("idle")
      setDetail("전사 세션이 준비된 뒤 마이크를 시작할 수 있습니다.")
      return
    }
    setDetail(undefined)
    setChunksSent(0)
    setCaptionPreview("자막 생성을 기다리고 있습니다.")
    const stopAudio = await startPresenterAudio({
      onError: (message) => {
        setStatus("error")
        setDetail(message)
      },
      onLevel: setInputLevel,
      onChunk: (base64Pcm) => {
        seqRef.current += 1
        const chunk: AudioChunk = { seq: seqRef.current, base64Pcm }
        if (socketRef.current?.sendAudio(chunk) === true) {
          setChunksSent((current) => current + 1)
        }
      },
    })
    if (stopAudio === null) {
      setStreaming(false)
      setInputLevel(0)
      return
    }
    stopAudioRef.current = stopAudio
    setStreaming(true)
    setStatus("listening")
  }

  function handleStop(): void {
    stopAudioRef.current?.()
    stopAudioRef.current = null
    socketRef.current?.stop()
    setStreaming(false)
    setInputLevel(0)
    setStatus("presenter_stopped")
  }

  const inputPercent = Math.round(inputLevel * 100)
  const inputLabel = streaming ? (inputPercent > 4 ? "감지됨" : "대기 중") : "꺼짐"
  const canStart = connected && transcriptionReady
  const startLabel = streaming ? "마이크 사용 중" : canStart ? "마이크 권한 허용" : "전사 준비 중"

  return (
    <Shell>
      <section className="operator-view">
        <StatusPill connected={connected} status={status} detail={detail} />
        <div className="operator-card">
          <SpeakerHigh size={42} />
          <p className="eyebrow">발표자 모드</p>
          <h1>마이크 권한을 허용하면 자막 송출이 시작됩니다.</h1>
          <p className="lead">
            휴대폰을 발표자 가까이에 두고, 권한 창에서 마이크 사용을 허용하세요.
          </p>
          <div className="action-row">
            <button
              className="primary-action"
              type="button"
              onClick={handleStart}
              disabled={streaming || !canStart}
            >
              <Microphone size={22} />
              {startLabel}
            </button>
            <button
              className="secondary-action"
              type="button"
              onClick={handleStop}
              disabled={!streaming}
            >
              송출 중지
            </button>
          </div>
          <dl className="presenter-telemetry" aria-label="발표자 송출 상태">
            <div className="telemetry-item telemetry-item--wide">
              <dt>마이크 입력</dt>
              <dd>
                <strong>{inputLabel}</strong>
                <meter
                  className="level-meter"
                  aria-label="마이크 입력"
                  min={0}
                  max={100}
                  value={inputPercent}
                />
              </dd>
            </div>
            <div className="telemetry-item">
              <dt>송출</dt>
              <dd>송출 {chunksSent}개</dd>
            </div>
            <div className="telemetry-item">
              <dt>청중</dt>
              <dd>청중 {audienceCount}명</dd>
            </div>
            <div className="telemetry-item telemetry-item--wide">
              <dt>최근 자막</dt>
              <dd className="caption-preview">{captionPreview}</dd>
            </div>
          </dl>
        </div>
      </section>
    </Shell>
  )
}
