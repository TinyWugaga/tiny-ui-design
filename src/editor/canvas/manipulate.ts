import type { PointerEvent as RPointerEvent } from 'react'
import type { Id, Node, Project } from '../../model'
import { useEditor } from '../../store/editor'
import { artboardRect, nodeWorldRect, parentOrigin, unionRect, type Rect } from '../coords'
import { clearGuides, useGuides } from '../guides'
import { trackDrag } from '../interaction'
import { collectTargets, movingLines, resizeRect, snapLines, snapMove, SNAP_THRESHOLD_SCREEN, type Handle, type SnapTargets } from '../snap'
import { locateNode } from '../tree'

const snapOff = (e: PointerEvent) => e.metaKey || e.ctrlKey

/** Snap targets in world space: the artboard plus siblings of the first selected node that are not being moved. */
export function snapTargetsFor(doc: Project, ids: readonly Id[]): SnapTargets {
  const loc = locateNode(doc, ids[0]!)
  if (!loc) return { x: [], y: [] }
  const rects: Rect[] = [artboardRect(loc.artboard)]
  for (const s of loc.siblings) if (!ids.includes(s.id) && !s.hidden) rects.push(nodeWorldRect(loc.artboard, loc.chain, s))
  return collectTargets(rects)
}

function mutateNode(d: Project, id: Id, fn: (n: Node) => void) {
  const loc = locateNode(d, id)
  if (loc) fn(loc.node)
}

/** Drags every selected node by the pointer delta with snapping, as one history entry. */
export function startMoveSelection(e: RPointerEvent) {
  const s = useEditor.getState()
  if (!s.doc) return
  const origins = new Map<Id, { x: number; y: number }>()
  const worldRects: Rect[] = []
  for (const id of s.ui.selection) {
    const loc = locateNode(s.doc, id)
    if (!loc) continue
    origins.set(id, { x: loc.node.x, y: loc.node.y })
    worldRects.push(nodeWorldRect(loc.artboard, loc.chain, loc.node))
  }
  const start = unionRect(worldRects)
  if (!start) return
  const ids = [...origins.keys()]
  const targets = snapTargetsFor(s.doc, ids)
  trackDrag(e, {
    onStart: () => useEditor.getState().begin('移動'),
    onMove: (dx, dy, ev) => {
      const { zoom } = useEditor.getState().ui.viewport
      let wx = dx / zoom
      let wy = dy / zoom
      if (!snapOff(ev)) {
        const r = snapMove({ ...start, x: start.x + wx, y: start.y + wy }, targets, SNAP_THRESHOLD_SCREEN / zoom)
        wx += r.dx
        wy += r.dy
        useGuides.setState({ x: r.guidesX, y: r.guidesY })
      } else clearGuides()
      useEditor.getState().update((d) => {
        for (const [id, o] of origins) mutateNode(d as Project, id, (n) => {
          n.x = Math.round(o.x + wx)
          n.y = Math.round(o.y + wy)
        })
      })
    },
    onEnd: (moved) => {
      clearGuides()
      if (moved) useEditor.getState().end()
    },
  })
}

export function startResize(e: RPointerEvent, id: Id, handle: Handle) {
  const s = useEditor.getState()
  if (!s.doc) return
  const loc = locateNode(s.doc, id)
  if (!loc) return
  const orig: Rect = { x: loc.node.x, y: loc.node.y, width: loc.node.width, height: loc.node.height }
  const origin = parentOrigin(loc.artboard, loc.chain)
  const targets = snapTargetsFor(s.doc, [id])
  trackDrag(e, {
    threshold: 1,
    onStart: () => useEditor.getState().begin('縮放'),
    onMove: (dx, dy, ev) => {
      const { zoom } = useEditor.getState().ui.viewport
      const keepAspect = ev.shiftKey
      let lx = dx / zoom
      let ly = dy / zoom
      let r = resizeRect(orig, handle, lx, ly, { keepAspect })
      if (!snapOff(ev) && !keepAspect) {
        const world = { ...r, x: r.x + origin.x, y: r.y + origin.y }
        const snap = snapLines(movingLines(world, handle), targets, SNAP_THRESHOLD_SCREEN / zoom)
        lx += snap.dx
        ly += snap.dy
        r = resizeRect(orig, handle, lx, ly)
        useGuides.setState({ x: snap.guidesX, y: snap.guidesY })
      } else clearGuides()
      useEditor.getState().update((d) => mutateNode(d as Project, id, (n) => {
        n.x = Math.round(r.x)
        n.y = Math.round(r.y)
        n.width = Math.round(r.width)
        n.height = Math.round(r.height)
      }))
    },
    onEnd: (moved) => {
      clearGuides()
      if (moved) useEditor.getState().end()
    },
  })
}
