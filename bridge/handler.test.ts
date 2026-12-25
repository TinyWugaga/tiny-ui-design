// @vitest-environment node
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer, request, type IncomingMessage, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import success from './fixtures/claude-success.json'
import { checkSource, createBridgeHandler } from './handler'

const FAKE = join(__dirname, 'fixtures', 'fake-claude.mjs')
const LOG_DIR = mkdtempSync(join(tmpdir(), 'tui-test-'))
const LOG = join(LOG_DIR, 'log.json')
const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex').toString('base64')

let server: Server
let port = 0
let command = FAKE
let timeoutMs = 5_000
const tempDirs: string[] = []

beforeAll(async () => {
  process.env.FAKE_CLAUDE_LOG = LOG
  server = createServer((req, res) => {
    const h = createBridgeHandler({ port: () => port, command, timeoutMs, onTempDir: (d) => tempDirs.push(d) })
    void h(req, res, () => ((res.statusCode = 404), res.end()))
  })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  port = (server.address() as AddressInfo).port
})
afterAll(() => {
  server.close()
  rmSync(LOG_DIR, { recursive: true, force: true })
})
beforeEach(() => {
  process.env.FAKE_CLAUDE_MODE = 'success'
  command = FAKE
  timeoutMs = 5_000
  tempDirs.length = 0
})

function call(path: string, opts: { method?: string; body?: unknown; origin?: string | null; host?: string; signal?: AbortSignal } = {}) {
  return new Promise<{ status: number; json: Record<string, unknown> }>((resolve, reject) => {
    const headers: Record<string, string> = { host: opts.host ?? `127.0.0.1:${port}`, 'content-type': 'application/json' }
    const origin = opts.origin === undefined ? `http://127.0.0.1:${port}` : opts.origin
    if (origin) headers.origin = origin
    const req = request({ host: '127.0.0.1', port, path, method: opts.method ?? 'POST', headers, signal: opts.signal }, (res) => {
      let data = ''
      res.on('data', (c) => (data += c))
      res.on('end', () => resolve({ status: res.statusCode ?? 0, json: data ? (JSON.parse(data) as Record<string, unknown>) : {} }))
    })
    req.on('error', reject)
    if (opts.body !== undefined) req.write(JSON.stringify(opts.body))
    req.end()
  })
}

const body = (extra: Record<string, unknown> = {}) => ({ prompt: '分析這張圖', schema: { type: 'object' }, images: [{ mime: 'image/png', base64: PNG, ...extra }] })
const log = () => JSON.parse(readFileSync(LOG, 'utf8')) as { pid: number; cwd: string; files: string[]; argv: string[] }
const alive = (pid: number) => {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

describe('bridge', () => {
  it('reports the CLI version, or CLAUDE_NOT_FOUND', async () => {
    expect((await call('/api/bridge/status', { method: 'GET', origin: null })).json).toEqual({ ok: true, version: '9.9.9 (Fake Claude)' })
    command = '/nonexistent/claude'
    expect((await call('/api/bridge/status', { method: 'GET', origin: null })).json).toEqual({ ok: false, code: 'CLAUDE_NOT_FOUND' })
    expect((await call('/api/analyze-theme', { body: body() })).json).toMatchObject({ ok: false, code: 'CLAUDE_NOT_FOUND' })
  })

  it('runs claude with server-chosen file names and returns structured_output', async () => {
    const r = await call('/api/analyze-theme', { body: { ...body({ name: '../../../etc/evil.png', path: '/tmp/x.png' }) } })
    expect(r.status).toBe(200)
    expect(r.json.output).toEqual(success.structured_output)
    const l = log()
    expect(l.files).toEqual(['ref-1.png'])
    expect(l.cwd).toContain('tui-')
    expect(l.argv).toEqual(expect.arrayContaining(['--output-format', 'json', '--allowedTools', 'Read', '--no-session-persistence', '--strict-mcp-config', '--disable-slash-commands']))
    expect(l.argv[1]).toContain('./ref-1.png')
    expect(tempDirs).toHaveLength(1)
    expect(existsSync(tempDirs[0]!)).toBe(false)
  })

  it('rejects other origins, rebinding hosts and POSTs without Origin with 403', async () => {
    expect((await call('/api/analyze-theme', { body: body(), origin: 'http://evil.example' })).status).toBe(403)
    expect((await call('/api/analyze-theme', { body: body(), origin: `http://evil.example:${port}`, host: `evil.example:${port}` })).status).toBe(403)
    expect((await call('/api/analyze-theme', { body: body(), origin: null })).status).toBe(403)
    expect((await call('/api/bridge/status', { method: 'GET', origin: 'http://evil.example' })).status).toBe(403)
    expect(tempDirs).toHaveLength(0)
  })

  it('serves /api/analyze-screen with the same checks', async () => {
    expect((await call('/api/analyze-screen', { body: body() })).json).toMatchObject({ ok: true })
    expect((await call('/api/analyze-screen', { body: body(), origin: 'http://evil.example' })).status).toBe(403)
    expect((await call('/api/other', { body: body() })).status).toBe(404)
  })

  it('rejects non-loopback peers', () => {
    const req = { socket: { remoteAddress: '192.168.1.20' }, headers: { host: '127.0.0.1:5173', origin: 'http://127.0.0.1:5173' } } as unknown as IncomingMessage
    expect(checkSource(req, 5173, true)).toBe(false)
    expect(checkSource({ ...req, socket: { remoteAddress: '127.0.0.1' } } as unknown as IncomingMessage, 5173, true)).toBe(true)
  })

  it('validates the body', async () => {
    for (const b of [{}, { ...body(), images: [] }, { ...body(), images: [{ mime: 'image/gif', base64: PNG }] }, { ...body(), images: [{ mime: 'image/png', base64: 'not base64!' }] }]) {
      const r = await call('/api/analyze-theme', { body: b })
      expect(r.json.code).toBe('BAD_REQUEST')
    }
  })

  it('maps CLI errors and unparsable output to CLI_ERROR', async () => {
    process.env.FAKE_CLAUDE_MODE = 'error'
    expect((await call('/api/analyze-theme', { body: body() })).json).toMatchObject({ ok: false, code: 'CLI_ERROR' })
    process.env.FAKE_CLAUDE_MODE = 'garbage'
    const r = await call('/api/analyze-theme', { body: body() })
    expect(r.json).toMatchObject({ code: 'CLI_ERROR', stderrTail: 'something exploded' })
  })

  it('kills the process on timeout', async () => {
    process.env.FAKE_CLAUDE_MODE = 'sleep'
    timeoutMs = 300
    const r = await call('/api/analyze-theme', { body: body() })
    expect(r.json.code).toBe('TIMEOUT')
    expect(alive(log().pid)).toBe(false)
    expect(existsSync(tempDirs[0]!)).toBe(false)
  })

  it('kills the process within 2s when the client disconnects, and removes the temp dir', async () => {
    process.env.FAKE_CLAUDE_MODE = 'sleep'
    const ctrl = new AbortController()
    const pending = call('/api/analyze-theme', { body: body(), signal: ctrl.signal }).catch(() => null)
    await new Promise((r) => setTimeout(r, 400))
    const pid = log().pid
    expect(alive(pid)).toBe(true)
    const t0 = Date.now()
    ctrl.abort()
    await pending
    while (alive(pid) && Date.now() - t0 < 3000) await new Promise((r) => setTimeout(r, 25))
    expect(alive(pid)).toBe(false)
    expect(Date.now() - t0).toBeLessThan(2000)
    while (existsSync(tempDirs[0]!) && Date.now() - t0 < 3000) await new Promise((r) => setTimeout(r, 25))
    expect(existsSync(tempDirs[0]!)).toBe(false)
  })
})
