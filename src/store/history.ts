import type { Patch } from 'immer'

export interface HistoryEntry {
  label: string
  patches: Patch[]
  inversePatches: Patch[]
  mergeKey?: string
  at: number
}

export const HISTORY_LIMIT = 200
export const MERGE_WINDOW_MS = 500

export function pushEntry(past: HistoryEntry[], entry: HistoryEntry, limit = HISTORY_LIMIT): HistoryEntry[] {
  const last = past[past.length - 1]
  if (entry.mergeKey && last?.mergeKey === entry.mergeKey && entry.at - last.at <= MERGE_WINDOW_MS) {
    const merged: HistoryEntry = {
      ...last,
      patches: [...last.patches, ...entry.patches],
      inversePatches: [...entry.inversePatches, ...last.inversePatches],
      at: entry.at,
    }
    return [...past.slice(0, -1), merged]
  }
  const next = [...past, entry]
  return next.length > limit ? next.slice(next.length - limit) : next
}
