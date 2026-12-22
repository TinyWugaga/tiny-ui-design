import { ProjectSchema, type Artboard, type Project } from '../../model'
import { StorageError, type StoragePort } from '../ports'
import { isDbError, type DbLike } from './dbTypes'

/** ADR-004: one artboard per document; the db caps a document at 256 KiB, keep headroom for the encoding. */
export const MAX_ARTBOARD_BYTES = 240 * 1024

export interface DbConnection {
  db: DbLike
  uid: string
}

export interface DbStorageOptions {
  timeoutMs?: number
  retryDelayMs?: number
}

interface MetaDoc {
  schemaVersion: number
  id: string
  name: string
  themes: Project['themes']
  activeThemeId: string
  pages: { id: string; name: string; artboardIds: string[] }[]
  createdAt: string
  updatedAt: string
}

const EXPORT_HINT = '請改用「匯出 JSON」保存專案'

const DB_MESSAGES: Record<string, [StorageError['code'], string]> = {
  invalid_argument: ['INVALID', '資料不符合儲存格式（artboard 太大或群組巢狀太深）'],
  quota_exceeded: ['QUOTA', `儲存空間已滿，請刪除不用的專案，或${EXPORT_HINT}`],
  resource_exhausted: ['RATE_LIMITED', '寫入太頻繁，下次變更時會再存一次'],
  unavailable: ['UNAVAILABLE', '暫時連不上儲存空間，請稍後再試'],
}

function toStorageError(e: unknown): StorageError {
  if (e instanceof StorageError) return e
  if (isDbError(e)) {
    const [code, message] = DB_MESSAGES[e.code] ?? ['UNAVAILABLE', `無法存取儲存空間（${e.code}），${EXPORT_HINT}`]
    return new StorageError(code, message)
  }
  return new StorageError('UNKNOWN', e instanceof Error ? e.message : String(e))
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const byteLength = (s: string) => new TextEncoder().encode(s).length

export function createDbStorage(connect: () => Promise<DbConnection | null>, opts: DbStorageOptions = {}): StoragePort {
  const timeoutMs = opts.timeoutMs ?? 10_000
  const retryDelayMs = opts.retryDelayMs ?? 300 + Math.random() * 300

  /** Artboard objects as last written or read, per project: unchanged references are not rewritten. */
  const stored = new Map<string, Map<string, Artboard | null>>()
  const pending = new Map<string, Project>()
  const tails = new Map<string, Promise<void>>()
  const lastWrite = new Map<string, Promise<void>>()

  const withTimeout = <T>(p: Promise<T>, ms = timeoutMs): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      const t = setTimeout(() => reject(new StorageError('TIMEOUT', `儲存空間 ${Math.round(ms / 1000)} 秒沒有回應，請確認網路後重新整理`)), ms)
      p.then(
        (v) => (clearTimeout(t), resolve(v)),
        (e: unknown) => (clearTimeout(t), reject(e)),
      )
    })

  const call = async <T>(fn: () => Promise<T>, ms?: number): Promise<T> => {
    try {
      return await withTimeout(fn(), ms)
    } catch (e) {
      if (!isDbError(e) || e.code !== 'unavailable') throw toStorageError(e)
      await sleep(retryDelayMs)
      try {
        return await withTimeout(fn(), ms)
      } catch (e2) {
        throw toStorageError(e2)
      }
    }
  }

  const conn = async (): Promise<DbConnection> => {
    const c = await withTimeout(connect())
    if (!c) throw new StorageError('UNAVAILABLE', `無法使用儲存空間（未登入或沒有權限），${EXPORT_HINT}`)
    return c
  }

  const projects = (c: DbConnection) => c.db.collection(`data/users/${c.uid}`)
  const artboards = (c: DbConnection, id: string) => projects(c).doc(id).collection('artboards')

  async function write(p: Project) {
    const encoded = new Map<string, Record<string, unknown>>()
    for (const page of p.pages)
      for (const ab of page.artboards) {
        if (byteLength(JSON.stringify(ab)) > MAX_ARTBOARD_BYTES)
          throw new StorageError('TOO_LARGE', `「${page.name} / ${ab.name}」超過單一 artboard 的儲存上限（${MAX_ARTBOARD_BYTES / 1024} KiB），請拆成多個 artboard`)
        encoded.set(ab.id, ab as unknown as Record<string, unknown>)
      }

    const c = await conn()
    const prev = stored.get(p.id) ?? new Map<string, Artboard | null>()
    const current = p.pages.flatMap((pg) => pg.artboards)
    const changed = current.filter((ab) => prev.get(ab.id) !== ab)
    const col = artboards(c, p.id)

    await Promise.all(changed.map((ab) => call(() => col.doc(ab.id).set(encoded.get(ab.id)!), timeoutMs * 3)))

    const meta: MetaDoc = {
      schemaVersion: p.schemaVersion,
      id: p.id,
      name: p.name,
      themes: p.themes,
      activeThemeId: p.activeThemeId,
      pages: p.pages.map((pg) => ({ id: pg.id, name: pg.name, artboardIds: pg.artboards.map((a) => a.id) })),
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    }
    await call(() => projects(c).doc(p.id).set(meta as unknown as Record<string, unknown>), timeoutMs * 3)

    const next = new Map<string, Artboard | null>(current.map((ab) => [ab.id, ab]))
    for (const id of prev.keys()) {
      if (next.has(id)) continue
      try {
        await call(() => col.doc(id).delete())
      } catch {
        next.set(id, null)
      }
    }
    stored.set(p.id, next)
  }

  return {
    async listProjects() {
      const c = await conn()
      const snap = await call(() => projects(c).get())
      if (snap.empty && snap.metadata.fromCache) throw new StorageError('NOT_CONFIRMED', '還在等候儲存空間回應，請稍後重新整理')
      return snap.docs.map((d) => {
        const m = d.data() as unknown as MetaDoc
        return { id: m.id, name: m.name, updatedAt: m.updatedAt }
      })
    },

    async loadProject(id) {
      const c = await conn()
      const metaSnap = await call(() => projects(c).doc(id).get())
      if (!metaSnap.exists) {
        if (metaSnap.metadata.fromCache) throw new StorageError('NOT_CONFIRMED', '還在等候儲存空間回應，請稍後重新整理')
        return null
      }
      const meta = metaSnap.data() as unknown as MetaDoc
      const abSnap = await call(() => artboards(c, id).get())
      const byId = new Map(abSnap.docs.map((d) => [d.id, d.data() as unknown as Artboard]))
      const missing = meta.pages.flatMap((pg) => pg.artboardIds).filter((a) => !byId.has(a))
      if (missing.length) {
        if (abSnap.metadata.fromCache) throw new StorageError('NOT_CONFIRMED', '還在等候儲存空間回應，請稍後重新整理')
        throw new StorageError('CORRUPT', `專案缺少 ${missing.length} 個 artboard 的資料，${EXPORT_HINT}並回報問題`)
      }
      const parsed = ProjectSchema.safeParse({
        schemaVersion: meta.schemaVersion,
        id: meta.id,
        name: meta.name,
        themes: meta.themes,
        activeThemeId: meta.activeThemeId,
        pages: meta.pages.map((pg) => ({ id: pg.id, name: pg.name, artboards: pg.artboardIds.map((a) => byId.get(a)!) })),
        createdAt: meta.createdAt,
        updatedAt: meta.updatedAt,
      })
      if (!parsed.success) throw new StorageError('CORRUPT', `專案資料格式錯誤：${parsed.error.issues[0]?.message ?? ''}`)
      const p = parsed.data
      stored.set(p.id, new Map<string, Artboard | null>(p.pages.flatMap((pg) => pg.artboards.map((a) => [a.id, a] as const))))
      return p
    },

    saveProject(p) {
      pending.set(p.id, p)
      const run = (tails.get(p.id) ?? Promise.resolve())
        .catch(() => {})
        .then(() => {
          const latest = pending.get(p.id)
          if (!latest) return lastWrite.get(p.id)
          pending.delete(p.id)
          const w = write(latest)
          lastWrite.set(p.id, w)
          return w
        })
      tails.set(p.id, run)
      return run
    },

    async deleteProject(id) {
      const c = await conn()
      pending.delete(id)
      await (tails.get(id) ?? Promise.resolve()).catch(() => {})
      const abSnap = await call(() => artboards(c, id).get())
      await call(() => projects(c).doc(id).delete())
      await Promise.all(abSnap.docs.map((d) => call(() => artboards(c, id).doc(d.id).delete())))
      stored.delete(id)
    },
  }
}
