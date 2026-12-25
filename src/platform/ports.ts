import type { Id, PaletteEntry, Project, ProjectMeta } from '../model'

export interface StoragePort {
  listProjects(): Promise<ProjectMeta[]>
  loadProject(id: Id): Promise<Project | null>
  saveProject(p: Project): Promise<void>
  deleteProject(id: Id): Promise<void>
}

export type AiStatus = { ok: true } | { ok: false; reason: string }

export interface ScreenImage {
  image: Blob
  width: number
  height: number
  /** Exact colours of the image's flat areas, most frequent first. */
  flatColors: string[]
}

export interface AiPort {
  status(): Promise<AiStatus>
  analyzeTheme(input: { images: Blob[]; palette: PaletteEntry[] }, signal: AbortSignal): Promise<unknown>
  /** `width`／`height` are the pixel size of `image`; returned boxes use the same pixels (SPEC-009). */
  analyzeScreen(input: ScreenImage, signal: AbortSignal): Promise<unknown>
}

export type StorageErrorCode = 'UNAVAILABLE' | 'NOT_CONFIRMED' | 'TIMEOUT' | 'TOO_LARGE' | 'QUOTA' | 'RATE_LIMITED' | 'CORRUPT' | 'INVALID' | 'UNKNOWN'

/** Error thrown by StoragePort implementations; `message` is shown to the user as is. */
export class StorageError extends Error {
  constructor(
    readonly code: StorageErrorCode,
    message: string,
  ) {
    super(message)
  }
}

export type DownloadErrorCode = 'DECLINED' | 'UNSUPPORTED_TYPE' | 'RATE_LIMITED' | 'UNAVAILABLE' | 'UNKNOWN'

/** Error thrown by DownloadPort implementations; `DECLINED` means the user said no and is not a failure. */
export class DownloadError extends Error {
  constructor(
    readonly code: DownloadErrorCode,
    message: string,
  ) {
    super(message)
  }
}

export interface DownloadPort {
  save(filename: string, blob: Blob): Promise<void>
}

export interface Capabilities {
  db: boolean
  user: boolean
  sample: boolean
  downloads: boolean
  sampleImages: boolean
}

/** What the running build can do, for diagnostics (SPEC-006). */
export interface EnvPort {
  target: 'local' | 'artifact'
  capabilities(): Promise<Capabilities>
  /** Stores the latest diagnostics where the artifact owner can read them; null where there is no such place. */
  sendDiagnostics: ((diagnostics: Record<string, unknown>) => Promise<void>) | null
}

export interface Platform {
  storage: StoragePort
  ai: AiPort
  download: DownloadPort
  env: EnvPort
}

export type AiErrorCode = 'FORBIDDEN' | 'BAD_REQUEST' | 'CLAUDE_NOT_FOUND' | 'TIMEOUT' | 'CANCELLED' | 'CLI_ERROR' | 'INVALID_OUTPUT' | 'BRIDGE_DOWN' | 'RATE_LIMITED' | 'UNKNOWN'

/** Error thrown by AiPort implementations; `code` follows SPEC-004's bridge error codes. `forUser` marks `message` as ready to show as is. */
export class AiError extends Error {
  constructor(
    readonly code: AiErrorCode,
    message: string,
    readonly forUser = false,
  ) {
    super(message)
  }
}
