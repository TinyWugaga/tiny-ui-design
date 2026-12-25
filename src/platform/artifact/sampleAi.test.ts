import { describe, expect, it, vi } from 'vitest'
import { AiError } from '../ports'
import { aiJsonSchema, buildPrompt } from '../../theme-gen/prompt'
import { buildScreenPrompt, screenJsonSchema } from '../../screen-gen/prompt'
import type { PaletteEntry } from '../../model'
import { createSampleAi, type SampleLike } from './sampleAi'

const IMAGES = { maxCount: 4, maxInputBytes: 20_000_000, mediaTypes: ['image/png'] }
const palette: PaletteEntry[] = [{ hex: '#336699', share: 0.6 } as PaletteEntry]
const blob = () => new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' })

function fakeSample(opts: { json?: SampleLike['json']; limits?: SampleLike['limits'] } = {}): SampleLike {
  return {
    json: opts.json ?? vi.fn(async () => ({ name: 'ok' })),
    limits: opts.limits ?? (async () => ({ maxPromptBytes: 262144, images: IMAGES })),
  }
}

async function failWith(err: unknown): Promise<AiError> {
  const ai = createSampleAi(async () => fakeSample({ json: async () => Promise.reject(err) }))
  try {
    await ai.analyzeTheme({ images: [blob()], palette }, new AbortController().signal)
  } catch (e) {
    return e as AiError
  }
  throw new Error('expected rejection')
}

describe('artifact sample AiPort', () => {
  describe('status', () => {
    it('is ok when sample can send images', async () => {
      expect(await createSampleAi(async () => fakeSample()).status()).toEqual({ ok: true })
    })

    it('degrades when sample is unavailable', async () => {
      const s = await createSampleAi(async () => null).status()
      expect(s.ok).toBe(false)
      if (!s.ok) expect(s.reason).toMatch(/Claude/)
    })

    it('degrades when limits report no images', async () => {
      const s = await createSampleAi(async () => fakeSample({ limits: async () => ({ maxPromptBytes: 262144 }) })).status()
      expect(s.ok).toBe(false)
    })

    it('degrades when limits rejects', async () => {
      const s = await createSampleAi(async () => fakeSample({ limits: () => Promise.reject({ code: 'upstream_error', message: 'x' }) })).status()
      expect(s.ok).toBe(false)
    })
  })

  describe('analyzeTheme', () => {
    it('sends prompt with schema, images, signal and no cache, and returns the raw value', async () => {
      const raw = { name: 'Ocean', rounded: { sm: 4 } }
      const json = vi.fn(async () => raw)
      const ai = createSampleAi(async () => fakeSample({ json }))
      const images = [blob(), blob()]
      const signal = new AbortController().signal

      expect(await ai.analyzeTheme({ images, palette }, signal)).toBe(raw)

      const [prompt, options] = json.mock.calls[0] as unknown as [string, Record<string, unknown>]
      expect(prompt.startsWith(buildPrompt(palette, 2))).toBe(true)
      expect(prompt).toContain(JSON.stringify(aiJsonSchema()))
      expect(prompt).toMatch(/只輸出.*JSON/)
      expect(options).toEqual({ images, signal, cache: false })
    })

    it('sends the screen prompt with its schema and one image', async () => {
      const json = vi.fn(async () => ({ elements: [] }))
      const image = blob()
      const signal = new AbortController().signal
      await createSampleAi(async () => fakeSample({ json })).analyzeScreen({ image, width: 800, height: 600, flatColors: [] }, signal)
      const [prompt, options] = json.mock.calls[0] as unknown as [string, Record<string, unknown>]
      expect(prompt.startsWith(buildScreenPrompt(800, 600, []))).toBe(true)
      expect(prompt).toContain(JSON.stringify(screenJsonSchema()))
      expect(options).toEqual({ images: [image], signal, cache: false })
    })

    it('throws FORBIDDEN when sample is unavailable', async () => {
      const ai = createSampleAi(async () => null)
      await expect(ai.analyzeTheme({ images: [blob()], palette }, new AbortController().signal)).rejects.toMatchObject({ code: 'FORBIDDEN' })
    })

    it.each([
      ['cancelled', 'CANCELLED'],
      ['not_granted', 'FORBIDDEN'],
      ['sampling_disabled', 'FORBIDDEN'],
      ['not_declared', 'FORBIDDEN'],
      ['images_unavailable', 'FORBIDDEN'],
      ['capability_disabled', 'FORBIDDEN'],
      ['session_expired', 'FORBIDDEN'],
      ['invalid_json', 'INVALID_OUTPUT'],
      ['empty_completion', 'INVALID_OUTPUT'],
      ['rate_limited', 'RATE_LIMITED'],
      ['image_rejected', 'BAD_REQUEST'],
      ['prompt_too_large', 'BAD_REQUEST'],
      ['invalid_request', 'BAD_REQUEST'],
      ['upstream_error', 'UNKNOWN'],
      ['something_new', 'UNKNOWN'],
    ])('maps %s to %s with a user-facing message', async (sampleCode, aiCode) => {
      const e = await failWith({ code: sampleCode, message: 'dev text' })
      expect(e).toBeInstanceOf(AiError)
      expect(e.code).toBe(aiCode)
      expect(e.forUser).toBe(true)
      expect(e.message).not.toBe('dev text')
      expect(e.message).toMatch(/[一-鿿]/)
    })

    it('tells the user to try again later on rate_limited', async () => {
      const e = await failWith({ code: 'rate_limited', message: 'slow down' })
      expect(e.message).toMatch(/稍後/)
    })

    it('calls sample once on rate_limited without retrying', async () => {
      const json = vi.fn(() => Promise.reject({ code: 'rate_limited', message: 'x' }))
      const ai = createSampleAi(async () => fakeSample({ json }))
      await expect(ai.analyzeTheme({ images: [blob()], palette }, new AbortController().signal)).rejects.toBeInstanceOf(AiError)
      expect(json).toHaveBeenCalledTimes(1)
    })

    it('maps non-sample rejections to UNKNOWN', async () => {
      const e = await failWith(new Error('boom'))
      expect(e.code).toBe('UNKNOWN')
    })
  })
})
