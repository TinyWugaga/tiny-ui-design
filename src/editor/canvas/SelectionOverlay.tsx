import type { PointerEvent as RPointerEvent } from 'react'
import { useEditor } from '../../store/editor'
import { artboardRect, nodeWorldRect, rectToScreen, worldToScreen, type Rect } from '../coords'
import { useGuides } from '../guides'
import { interaction } from '../interaction'
import { HANDLES, type Handle } from '../snap'
import { findArtboard, locateNode } from '../tree'
import { startResize } from './manipulate'

type Sel = { id: string; rect: Rect; kind: 'component' | 'group' | 'artboard' }

export function useSelectionRects(): Sel[] {
  const doc = useEditor((s) => s.doc)
  const selection = useEditor((s) => s.ui.selection)
  const vp = useEditor((s) => s.ui.viewport)
  if (!doc) return []
  const out: Sel[] = []
  for (const id of selection) {
    const loc = locateNode(doc, id)
    if (loc) {
      out.push({ id, kind: loc.node.kind, rect: rectToScreen(nodeWorldRect(loc.artboard, loc.chain, loc.node), vp) })
      continue
    }
    const ab = findArtboard(doc, id)
    if (ab) out.push({ id, kind: 'artboard', rect: rectToScreen(artboardRect(ab.artboard), vp) })
  }
  return out
}

const CURSOR: Record<Handle, string> = { n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize', ne: 'nesw-resize', sw: 'nesw-resize', nw: 'nwse-resize', se: 'nwse-resize' }

function handlePos(r: Rect, h: Handle) {
  const x = h.includes('w') ? r.x : h.includes('e') ? r.x + r.width : r.x + r.width / 2
  const y = h.includes('n') ? r.y : h.includes('s') ? r.y + r.height : r.y + r.height / 2
  return { x, y }
}

function Handles({ id, rect }: { id: string; rect: Rect }) {
  return (
    <>
      {HANDLES.map((h) => {
        const p = handlePos(rect, h)
        const onPointerDown = (e: RPointerEvent) => {
          if (e.button !== 0 || interaction.spacePressed) return
          e.stopPropagation()
          startResize(e, id, h)
        }
        return (
          <div
            key={h}
            data-handle={h}
            onPointerDown={onPointerDown}
            className="pointer-events-auto absolute border-[1.5px] border-retro-cobalt bg-retro-surface"
            style={{ left: p.x - 4, top: p.y - 4, width: 8, height: 8, cursor: CURSOR[h] }}
          />
        )
      })}
    </>
  )
}

function Guides() {
  const g = useGuides()
  const vp = useEditor((s) => s.ui.viewport)
  return (
    <>
      {g.x.map((x) => (
        <div key={`x${x}`} data-guide="x" className="absolute top-0 bottom-0 w-px bg-retro-error" style={{ left: worldToScreen({ x, y: 0 }, vp).x }} />
      ))}
      {g.y.map((y) => (
        <div key={`y${y}`} data-guide="y" className="absolute left-0 right-0 h-px bg-retro-error" style={{ top: worldToScreen({ x: 0, y }, vp).y }} />
      ))}
    </>
  )
}

export function SelectionOverlay({ children }: { children?: React.ReactNode }) {
  const rects = useSelectionRects()
  const single = rects.length === 1 && rects[0]!.kind === 'component' ? rects[0]! : null
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" data-testid="selection-overlay">
      <Guides />
      {rects.map(({ id, rect, kind }) => (
        <div
          key={id}
          data-selection-for={id}
          className={`absolute border-[1.5px] border-retro-cobalt ${kind === 'group' ? 'border-dashed' : ''}`}
          style={{ left: rect.x, top: rect.y, width: rect.width, height: rect.height }}
        />
      ))}
      {single && <Handles id={single.id} rect={single.rect} />}
      {children}
    </div>
  )
}
