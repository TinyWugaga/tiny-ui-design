import type { Rect } from './coords'

export const SNAP_THRESHOLD_SCREEN = 6
export const MIN_SIZE = 8

export interface SnapTargets {
  x: number[]
  y: number[]
}

export interface SnapResult {
  dx: number
  dy: number
  guidesX: number[]
  guidesY: number[]
}

export type Handle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'
export const HANDLES: Handle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']

export function rectLines(r: Rect): SnapTargets {
  return { x: [r.x, r.x + r.width / 2, r.x + r.width], y: [r.y, r.y + r.height / 2, r.y + r.height] }
}

export function collectTargets(rects: readonly Rect[]): SnapTargets {
  const x: number[] = []
  const y: number[] = []
  for (const r of rects) {
    const l = rectLines(r)
    x.push(...l.x)
    y.push(...l.y)
  }
  return { x, y }
}

function best(lines: readonly number[], targets: readonly number[], threshold: number): { delta: number; at: number[] } | null {
  let bestDelta = Infinity
  for (const l of lines)
    for (const t of targets) {
      const d = t - l
      if (Math.abs(d) <= threshold && Math.abs(d) < Math.abs(bestDelta)) bestDelta = d
    }
  if (!Number.isFinite(bestDelta)) return null
  const at = new Set<number>()
  for (const l of lines) for (const t of targets) if (Math.abs(t - (l + bestDelta)) < 0.5) at.add(t)
  return { delta: bestDelta, at: [...at] }
}

/**
 * Snaps the given lines of a moving rect to the nearest target line within `threshold` (same units as the rect).
 * `lines` defaults to the rect's left/center/right and top/middle/bottom.
 */
export function snapLines(lines: SnapTargets, targets: SnapTargets, threshold: number): SnapResult {
  const bx = best(lines.x, targets.x, threshold)
  const by = best(lines.y, targets.y, threshold)
  return { dx: bx?.delta ?? 0, dy: by?.delta ?? 0, guidesX: bx?.at ?? [], guidesY: by?.at ?? [] }
}

export function snapMove(rect: Rect, targets: SnapTargets, threshold: number): SnapResult {
  return snapLines(rectLines(rect), targets, threshold)
}

/** Resizes `orig` by dragging `handle` by (dx, dy). Keeps the opposite edge fixed; with keepAspect, preserves orig's ratio. */
export function resizeRect(orig: Rect, handle: Handle, dx: number, dy: number, opts: { keepAspect?: boolean; min?: number } = {}): Rect {
  const min = opts.min ?? MIN_SIZE
  const hasE = handle.includes('e'), hasW = handle.includes('w'), hasN = handle.includes('n'), hasS = handle.includes('s')
  let w = orig.width + (hasE ? dx : hasW ? -dx : 0)
  let h = orig.height + (hasS ? dy : hasN ? -dy : 0)
  if (opts.keepAspect && orig.width > 0 && orig.height > 0) {
    const sx = Math.max(0, w / orig.width)
    const sy = Math.max(0, h / orig.height)
    const horizontal = hasE || hasW
    const vertical = hasN || hasS
    let k = horizontal && vertical ? Math.max(sx, sy) : horizontal ? sx : sy
    k = Math.max(k, min / orig.width, min / orig.height)
    w = orig.width * k
    h = orig.height * k
  }
  w = Math.max(min, w)
  h = Math.max(min, h)
  let x = orig.x
  let y = orig.y
  if (hasW) x = orig.x + orig.width - w
  else if (!hasE && opts.keepAspect) x = orig.x + (orig.width - w) / 2
  if (hasN) y = orig.y + orig.height - h
  else if (!hasS && opts.keepAspect) y = orig.y + (orig.height - h) / 2
  return { x, y, width: w, height: h }
}

/** The x/y lines of a rect that move when dragging `handle`. */
export function movingLines(r: Rect, handle: Handle): SnapTargets {
  return {
    x: handle.includes('e') ? [r.x + r.width] : handle.includes('w') ? [r.x] : [],
    y: handle.includes('s') ? [r.y + r.height] : handle.includes('n') ? [r.y] : [],
  }
}
