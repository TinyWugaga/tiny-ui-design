import type { PaletteEntry } from '../model'
import { chroma, labDistance, oklabToRgb, rgbToHex, rgbToOklab, type Lab } from './color'

export interface PixelSource {
  data: Uint8ClampedArray
  width: number
  height: number
}

export const MAX_SAMPLES_PER_IMAGE = 50_000
export const K = 10
export const MERGE_DISTANCE = 0.04
const MAX_ITERATIONS = 24

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Evenly spaced opaque samples (alpha ≥ 128), at most `max` per image, as OKLab. */
export function samplePixels(src: PixelSource, max = MAX_SAMPLES_PER_IMAGE): Lab[] {
  const total = src.width * src.height
  const stride = Math.max(1, Math.ceil(total / max))
  const out: Lab[] = []
  for (let i = 0; i < total; i += stride) {
    const o = i * 4
    if (src.data[o + 3]! < 128) continue
    out.push(rgbToOklab([src.data[o]!, src.data[o + 1]!, src.data[o + 2]!]))
  }
  return out
}

/** Deterministic k-means++ seeding with a fixed PRNG seed. */
function seedCenters(points: Lab[], k: number): Lab[] {
  const rand = mulberry32(42)
  const centers: Lab[] = [points[Math.floor(rand() * points.length)]!]
  const d2 = points.map((p) => labDistance(p, centers[0]!) ** 2)
  while (centers.length < k) {
    const sum = d2.reduce((a, b) => a + b, 0)
    if (sum === 0) break
    let r = rand() * sum
    let idx = 0
    while (idx < d2.length - 1 && (r -= d2[idx]!) > 0) idx++
    const c = points[idx]!
    centers.push(c)
    for (let i = 0; i < points.length; i++) d2[i] = Math.min(d2[i]!, labDistance(points[i]!, c) ** 2)
  }
  return centers
}

interface Cluster {
  center: Lab
  count: number
}

export function kmeans(points: Lab[], k = K): Cluster[] {
  if (points.length === 0) return []
  let centers = seedCenters(points, k)
  const assign = new Int32Array(points.length)
  for (let iter = 0; iter < MAX_ITERATIONS; iter++) {
    let changed = false
    for (let i = 0; i < points.length; i++) {
      let best = 0
      let bestD = Infinity
      for (let c = 0; c < centers.length; c++) {
        const d = labDistance(points[i]!, centers[c]!)
        if (d < bestD) (bestD = d), (best = c)
      }
      if (assign[i] !== best) (assign[i] = best), (changed = true)
    }
    const sums = centers.map(() => [0, 0, 0, 0])
    for (let i = 0; i < points.length; i++) {
      const s = sums[assign[i]!]!
      const p = points[i]!
      s[0]! += p[0]
      s[1]! += p[1]
      s[2]! += p[2]
      s[3]! += 1
    }
    centers = centers.map((c, i) => {
      const s = sums[i]!
      return s[3]! > 0 ? ([s[0]! / s[3]!, s[1]! / s[3]!, s[2]! / s[3]!] as Lab) : c
    })
    if (!changed && iter > 0) break
  }
  const counts = new Array<number>(centers.length).fill(0)
  for (let i = 0; i < points.length; i++) counts[assign[i]!]!++
  return centers.map((center, i) => ({ center, count: counts[i]! })).filter((c) => c.count > 0)
}

/** Repeatedly merges the closest pair of clusters while their distance is below `threshold`. */
export function mergeClusters(clusters: Cluster[], threshold = MERGE_DISTANCE): Cluster[] {
  const list = clusters.map((c) => ({ ...c }))
  for (;;) {
    let pair: [number, number] | null = null
    let best = threshold
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const d = labDistance(list[i]!.center, list[j]!.center)
        if (d < best) (best = d), (pair = [i, j])
      }
    if (!pair) return list
    const [a, b] = [list[pair[0]]!, list[pair[1]]!]
    const n = a.count + b.count
    a.center = a.center.map((v, i) => (v * a.count + b.center[i]! * b.count) / n) as Lab
    a.count = n
    list.splice(pair[1], 1)
  }
}

export function extractPalette(sources: PixelSource[]): PaletteEntry[] {
  const points = sources.flatMap((s) => samplePixels(s))
  const clusters = mergeClusters(kmeans(points))
  const total = clusters.reduce((n, c) => n + c.count, 0)
  return clusters
    .map((c) => ({
      hex: rgbToHex(oklabToRgb(c.center)),
      share: Math.round((c.count / total) * 1000) / 1000,
      lightness: Math.round(c.center[0] * 1000) / 1000,
      chroma: Math.round(chroma(c.center) * 1000) / 1000,
    }))
    .sort((a, b) => b.share - a.share || a.hex.localeCompare(b.hex))
}
