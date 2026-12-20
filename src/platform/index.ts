import { platform as impl } from '#platform-impl'
import { createErrorLog, withErrorLog } from '../diagnostics/errorLog'
import type { Platform } from './ports'

function localStore(): Storage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

export const errorLog = createErrorLog(localStore())

export const platform: Platform = withErrorLog(impl, errorLog)
export type * from './ports'
