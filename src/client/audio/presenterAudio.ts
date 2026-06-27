import { downsampleTo24k, floatToPcm16Base64 } from "../../shared/audio"

type PresenterAudioCallbacks = {
  readonly onChunk: (base64Pcm: string) => void
  readonly onError: (message: string) => void
  readonly onLevel: (level: number) => void
}

export type StopPresenterAudio = () => void

export async function startPresenterAudio(
  callbacks: PresenterAudioCallbacks,
): Promise<StopPresenterAudio | null> {
  if (!navigator.mediaDevices?.getUserMedia) {
    callbacks.onError("이 브라우저에서 마이크를 사용할 수 없습니다.")
    return null
  }

  const stream = await requestMicrophone(callbacks)
  if (stream === null) {
    return null
  }
  const audioContext = new AudioContext()
  const source = audioContext.createMediaStreamSource(stream)
  const processor = audioContext.createScriptProcessor(4096, 1, 1)
  let sequence = 0

  processor.onaudioprocess = (event) => {
    sequence += 1
    if (sequence % 2 !== 0) {
      return
    }
    const input = event.inputBuffer.getChannelData(0)
    callbacks.onLevel(calculateAudioLevel(input))
    const downsampled = downsampleTo24k(input, audioContext.sampleRate)
    callbacks.onChunk(floatToPcm16Base64(downsampled))
  }

  source.connect(processor)
  processor.connect(audioContext.destination)

  return () => {
    processor.disconnect()
    source.disconnect()
    for (const track of stream.getTracks()) {
      track.stop()
    }
    void audioContext.close()
  }
}

async function requestMicrophone(callbacks: PresenterAudioCallbacks): Promise<MediaStream | null> {
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    })
  } catch (caught) {
    if (caught instanceof DOMException) {
      callbacks.onError(permissionMessage(caught))
      return null
    }
    throw caught
  }
}

function permissionMessage(error: DOMException): string {
  if (error.name === "NotAllowedError" || error.name === "SecurityError") {
    return "마이크 권한이 필요합니다. 브라우저 권한 창에서 허용을 눌러주세요."
  }
  if (error.name === "NotFoundError") {
    return "사용 가능한 마이크를 찾을 수 없습니다."
  }
  return "마이크를 시작하지 못했습니다."
}

function calculateAudioLevel(samples: Float32Array): number {
  if (samples.length === 0) {
    return 0
  }
  let sumSquares = 0
  for (const sample of samples) {
    sumSquares += sample * sample
  }
  const rms = Math.sqrt(sumSquares / samples.length)
  return Math.min(1, rms * 8)
}
