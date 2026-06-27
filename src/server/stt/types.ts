import type { RoomId } from "../../shared/protocol.js"

export type TranscriptCaption = {
  readonly roomId: RoomId
  readonly itemId: string
  readonly text: string
  readonly final: boolean
}

export type TranscriptionStatus = {
  readonly roomId: RoomId
  readonly detail: string
}

export type TranscriptionCallbacks = {
  readonly onCaption: (caption: TranscriptCaption) => void
  readonly onUnavailable: (status: TranscriptionStatus) => void
  readonly onListening: (status: TranscriptionStatus) => void
}

export interface TranscriptionSession {
  start(): Promise<void>
  appendAudio(base64Pcm: string): void
  stop(): void
}

export type TranscriptionFactory = (
  roomId: RoomId,
  callbacks: TranscriptionCallbacks,
) => TranscriptionSession
