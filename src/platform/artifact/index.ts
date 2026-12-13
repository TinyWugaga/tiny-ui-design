import type { Project } from '../../model'
import { anchorDownload } from '../anchorDownload'
import type { AiPort, Platform, StoragePort } from '../ports'

const mem = new Map<string, Project>()

const storage: StoragePort = {
  async listProjects() {
    return [...mem.values()].map(({ id, name, updatedAt }) => ({ id, name, updatedAt }))
  },
  async loadProject(id) {
    return mem.get(id) ?? null
  },
  async saveProject(p) {
    mem.set(p.id, structuredClone(p))
  },
  async deleteProject(id) {
    mem.delete(id)
  },
}

const ai: AiPort = {
  async status() {
    return { ok: false, reason: 'Artifact 版尚未接上 Claude' }
  },
  async analyzeTheme() {
    throw new Error('Artifact 版尚未接上 Claude')
  },
}

export const platform: Platform = { storage, ai, download: anchorDownload }
