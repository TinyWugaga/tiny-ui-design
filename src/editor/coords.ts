import type { Artboard, Node } from '../model'

export interface Point { x: number; y: number }
export interface Rect { x: number; y: number; width: number; height: number }
export interface Viewport { zoom: number; panX: number; panY: number }

export const MIN_ZOOM = 0.1
export const MAX_ZOOM = 4

export const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z))

export function worldToScreen(p: Point, vp: Viewport): Point {
  return { x: p.x * vp.zoom + vp.panX, y: p.y * vp.zoom + vp.panY }
}

export function screenToWorld(p: Point, vp: Viewport): Point {
  return { x: (p.x - vp.panX) / vp.zoom, y: (p.y - vp.panY) / vp.zoom }
}

export function rectToScreen(r: Rect, vp: Viewport): Rect {
  const o = worldToScreen(r, vp)
  return { x: o.x, y: o.y, width: r.width * vp.zoom, height: r.height * vp.zoom }
}

/** World position of the origin of a node's parent (artboard or innermost group in `chain`). */
export function parentOrigin(artboard: Artboard, chain: readonly Node[]): Point {
  let x = artboard.canvasX
  let y = artboard.canvasY
  for (const g of chain) {
    x += g.x
    y += g.y
  }
  return { x, y }
}

export function nodeWorldRect(artboard: Artboard, chain: readonly Node[], node: Node): Rect {
  const o = parentOrigin(artboard, chain)
  return { x: o.x + node.x, y: o.y + node.y, width: node.width, height: node.height }
}

export function worldToLocal(p: Point, artboard: Artboard, chain: readonly Node[]): Point {
  const o = parentOrigin(artboard, chain)
  return { x: p.x - o.x, y: p.y - o.y }
}

export function screenToLocal(p: Point, vp: Viewport, artboard: Artboard, chain: readonly Node[]): Point {
  return worldToLocal(screenToWorld(p, vp), artboard, chain)
}

/** New viewport with zoom changed while the screen point `anchor` stays over the same world point. */
export function zoomAt(vp: Viewport, anchor: Point, zoom: number): Viewport {
  const z = clampZoom(zoom)
  const w = screenToWorld(anchor, vp)
  return { zoom: z, panX: anchor.x - w.x * z, panY: anchor.y - w.y * z }
}

export function unionRect(rects: readonly Rect[]): Rect | null {
  if (rects.length === 0) return null
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity
  for (const r of rects) {
    x1 = Math.min(x1, r.x); y1 = Math.min(y1, r.y)
    x2 = Math.max(x2, r.x + r.width); y2 = Math.max(y2, r.y + r.height)
  }
  return { x: x1, y: y1, width: x2 - x1, height: y2 - y1 }
}

export function fitRect(r: Rect, size: { width: number; height: number }, padding = 48): Viewport {
  const zoom = clampZoom(Math.min((size.width - padding * 2) / r.width, (size.height - padding * 2) / r.height, 1))
  return {
    zoom,
    panX: (size.width - r.width * zoom) / 2 - r.x * zoom,
    panY: (size.height - r.height * zoom) / 2 - r.y * zoom,
  }
}

export function containsPoint(r: Rect, p: Point): boolean {
  return p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height
}

export function artboardRect(a: Artboard): Rect {
  return { x: a.canvasX, y: a.canvasY, width: a.width, height: a.height }
}
