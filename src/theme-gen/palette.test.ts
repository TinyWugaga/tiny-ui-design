import { describe, expect, it } from 'vitest'
import { contrastRatio, hexToRgb, oklabToRgb, rgbToOklab } from './color'
import { extractPalette, type PixelSource } from './palette'

/** Builds an image made of vertical color bands; `bands` = [hex, widthInPx][] */
function bands(spec: [string, number][], height = 40, alpha = 255): PixelSource {
  const width = spec.reduce((n, [, w]) => n + w, 0)
  const data = new Uint8ClampedArray(width * height * 4)
  let x0 = 0
  for (const [hex, w] of spec) {
    const [r, g, b] = hexToRgb(hex)!
    for (let y = 0; y < height; y++)
      for (let x = x0; x < x0 + w; x++) data.set([r, g, b, alpha], (y * width + x) * 4)
    x0 += w
  }
  return { data, width, height }
}

describe('color', () => {
  it('round-trips sRGB through OKLab', () => {
    for (const c of [[0, 0, 0], [255, 255, 255], [83, 58, 253], [16, 185, 129]] as const) expect(oklabToRgb(rgbToOklab([...c]))).toEqual([...c])
  })
  it('computes WCAG contrast', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21)
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 1)
    expect(contrastRatio('red', '#FFFFFF')).toBeNull()
  })
})

describe('extractPalette', () => {
  const spec: [string, number][] = [['#FFFFFF', 120], ['#111827', 40], ['#4F46E5', 30], ['#F59E0B', 10]]

  it('finds the colors of synthetic solid blocks with their shares', () => {
    const p = extractPalette([bands(spec)])
    expect(p.map((e) => e.hex)).toEqual(['#FFFFFF', '#111827', '#4F46E5', '#F59E0B'])
    expect(p[0]!.share).toBeCloseTo(0.6, 2)
    expect(p[2]!.chroma).toBeGreaterThan(p[1]!.chroma)
  })

  it('is deterministic for the same input', () => {
    const many: [string, number][] = Array.from({ length: 14 }, (_, i) => [`#${(i * 18).toString(16).padStart(2, '0')}${(255 - i * 15).toString(16).padStart(2, '0')}80`, 10 + i])
    const a = extractPalette([bands(many)])
    const b = extractPalette([bands(many)])
    expect(a).toEqual(b)
    expect(a.length).toBeGreaterThanOrEqual(8)
    expect(a.length).toBeLessThanOrEqual(12)
  })

  it('merges near-identical colors and ignores transparent pixels', () => {
    const p = extractPalette([bands([['#4F46E5', 50], ['#5047E6', 50]]), bands([['#FF0000', 50]], 40, 0)])
    expect(p).toHaveLength(1)
  })
})

describe('image helpers', async () => {
  const { fitSize, validateFiles } = await import('./image')
  it('fits the long edge to 1568 without upscaling', () => {
    expect(fitSize(3136, 1000)).toEqual({ width: 1568, height: 500 })
    expect(fitSize(800, 600)).toEqual({ width: 800, height: 600 })
  })
  it('validates type, size and count', () => {
    const f = (name: string, type: string, size = 10) => new File([new Uint8Array(size)], name, { type })
    const r = validateFiles([f('a.png', 'image/png'), f('b.gif', 'image/gif'), f('c.jpg', 'image/jpeg', 11 * 1024 * 1024), f('d.webp', 'image/webp'), f('e.png', 'image/png')], 1)
    expect(r.accepted.map((x) => x.name)).toEqual(['a.png', 'd.webp'])
    expect(r.errors).toHaveLength(3)
  })
})
