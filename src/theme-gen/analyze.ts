import type { PaletteEntry } from '../model'
import { platform } from '../platform'
import { fallbackDraft, ThemeDraftSchema, type ThemeDraft } from './draft'

export type AnalysisErrorCode = 'FORBIDDEN' | 'BAD_REQUEST' | 'CLAUDE_NOT_FOUND' | 'TIMEOUT' | 'CANCELLED' | 'CLI_ERROR' | 'INVALID_OUTPUT' | 'BRIDGE_DOWN' | 'UNKNOWN'

export interface AnalysisError {
  code: AnalysisErrorCode
  message: string
}

/** Error thrown by AiPort implementations; `code` follows SPEC-004's bridge error codes. */
export class AiError extends Error {
  constructor(
    readonly code: AnalysisErrorCode,
    message: string,
  ) {
    super(message)
  }
}

const MESSAGES: Record<AnalysisErrorCode, string> = {
  FORBIDDEN: '橋接拒絕了這個請求（來源不符）。',
  BAD_REQUEST: '送出的圖片格式不正確。',
  CLAUDE_NOT_FOUND: '找不到 claude 指令：請先安裝 Claude Code 並登入（npm i -g @anthropic-ai/claude-code，然後執行 claude 登入）。',
  TIMEOUT: '分析超過 180 秒，已停止。',
  CANCELLED: '已取消分析。',
  CLI_ERROR: 'Claude Code 執行失敗。',
  INVALID_OUTPUT: 'AI 回傳的內容不符合 theme 格式。',
  BRIDGE_DOWN: '橋接未啟動，請用 npm run dev 開啟。',
  UNKNOWN: 'AI 分析失敗。',
}

export function toAnalysisError(e: unknown, signal?: AbortSignal): AnalysisError {
  if (signal?.aborted || (e instanceof DOMException && e.name === 'AbortError')) return { code: 'CANCELLED', message: MESSAGES.CANCELLED }
  if (e instanceof AiError) return { code: e.code, message: e.message && e.code === 'CLI_ERROR' ? `${MESSAGES.CLI_ERROR}${e.message}` : MESSAGES[e.code] }
  return { code: 'UNKNOWN', message: `${MESSAGES.UNKNOWN}${e instanceof Error ? e.message : String(e)}` }
}

export interface AnalysisResult {
  draft: ThemeDraft
  usedAi: boolean
  error?: AnalysisError
}

/** Runs AI analysis when requested and falls back to palette-only assignment on any failure. */
export async function analyzeImages(input: { images: Blob[]; palette: PaletteEntry[]; useAi: boolean; signal: AbortSignal }): Promise<AnalysisResult> {
  const fallback = () => fallbackDraft(input.palette)
  if (!input.useAi) return { draft: fallback(), usedAi: false }
  try {
    const raw = await platform.ai.analyzeTheme({ images: input.images, palette: input.palette }, input.signal)
    const parsed = ThemeDraftSchema.safeParse(raw)
    if (!parsed.success) return { draft: fallback(), usedAi: false, error: { code: 'INVALID_OUTPUT', message: MESSAGES.INVALID_OUTPUT } }
    return { draft: parsed.data, usedAi: true }
  } catch (e) {
    return { draft: fallback(), usedAi: false, error: toAnalysisError(e, input.signal) }
  }
}
