import { describe, expect, it } from 'vitest'
import { AiError, DownloadError, StorageError, type Platform } from '../platform/ports'
import { createErrorLog, withErrorLog } from './errorLog'

function memoryStorage() {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m }
}

const failing = (e: unknown): Platform => ({
  storage: {
    listProjects: async () => { throw e },
    loadProject: async () => { throw e },
    saveProject: async () => { throw e },
    deleteProject: async () => { throw e },
  },
  ai: { status: async () => ({ ok: true }), analyzeTheme: async () => { throw e }, analyzeScreen: async () => { throw e } },
  download: { save: async () => { throw e } },
  env: { target: 'local', capabilities: async () => ({ db: false, user: false, sample: false, downloads: false, sampleImages: false }), sendDiagnostics: null },
})

const ok: Platform = {
  ...failing(null),
  storage: { listProjects: async () => [], loadProject: async () => null, saveProject: async () => {}, deleteProject: async () => {} },
}

describe('error log', () => {
  it('records failures of all three ports and rethrows them unchanged', async () => {
    const log = createErrorLog(null)
    const p = withErrorLog(failing(new StorageError('TIMEOUT', 'slow')), log)
    await expect(p.storage.loadProject('x')).rejects.toBeInstanceOf(StorageError)
    const ai = withErrorLog(failing(new AiError('RATE_LIMITED', 'busy', true)), log)
    await expect(ai.ai.analyzeTheme({ images: [], palette: [] }, new AbortController().signal)).rejects.toBeInstanceOf(AiError)
    const dl = withErrorLog(failing(new DownloadError('UNAVAILABLE', 'no')), log)
    await expect(dl.download.save('a.zip', new Blob(['x']))).rejects.toBeInstanceOf(DownloadError)
    expect(log.list().map(({ port, op, code, message }) => ({ port, op, code, message }))).toEqual([
      { port: 'storage', op: 'loadProject', code: 'TIMEOUT', message: 'slow' },
      { port: 'ai', op: 'analyzeTheme', code: 'RATE_LIMITED', message: 'busy' },
      { port: 'download', op: 'save', code: 'UNAVAILABLE', message: 'no' },
    ])
    expect(log.list()[0]!.at).toMatch(/^\d{4}-\d\d-\d\dT/)
  })

  it('does not record successes, user cancels or declined downloads', async () => {
    const log = createErrorLog(null)
    await withErrorLog(ok, log).storage.listProjects()
    await withErrorLog(failing(new DownloadError('DECLINED', 'no')), log).download.save('a', new Blob(['x'])).catch(() => {})
    await withErrorLog(failing(new AiError('CANCELLED', 'stop')), log).ai.analyzeTheme({ images: [], palette: [] }, new AbortController().signal).catch(() => {})
    await withErrorLog(failing(new DOMException('aborted', 'AbortError')), log).ai.analyzeTheme({ images: [], palette: [] }, new AbortController().signal).catch(() => {})
    expect(log.list()).toEqual([])
  })

  it('keeps the latest 50 records', () => {
    const log = createErrorLog(null)
    for (let i = 0; i < 55; i++) log.record({ port: 'storage', op: 'saveProject', code: 'UNKNOWN', message: String(i) })
    expect(log.list()).toHaveLength(50)
    expect(log.list()[0]!.message).toBe('5')
    expect(log.list()[49]!.message).toBe('54')
  })

  it('persists across instances and survives broken storage', () => {
    const s = memoryStorage()
    createErrorLog(s).record({ port: 'download', op: 'save', code: 'RATE_LIMITED', message: 'm' })
    expect(createErrorLog(s).list()).toHaveLength(1)
    s.m.set('tui:diagnostics:errors', 'not json')
    expect(createErrorLog(s).list()).toEqual([])
    const throwing = { getItem: () => { throw new Error('denied') }, setItem: () => { throw new Error('denied') } }
    const log = createErrorLog(throwing)
    log.record({ port: 'storage', op: 'saveProject', code: 'QUOTA', message: 'full' })
    expect(log.list()).toHaveLength(1)
  })

  it('records plain errors as UNKNOWN and truncates long messages', async () => {
    const log = createErrorLog(null)
    await withErrorLog(failing(new Error('x'.repeat(2000))), log).storage.saveProject({} as never).catch(() => {})
    expect(log.list()[0]!.code).toBe('UNKNOWN')
    expect(log.list()[0]!.message.length).toBeLessThanOrEqual(500)
  })
})
