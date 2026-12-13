import { useEditor } from '../../store/editor'
import { artboardRect, nodeWorldRect, rectToScreen, type Rect } from '../coords'
import { findArtboard, locateNode } from '../tree'

export function useSelectionRects(): { id: string; rect: Rect; kind: 'node' | 'artboard' }[] {
  const doc = useEditor((s) => s.doc)
  const selection = useEditor((s) => s.ui.selection)
  const vp = useEditor((s) => s.ui.viewport)
  if (!doc) return []
  const out: { id: string; rect: Rect; kind: 'node' | 'artboard' }[] = []
  for (const id of selection) {
    const loc = locateNode(doc, id)
    if (loc) {
      out.push({ id, kind: 'node', rect: rectToScreen(nodeWorldRect(loc.artboard, loc.chain, loc.node), vp) })
      continue
    }
    const ab = findArtboard(doc, id)
    if (ab) out.push({ id, kind: 'artboard', rect: rectToScreen(artboardRect(ab.artboard), vp) })
  }
  return out
}

export function SelectionOverlay({ children }: { children?: React.ReactNode }) {
  const rects = useSelectionRects()
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" data-testid="selection-overlay">
      {rects.map(({ id, rect }) => (
        <div
          key={id}
          data-selection-for={id}
          className="absolute border border-blue-500"
          style={{ left: rect.x, top: rect.y, width: rect.width, height: rect.height }}
        />
      ))}
      {children}
    </div>
  )
}
