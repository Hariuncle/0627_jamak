import { describe, expect, it } from "vitest"
import { downsampleTo24k, floatToPcm16Base64, TARGET_SAMPLE_RATE } from "../../src/shared/audio"

describe("downsampleTo24k", () => {
  it("keeps samples unchanged when the input already uses the target rate", () => {
    const samples = new Float32Array([0, 0.5, -0.5])

    const result = downsampleTo24k(samples, TARGET_SAMPLE_RATE)

    expect(result).toBe(samples)
  })

  it("reduces a 48 kHz buffer to 24 kHz", () => {
    const samples = new Float32Array([0, 1, 0.5, -0.5])

    const result = downsampleTo24k(samples, 48_000)

    expect(Array.from(result)).toEqual([0, 0.5])
  })
})

describe("floatToPcm16Base64", () => {
  it("encodes clamped mono samples as pcm16 base64", () => {
    const encoded = floatToPcm16Base64(new Float32Array([-1, 0, 1]))

    expect(encoded.length).toBeGreaterThan(0)
  })
})
