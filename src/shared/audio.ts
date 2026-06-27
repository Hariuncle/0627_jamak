export const TARGET_SAMPLE_RATE = 24_000

export function downsampleTo24k(samples: Float32Array, sampleRate: number): Float32Array {
  if (sampleRate === TARGET_SAMPLE_RATE) {
    return samples
  }
  if (sampleRate < TARGET_SAMPLE_RATE) {
    return samples
  }

  const ratio = sampleRate / TARGET_SAMPLE_RATE
  const length = Math.floor(samples.length / ratio)
  const output = new Float32Array(length)
  for (let index = 0; index < length; index += 1) {
    const sourceIndex = Math.floor(index * ratio)
    output[index] = samples[sourceIndex] ?? 0
  }
  return output
}

export function floatToPcm16Base64(samples: Float32Array): string {
  const bytes = new Uint8Array(samples.length * 2)
  const view = new DataView(bytes.buffer)
  for (let index = 0; index < samples.length; index += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[index] ?? 0))
    const value = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff
    view.setInt16(index * 2, Math.round(value), true)
  }
  return encodeBase64(bytes)
}

function encodeBase64(bytes: Uint8Array): string {
  if (typeof btoa === "function") {
    let binary = ""
    const chunkSize = 0x8000
    for (let index = 0; index < bytes.length; index += chunkSize) {
      const chunk = bytes.subarray(index, index + chunkSize)
      binary += String.fromCharCode(...chunk)
    }
    return btoa(binary)
  }
  return Buffer.from(bytes).toString("base64")
}
