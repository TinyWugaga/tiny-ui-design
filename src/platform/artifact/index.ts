import type { Platform } from '../ports'
import { createDbStorage, type DbConnection } from './dbStorage'
import type { DbLike } from './dbTypes'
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

export const platform: Platform = { storage, ai, download }
