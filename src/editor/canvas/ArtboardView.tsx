import { memo, type CSSProperties, type PointerEvent as RPointerEvent } from 'react'
import { styleValueToCss } from '../../components/style'
import type { Artboard } from '../../model'
import { useEditor } from '../../store/editor'
import { interaction, trackDrag } from '../interaction'
import { NodeView } from './NodeView'

function startArtboardDrag(e: RPointerEvent, artboard: Artboard) {
  const origin = { x: artboard.canvasX, y: artboard.canvasY }
  trackDrag(e, {
    onStart: () => useEditor.getState().begin('移動畫板'),
    onMove: (dx, dy) => {
      const { zoom } = useEditor.getState().ui.viewport
      useEditor.getState().update((d) => {
        const ab = d.pages.flatMap((p) => p.artboards).find((a) => a.id === artboard.id)
        if (!ab) return
        ab.canvasX = Math.round(origin.x + dx / zoom)
        ab.canvasY = Math.round(origin.y + dy / zoom)
      })
    },
    onEnd: (moved) => moved && useEditor.getState().end(),
  })
}

export const ArtboardView = memo(function ArtboardView({ artboard, themeVars }: { artboard: Artboard; themeVars: CSSProperties }) {
  const zoom = useEditor((s) => s.ui.viewport.zoom)
  const onTitleDown = (e: RPointerEvent) => {
    if (e.button !== 0 || interaction.spacePressed) return
    e.stopPropagation()
    useEditor.getState().setUi({ selection: [artboard.id] })
    startArtboardDrag(e, artboard)
  }
  return (
    <div data-artboard-id={artboard.id} style={{ position: 'absolute', left: artboard.canvasX, top: artboard.canvasY, width: artboard.width, height: artboard.height }}>
      <div
        data-artboard-title={artboard.id}
        onPointerDown={onTitleDown}
        className="absolute left-0 cursor-default select-none whitespace-nowrap font-mono font-medium text-retro-cobalt"
        style={{ bottom: '100%', transform: `scale(${1 / zoom})`, transformOrigin: '0 100%', fontSize: 12, paddingBottom: 4 }}
      >
        {artboard.name} <span className="text-retro-subtle">{artboard.width}×{artboard.height}</span>
      </div>
      <div
        className="tui-artboard"
        style={{
          ...themeVars,
          position: 'absolute',
          inset: 0,
          background: artboard.background ? styleValueToCss(artboard.background) : 'var(--tui-color-background)',
          boxShadow: '0 1px 3px rgba(0,0,0,0.12)',
          overflow: 'visible',
        }}
      >
        {artboard.nodes.map((n) => (
          <NodeView key={n.id} node={n} selectId={n.id} />
        ))}
      </div>
    </div>
  )
})
