import { platform as impl } from '#platform-impl'
import type { Platform } from './ports'

export const platform: Platform = impl
export type * from './ports'
