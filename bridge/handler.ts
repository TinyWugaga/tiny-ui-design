import { spawn as nodeSpawn, type ChildProcess, type SpawnOptions } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export type BridgeErrorCode = 'FORBIDDEN' | 'BAD_REQUEST' | 'CLAUDE_NOT_FOUND' | 'TIMEOUT' | 'CANCELLED' | 'CLI_ERROR' | 'INVALID_OUTPUT'

export const MAX_BODY_BYTES = 30 * 1024 * 1024
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024
export const MAX_PROMPT_CHARS = 20_000
export const TIMEOUT_MS = 180_000
const KILL_GRACE_MS = 1_500
const MIME_EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }
const LOOPBACK_ADDR = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])
const LOOPBACK_HOST = /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/

const ANALYZE_PATHS = new Set(['/api/analyze-theme', '/api/analyze-screen'])

type Spawn = (cmd: string, args: string[], opts: SpawnOptions) => ChildProcess

export interface BridgeOptions {
  /** Port the dev server listens on; used to build the allowed origins. */
  port: () => number | undefined
  command?: string
  spawn?: Spawn
  tmpRoot?: string
  timeoutMs?: number
  /** Called with each temp dir; tests use it to check cleanup. */
  onTempDir?: (dir: string) => void
}

class BridgeError extends Error {
  constructor(
    readonly code: BridgeErrorCode,
    readonly status: number,
    message: string,
    readonly stderrTail?: string,
  ) {
    super(message)
  }
}

function send(res: ServerResponse, status: number, body: unknown) {
  if (res.writableEnded || res.destroyed) return
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

const sendError = (res: ServerResponse, e: BridgeError) =>
  send(res, e.status, { ok: false, code: e.code, message: e.message, ...(e.stderrTail ? { stderrTail: e.stderrTail } : {}) })

/** Rejects requests that are not from this machine or whose Host/Origin is not the dev server itself (DNS rebinding, other sites). */
export function checkSource(req: IncomingMessage, port: number | undefined, requireOrigin: boolean): boolean {
  if (!LOOPBACK_ADDR.has(req.socket.remoteAddress ?? '')) return false
  const host = req.headers.host ?? ''
  if (!LOOPBACK_HOST.test(host)) return false
  const origin = req.headers.origin
  if (!origin) return !requireOrigin
  const allowed = port === undefined ? [] : [`http://127.0.0.1:${port}`, `http://localhost:${port}`, `http://[::1]:${port}`]
  return allowed.includes(origin)
}

function readBody(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    req.on('data', (c: Buffer) => {
      size += c.length
      if (size > MAX_BODY_BYTES) {
        reject(new BridgeError('BAD_REQUEST', 413, '請求超過 30MB'))
        req.destroy()
      } else chunks.push(c)
    })
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

export interface AnalyzeRequest {
  prompt: string
  schema: Record<string, unknown>
  images: { mime: string; data: Buffer }[]
}

/** Validates the request body. Client-supplied names or paths are never read: files get server-chosen names. */
export function parseAnalyzeBody(raw: Buffer): AnalyzeRequest {
  let body: unknown
  try {
    body = JSON.parse(raw.toString('utf8'))
  } catch {
    throw new BridgeError('BAD_REQUEST', 400, 'body 不是 JSON')
  }
  const b = body as { prompt?: unknown; schema?: unknown; images?: unknown }
  if (typeof b.prompt !== 'string' || !b.prompt.trim() || b.prompt.length > MAX_PROMPT_CHARS) throw new BridgeError('BAD_REQUEST', 400, 'prompt 不正確')
  if (typeof b.schema !== 'object' || b.schema === null || Array.isArray(b.schema)) throw new BridgeError('BAD_REQUEST', 400, 'schema 不正確')
  if (!Array.isArray(b.images) || b.images.length < 1 || b.images.length > 3) throw new BridgeError('BAD_REQUEST', 400, 'images 需要 1～3 張')
  const images = b.images.map((img: unknown) => {
    const i = img as { mime?: unknown; base64?: unknown }
    if (typeof i.mime !== 'string' || !(i.mime in MIME_EXT)) throw new BridgeError('BAD_REQUEST', 400, '不支援的圖片格式')
    if (typeof i.base64 !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(i.base64)) throw new BridgeError('BAD_REQUEST', 400, '圖片資料不是 base64')
    const data = Buffer.from(i.base64, 'base64')
    if (data.length === 0 || data.length > MAX_IMAGE_BYTES) throw new BridgeError('BAD_REQUEST', 400, '圖片大小不正確')
    return { mime: i.mime, data }
  })
  return { prompt: b.prompt, schema: b.schema as Record<string, unknown>, images }
}

const tail = (s: string, n = 20) => s.trimEnd().split('\n').slice(-n).join('\n')

export function cliArgs(prompt: string, schema: Record<string, unknown>) {
  return ['-p', prompt, '--output-format', 'json', '--json-schema', JSON.stringify(schema), '--allowedTools', 'Read', '--no-session-persistence', '--strict-mcp-config', '--disable-slash-commands']
}

/** Parses `claude -p --output-format json` stdout and returns `structured_output`. */
export function parseCliOutput(stdout: string, stderr: string): unknown {
  let out: { is_error?: unknown; subtype?: unknown; structured_output?: unknown; result?: unknown }
  try {
    out = JSON.parse(stdout) as typeof out
  } catch {
    throw new BridgeError('CLI_ERROR', 502, 'Claude Code 的輸出不是 JSON', tail(stderr || stdout))
  }
  if (out.is_error === true || out.subtype !== 'success') throw new BridgeError('CLI_ERROR', 502, `Claude Code 回報錯誤（${String(out.subtype)}）`, tail(stderr || String(out.result ?? '')))
  if (typeof out.structured_output !== 'object' || out.structured_output === null) throw new BridgeError('INVALID_OUTPUT', 502, '回傳中沒有 structured_output')
  return out.structured_output
}

interface RunResult {
  stdout: string
  stderr: string
}

function run(spawn: Spawn, command: string, args: string[], cwd: string, timeoutMs: number, cancelled: AbortSignal): Promise<RunResult> {
  return new Promise((resolve, reject) => {
    let child: ChildProcess
    try {
      child = spawn(command, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'], shell: false })
    } catch (e) {
      return reject(e)
    }
    let stdout = ''
    let stderr = ''
    let reason: 'timeout' | 'cancelled' | null = null
    child.stdout?.on('data', (d: Buffer) => (stdout += d.toString()))
    child.stderr?.on('data', (d: Buffer) => (stderr += d.toString()))
    const kill = (why: 'timeout' | 'cancelled') => {
      if (reason || child.exitCode !== null) return
      reason = why
      child.kill('SIGTERM')
      setTimeout(() => child.exitCode === null && child.signalCode === null && child.kill('SIGKILL'), KILL_GRACE_MS).unref()
    }
    const timer = setTimeout(() => kill('timeout'), timeoutMs)
    const onAbort = () => kill('cancelled')
    cancelled.addEventListener('abort', onAbort, { once: true })
    child.on('error', (e: NodeJS.ErrnoException) => {
      clearTimeout(timer)
      cancelled.removeEventListener('abort', onAbort)
      reject(e.code === 'ENOENT' ? new BridgeError('CLAUDE_NOT_FOUND', 503, '找不到 claude 指令') : e)
    })
    child.on('close', (code) => {
      clearTimeout(timer)
      cancelled.removeEventListener('abort', onAbort)
      if (reason === 'timeout') return reject(new BridgeError('TIMEOUT', 504, '分析超過時間限制', tail(stderr)))
      if (reason === 'cancelled') return reject(new BridgeError('CANCELLED', 499, '已取消'))
      if (code !== 0 && !stdout.trim()) return reject(new BridgeError('CLI_ERROR', 502, `claude 結束代碼 ${code}`, tail(stderr)))
      resolve({ stdout, stderr })
    })
  })
}

function version(spawn: Spawn, command: string): Promise<string | null> {
  return new Promise((resolve) => {
    let out = ''
    let child: ChildProcess
    try {
      child = spawn(command, ['--version'], { stdio: ['ignore', 'pipe', 'ignore'], shell: false })
    } catch {
      return resolve(null)
    }
    const timer = setTimeout(() => child.kill('SIGKILL'), 10_000)
    child.stdout?.on('data', (d: Buffer) => (out += d.toString()))
    child.on('error', () => (clearTimeout(timer), resolve(null)))
    child.on('close', (code) => (clearTimeout(timer), resolve(code === 0 ? out.trim() : null)))
  })
}

export function createBridgeHandler(opts: BridgeOptions) {
  const spawn = opts.spawn ?? (nodeSpawn as Spawn)
  const command = opts.command ?? 'claude'
  const timeoutMs = opts.timeoutMs ?? TIMEOUT_MS

  async function analyze(req: IncomingMessage, res: ServerResponse) {
    const client = new AbortController()
    res.on('close', () => {
      if (!res.writableEnded) client.abort()
    })
    const body = parseAnalyzeBody(await readBody(req))
    const dir = await mkdtemp(join(opts.tmpRoot ?? tmpdir(), 'tui-'))
    opts.onTempDir?.(dir)
    let output: unknown
    try {
      const names: string[] = []
      for (const [i, img] of body.images.entries()) {
        const name = `ref-${i + 1}.${MIME_EXT[img.mime]}`
        await writeFile(join(dir, name), img.data)
        names.push(name)
      }
      const prompt = `${body.prompt}\n\n請用 Read 工具讀取下列檔案：${names.map((n) => `./${n}`).join(' ')}`
      const r = await run(spawn, command, cliArgs(prompt, body.schema), dir, timeoutMs, client.signal)
      output = parseCliOutput(r.stdout, r.stderr)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
    send(res, 200, { ok: true, output })
  }

  return async function bridge(req: IncomingMessage, res: ServerResponse, next: () => void) {
    const url = (req.url ?? '').split('?')[0]
    if (url !== '/api/bridge/status' && !ANALYZE_PATHS.has(url ?? '')) return next()
    try {
      if (url === '/api/bridge/status') {
        if (req.method !== 'GET') throw new BridgeError('BAD_REQUEST', 405, 'method not allowed')
        if (!checkSource(req, opts.port(), false)) throw new BridgeError('FORBIDDEN', 403, 'forbidden')
        const v = await version(spawn, command)
        return send(res, 200, v ? { ok: true, version: v } : { ok: false, code: 'CLAUDE_NOT_FOUND' })
      }
      if (req.method !== 'POST') throw new BridgeError('BAD_REQUEST', 405, 'method not allowed')
      if (!checkSource(req, opts.port(), true)) throw new BridgeError('FORBIDDEN', 403, 'forbidden')
      await analyze(req, res)
    } catch (e) {
      sendError(res, e instanceof BridgeError ? e : new BridgeError('CLI_ERROR', 500, e instanceof Error ? e.message : String(e)))
    }
  }
}
