import { openDB, type DBSchema } from 'idb'
import type { Project } from '../../model'
import { anchorDownload } from '../anchorDownload'
import type { AiPort, Platform, StoragePort } from '../ports'

interface TuiDB extends DBSchema {
  projects: { key: string; value: Project }
}

const db = () =>
  openDB<TuiDB>('tiny-ui-design', 1, {
    upgrade(d) {
      d.createObjectStore('projects', { keyPath: 'id' })
    },
  })

const storage: StoragePort = {
  async listProjects() {
    const all = await (await db()).getAll('projects')
    return all.map(({ id, name, updatedAt }) => ({ id, name, updatedAt }))
  },
  async loadProject(id) {
    return (await (await db()).get('projects', id)) ?? null
  },
  async saveProject(p) {
    await (await db()).put('projects', p)
  },
  async deleteProject(id) {
    await (await db()).delete('projects', id)
  },
}

const ai: AiPort = {
  async status() {
    return { ok: false, reason: 'CLI 橋接尚未實作（T-015）' }
  },
  async analyzeTheme() {
    throw new Error('CLI 橋接尚未實作（T-015）')
  },
}

export const platform: Platform = { storage, ai, download: anchorDownload }
