import type { Capabilities, EnvPort, Platform } from '../ports'
import { createDbStorage, type DbConnection } from './dbStorage'
import { isDbError, type DbLike } from './dbTypes'
import { createDownloads, type DownloadsLike } from './downloads'
import { createSampleAi, type SampleLike } from './sampleAi'

interface ClaudeRuntime {
  use(name: 'db'): Promise<DbLike | null>
  use(name: 'user'): Promise<{ id(): Promise<string | null> } | null>
  use(name: 'sample'): Promise<SampleLike | null>
  use(name: 'downloads'): Promise<DownloadsLike | null>
}

const runtime = () => (globalThis as { claude?: ClaudeRuntime }).claude

let connection: Promise<DbConnection | null> | undefined

function connect(): Promise<DbConnection | null> {
  connection ??= (async () => {
    const claude = runtime()
    if (!claude) return null
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')])
    const uid = await user?.id()
    return db && uid ? { db, uid } : null
  })()
  return connection
}

const storage = createDbStorage(connect)

let sample: Promise<SampleLike | null> | undefined

const ai = createSampleAi(() => (sample ??= runtime()?.use('sample') ?? Promise.resolve(null)))

let downloads: Promise<DownloadsLike | null> | undefined

const download = createDownloads(() => (downloads ??= runtime()?.use('downloads') ?? Promise.resolve(null)))

const PROBE_MS = 5000

async function probe<T>(p: Promise<T | null> | undefined): Promise<T | null> {
  if (!p) return null
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<null>((resolve) => (timer = setTimeout(() => resolve(null), PROBE_MS)))
  try {
    return await Promise.race([p.catch(() => null), timeout])
  } finally {
    clearTimeout(timer)
  }
}

const env: EnvPort = {
  target: 'artifact',
  async capabilities(): Promise<Capabilities> {
    const claude = runtime()
    const [db, user, s, d] = await Promise.all([
      probe(claude?.use('db')),
      probe(claude?.use('user')),
      probe((sample ??= claude?.use('sample') ?? Promise.resolve(null))),
      probe((downloads ??= claude?.use('downloads') ?? Promise.resolve(null))),
    ])
    const limits = s ? await probe(s.limits()) : null
    return { db: !!db, user: !!user, sample: !!s, downloads: !!d, sampleImages: !!limits?.images }
  },
  async sendDiagnostics(diagnostics) {
    const conn = await connect()
    if (!conn) throw new Error('無法使用儲存空間，診斷資訊沒有送出。')
    try {
      await conn.db.doc(`diagnostics/${conn.uid}`).set(diagnostics)
    } catch (e) {
      throw new Error(`診斷資訊沒有送出：${isDbError(e) ? `${e.code} ${e.message}` : String(e)}`)
    }
  },
}

export const platform: Platform = { storage, ai, download, env }
