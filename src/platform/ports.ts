import type { Id, PaletteEntry, Project, ProjectMeta } from '../model'

export interface StoragePort {
  listProjects(): Promise<ProjectMeta[]>
  loadProject(id: Id): Promise<Project | null>
  saveProject(p: Project): Promise<void>
  deleteProject(id: Id): Promise<void>
}

export type AiStatus = { ok: true } | { ok: false; reason: string }

export interface AiPort {
  status(): Promise<AiStatus>
  analyzeTheme(input: { images: Blob[]; palette: PaletteEntry[] }, signal: AbortSignal): Promise<unknown>
}

export interface DownloadPort {
  save(filename: string, blob: Blob): Promise<void>
}

export interface Platform {
  storage: StoragePort
  ai: AiPort
  download: DownloadPort
}
