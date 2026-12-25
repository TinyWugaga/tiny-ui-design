import { aiJsonSchema, buildPrompt } from '../../theme-gen/prompt'
import { buildScreenPrompt, screenJsonSchema } from '../../screen-gen/prompt'
import { AiError, type AiErrorCode, type AiPort } from '../ports'

const BRIDGE_DOWN = '橋接未啟動，請用 npm run dev 開啟'

async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}

async function analyze(path: string, prompt: string, schema: Record<string, unknown>, images: Blob[], signal: AbortSignal): Promise<unknown> {
  const payload = { prompt, schema, images: await Promise.all(images.map(async (b) => ({ mime: b.type || 'image/png', base64: await blobToBase64(b) }))) }
  let res: Response
  try {
    res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal })
  } catch (e) {
    if (signal.aborted) throw e
    throw new AiError('BRIDGE_DOWN', BRIDGE_DOWN)
  }
  const body = (await res.json().catch(() => null)) as { ok?: boolean; output?: unknown; code?: AiErrorCode; message?: string; stderrTail?: string } | null
  if (body?.ok) return body.output
  throw new AiError(body?.code ?? 'UNKNOWN', [body?.message, body?.stderrTail].filter(Boolean).join('\n'))
}

export const cliAi: AiPort = {
  async status() {
    try {
      const res = await fetch('/api/bridge/status', { cache: 'no-store' })
      if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) return { ok: false, reason: BRIDGE_DOWN }
      const body = (await res.json()) as { ok: boolean; code?: string }
      if (body.ok) return { ok: true }
      return { ok: false, reason: body.code === 'CLAUDE_NOT_FOUND' ? '找不到 claude 指令，請先安裝 Claude Code 並登入' : BRIDGE_DOWN }
    } catch {
      return { ok: false, reason: BRIDGE_DOWN }
    }
  },

  analyzeTheme: ({ images, palette }, signal) => analyze('/api/analyze-theme', buildPrompt(palette, images.length), aiJsonSchema(), images, signal),
  analyzeScreen: ({ image, width, height, flatColors }, signal) => analyze('/api/analyze-screen', buildScreenPrompt(width, height, flatColors), screenJsonSchema(), [image], signal),
}
