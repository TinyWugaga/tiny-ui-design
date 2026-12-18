import { anchorDownload } from '../anchorDownload'
import type { AiPort, Platform } from '../ports'
import { createDbStorage, type DbConnection } from './dbStorage'
import type { DbLike } from './dbTypes'

interface ClaudeRuntime {
  use(name: 'db'): Promise<DbLike | null>
  use(name: 'user'): Promise<{ id(): Promise<string | null> } | null>
}

let connection: Promise<DbConnection | null> | undefined

function connect(): Promise<DbConnection | null> {
  connection ??= (async () => {
    const claude = (globalThis as { claude?: ClaudeRuntime }).claude
    if (!claude) return null
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')])
    const uid = await user?.id()
    return db && uid ? { db, uid } : null
  })()
  return connection
}

const storage = createDbStorage(connect)

const ai: AiPort = {
  async status() {
    return { ok: false, reason: 'Artifact 版尚未接上 Claude' }
  },
  async analyzeTheme() {
    throw new Error('Artifact 版尚未接上 Claude')
  },
}

export const platform: Platform = { storage, ai, download: anchorDownload }
