import type { PixelSource } from './palette'

export const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const
export const MAX_FILE_BYTES = 10 * 1024 * 1024
export const MAX_FILES = 3
export const MAX_EDGE = 1568

export interface PreparedImage {
  name: string
  blob: Blob
  url: string
  pixels: PixelSource
}

export function validateFiles(files: File[], existing: number): { accepted: File[]; errors: string[] } {
  const accepted: File[] = []
  const errors: string[] = []
  for (const f of files) {
    if (!(ACCEPTED_TYPES as readonly string[]).includes(f.type)) errors.push(`「${f.name}」不是 PNG、JPEG 或 WebP。`)
    else if (f.size > MAX_FILE_BYTES) errors.push(`「${f.name}」超過 10MB。`)
    else if (existing + accepted.length >= MAX_FILES) errors.push(`最多 ${MAX_FILES} 張，「${f.name}」未加入。`)
    else accepted.push(f)
  }
  return { accepted, errors }
}

export function fitSize(width: number, height: number, maxEdge = MAX_EDGE) {
  const scale = Math.min(1, maxEdge / Math.max(width, height))
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

/** Downscales with `fit` (default: long edge of 1568px, never upscales), returning a PNG blob and its pixels. */
export async function prepareImage(file: File, fit: (width: number, height: number) => { width: number; height: number } = fitSize): Promise<PreparedImage> {
  const bitmap = await createImageBitmap(file)
  const { width, height } = fit(bitmap.width, bitmap.height)
  const canvas = new OffscreenCanvas(width, height)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('無法建立 canvas')
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  const image = ctx.getImageData(0, 0, width, height)
  const blob = await canvas.convertToBlob({ type: 'image/png' })
  return { name: file.name, blob, url: URL.createObjectURL(blob), pixels: { data: image.data, width, height } }
}
