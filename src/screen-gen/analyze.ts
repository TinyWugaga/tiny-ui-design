import { platform } from '../platform'
import type { ScreenImage } from '../platform/ports'
import { toAnalysisError, type AnalysisError } from '../theme-gen/analyze'
import { parseScreen, type ScreenDraft } from './layout'

const MAX_EDGE = 1568
const MAX_TOKENS = 1568
const PATCH = 28

/** Largest size every Claude model reads without resizing it again, so returned pixel coordinates match the image we sent (ADR-007). */
export function visionSize(width: number, height: number): { width: number; height: number } {
  const at = (s: number) => {
    const w = Math.max(1, Math.floor(width * s))
    return { width: w, height: Math.max(1, Math.round((height * w) / width)) }
  }
  const fits = (s: { width: number; height: number }) => Math.max(s.width, s.height) <= MAX_EDGE && Math.ceil(s.width / PATCH) * Math.ceil(s.height / PATCH) <= MAX_TOKENS
  if (fits({ width, height })) return { width, height }
  let lo = 0
  let hi = 1
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2
    if (fits(at(mid))) lo = mid
    else hi = mid
  }
  return at(lo)
}

export const NO_ELEMENTS: AnalysisError = { code: 'INVALID_OUTPUT', message: 'AI 回傳的內容沒有可用的元件，請再試一次或換一張圖。' }

export type ScreenAnalysis = { draft: ScreenDraft; error?: undefined } | { draft?: undefined; error: AnalysisError }

/** Asks Claude for the screen's elements. There is no fallback: without AI there is no layout to show. */
export async function analyzeScreenImage(input: ScreenImage, signal: AbortSignal): Promise<ScreenAnalysis> {
  try {
    const draft = parseScreen(await platform.ai.analyzeScreen(input, signal))
    return draft ? { draft } : { error: NO_ELEMENTS }
  } catch (e) {
    const error = toAnalysisError(e, signal)
    return { error: error.code === 'INVALID_OUTPUT' ? NO_ELEMENTS : error }
  }
}
