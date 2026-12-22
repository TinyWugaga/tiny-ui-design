import type { Platform } from '../platform/ports'

export interface ErrorRecord {
  at: string
  port: 'storage' | 'ai' | 'download'
  op: string
  code: string
  message: string
}

type KeyValueStore = Pick<Storage, 'getItem' | 'setItem'>

export interface ErrorLog {
  record(r: Omit<ErrorRecord, 'at'>): void
  list(): ErrorRecord[]
}

export const ERROR_LOG_KEY = 'tui:diagnostics:errors'
const MAX = 50
const MAX_MESSAGE = 500
const IGNORED = new Set(['DECLINED', 'CANCELLED'])

function read(store: KeyValueStore | null): ErrorRecord[] {
  try {
    const parsed: unknown = JSON.parse(store?.getItem(ERROR_LOG_KEY) ?? '[]')
    return Array.isArray(parsed) ? (parsed as ErrorRecord[]).slice(-MAX) : []
  } catch {
    return []
  }
}

/** Ring buffer of the latest port failures, kept in localStorage when it is usable (SPEC-006). */
export function createErrorLog(store: KeyValueStore | null): ErrorLog {
  const records = read(store)
  return {
    record(r) {
      records.push({ at: new Date().toISOString(), ...r, message: r.message.slice(0, MAX_MESSAGE) })
      records.splice(0, Math.max(0, records.length - MAX))
      try {
        store?.setItem(ERROR_LOG_KEY, JSON.stringify(records))
      } catch {
        /* memory only */
      }
    },
    list: () => records.slice(),
  }
}

function describe(e: unknown): { code: string; message: string } | null {
  if (e instanceof DOMException && e.name === 'AbortError') return null
  const code = typeof e === 'object' && e !== null && 'code' in e && typeof e.code === 'string' ? e.code : 'UNKNOWN'
  if (IGNORED.has(code)) return null
  const message = typeof e === 'object' && e !== null && 'message' in e ? String(e.message) : String(e)
  return { code, message }
}

function wrap<T extends object>(port: ErrorRecord['port'], target: T, log: ErrorLog): T {
  const out = { ...target }
  for (const [op, fn] of Object.entries(target)) {
    if (typeof fn !== 'function') continue
    ;(out as Record<string, unknown>)[op] = async (...args: unknown[]) => {
      try {
        return await (fn as (...a: unknown[]) => Promise<unknown>).apply(target, args)
      } catch (e) {
        const d = describe(e)
        if (d) log.record({ port, op, ...d })
        throw e
      }
    }
  }
  return out
}

export function withErrorLog(platform: Platform, log: ErrorLog): Platform {
  return {
    ...platform,
    storage: wrap('storage', platform.storage, log),
    ai: wrap('ai', platform.ai, log),
    download: wrap('download', platform.download, log),
  }
}
