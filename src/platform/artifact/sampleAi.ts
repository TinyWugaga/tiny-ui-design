import { aiJsonSchema, buildPrompt } from '../../theme-gen/prompt'
import { buildScreenPrompt, screenJsonSchema } from '../../screen-gen/prompt'
import { AiError, type AiErrorCode, type AiPort } from '../ports'

export interface SampleLimits {
  maxPromptBytes: number
  images?: { maxCount: number; maxInputBytes: number; mediaTypes: string[] }
}

export interface SampleLike {
  json(input: string, options?: { images?: Blob[]; signal?: AbortSignal; cache?: boolean }): Promise<unknown>
  limits(): Promise<SampleLimits>
}

const UNAVAILABLE = '這個環境無法使用 Claude 判讀圖片'

const ERRORS: Record<string, [AiErrorCode, string]> = {
  cancelled: ['CANCELLED', '已取消分析。'],
  not_granted: ['FORBIDDEN', '沒有允許這個 artifact 使用 Claude。'],
  sampling_disabled: ['FORBIDDEN', '這個帳號或組織無法使用 Claude。'],
  not_declared: ['FORBIDDEN', '這個 artifact 沒有宣告使用 Claude。'],
  capability_disabled: ['FORBIDDEN', '這個檢視無法使用 Claude。'],
  capability_removed: ['FORBIDDEN', '目前的 Claude 版本不支援這個功能。'],
  images_unavailable: ['FORBIDDEN', '這個檢視無法傳送圖片給 Claude。'],
  session_expired: ['FORBIDDEN', 'Claude 登入已過期，請重新登入後再試。'],
  rate_limited: ['RATE_LIMITED', 'Claude 使用次數暫時達到上限，請稍後再試。'],
  image_rejected: ['BAD_REQUEST', 'Claude 無法讀取這張圖片，請換一張（jpeg、png、webp 或 gif）。'],
  prompt_too_large: ['BAD_REQUEST', '送出的內容太大，請減少參考圖。'],
  invalid_request: ['BAD_REQUEST', '送給 Claude 的請求格式不正確。'],
  transform_error: ['BAD_REQUEST', '送給 Claude 的資料無法處理。'],
  invalid_json: ['INVALID_OUTPUT', 'Claude 回傳的內容不是 JSON，請再試一次。'],
  empty_completion: ['INVALID_OUTPUT', 'Claude 沒有回傳內容，請再試一次。'],
  refused: ['UNKNOWN', 'Claude 拒絕分析這些圖片。'],
}

function toAiError(e: unknown): AiError {
  const code = typeof e === 'object' && e !== null && 'code' in e ? String((e as { code: unknown }).code) : ''
  const [aiCode, message] = (Object.hasOwn(ERRORS, code) ? ERRORS[code] : undefined) ?? ['UNKNOWN', 'Claude 分析失敗，請稍後再試。']
  return new AiError(aiCode, message, true)
}

const withSchema = (prompt: string, schema: Record<string, unknown>) => `${prompt}

只輸出一個符合下列 JSON Schema 的 JSON 物件，不要有任何其他文字或 Markdown：
${JSON.stringify(schema)}`

/** AiPort backed by the artifact `sample` capability; output is validated by the caller like the local version. */
export function createSampleAi(getSample: () => Promise<SampleLike | null>): AiPort {
  async function ask(prompt: string, images: Blob[], signal: AbortSignal): Promise<unknown> {
    const sample = await getSample().catch(() => null)
    if (!sample) throw new AiError('FORBIDDEN', UNAVAILABLE, true)
    try {
      return await sample.json(prompt, { images, signal, cache: false })
    } catch (e) {
      throw toAiError(e)
    }
  }

  return {
    async status() {
      const sample = await getSample().catch(() => null)
      if (!sample) return { ok: false, reason: UNAVAILABLE }
      const limits = await sample.limits().catch(() => null)
      return limits?.images ? { ok: true } : { ok: false, reason: UNAVAILABLE }
    },

    analyzeTheme: ({ images, palette }, signal) => ask(withSchema(buildPrompt(palette, images.length), aiJsonSchema()), images, signal),
    analyzeScreen: ({ image, width, height, flatColors }, signal) => ask(withSchema(buildScreenPrompt(width, height, flatColors), screenJsonSchema()), [image], signal),
  }
}
