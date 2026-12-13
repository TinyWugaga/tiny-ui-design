import { useCallback, useEffect, useMemo, useRef, type CSSProperties, type DragEvent, type PointerEvent as RPointerEvent } from 'react'
import { COMPONENT_TYPES, type ComponentType } from '../../model'
import { themeToCssVars } from '../../theme/cssVars'
import { useEditor } from '../../store/editor'
import { addComponent, artboardAtWorld, fitAll, setViewportSize, setZoom } from '../actions'
import { screenToWorld, zoomAt } from '../coords'
import { interaction, trackDrag } from '../interaction'
import { activeTheme, currentPage } from '../tree'
import { useKeydown } from '../useShortcuts'
import { ArtboardView } from './ArtboardView'
import { SelectionOverlay } from './SelectionOverlay'

export const DND_MIME = 'application/x-tui-component'

function World() {
  const vp = useEditor((s) => s.ui.viewport)
  const page = useEditor((s) => (s.doc ? currentPage(s.doc, s.ui.pageId) : undefined))
  const theme = useEditor((s) => (s.doc ? activeTheme(s.doc) : undefined))
  const vars = useMemo(() => (theme ? (themeToCssVars(theme) as CSSProperties) : {}), [theme])
  return (
    <div
      data-testid="world"
      style={{ position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', transform: `translate(${vp.panX}px, ${vp.panY}px) scale(${vp.zoom})` }}
    >
      {page?.artboards.map((a) => <ArtboardView key={a.id} artboard={a} themeVars={vars} />)}
    </div>
  )
}

export function CanvasViewport({ overlay }: { overlay?: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const pageId = useEditor((s) => s.ui.pageId)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      if (entry) setViewportSize({ width: entry.contentRect.width, height: entry.contentRect.height })
    })
    ro.observe(el)
    setViewportSize({ width: el.clientWidth, height: el.clientHeight })
    fitAll()
    return () => ro.disconnect()
  }, [pageId])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const { ui, setUi } = useEditor.getState()
      const r = el.getBoundingClientRect()
      if (e.ctrlKey || e.metaKey) {
        const factor = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.01))
        setUi({ viewport: zoomAt(ui.viewport, { x: e.clientX - r.left, y: e.clientY - r.top }, ui.viewport.zoom * factor) })
      } else {
        setUi({ viewport: { ...ui.viewport, panX: ui.viewport.panX - e.deltaX, panY: ui.viewport.panY - e.deltaY } })
      }
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        interaction.spacePressed = true
        if (ref.current) ref.current.style.cursor = 'grab'
      }
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        interaction.spacePressed = false
        if (ref.current) ref.current.style.cursor = ''
      }
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])

  useKeydown(
    useCallback((e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      if (e.key === 'Escape') {
        const s = useEditor.getState()
        if (s.txn) s.cancel()
        else if (s.ui.enteredGroupId) s.setUi({ selection: [s.ui.enteredGroupId], enteredGroupId: null })
        else s.setUi({ selection: [] })
      } else if (mod && e.key === '0') {
        e.preventDefault()
        setZoom(1)
      } else if (e.shiftKey && (e.key === '!' || e.code === 'Digit1') && !mod) {
        e.preventDefault()
        fitAll()
      } else if (e.code === 'Space') {
        e.preventDefault()
      }
    }, []),
  )

  const onPointerDown = (e: RPointerEvent) => {
    const pan = e.button === 1 || (e.button === 0 && interaction.spacePressed)
    if (pan) {
      e.preventDefault()
      const start = useEditor.getState().ui.viewport
      trackDrag(e, {
        threshold: 0,
        onMove: (dx, dy) => useEditor.getState().setUi({ viewport: { ...start, panX: start.panX + dx, panY: start.panY + dy } }),
      })
      return
    }
    if (e.button === 0 && !e.shiftKey) useEditor.getState().setUi({ selection: [], enteredGroupId: null })
  }

  const onDragOver = (e: DragEvent) => {
    if (e.dataTransfer.types.includes(DND_MIME)) {
      e.preventDefault()
      e.dataTransfer.dropEffect = 'copy'
    }
  }

  const onDrop = (e: DragEvent) => {
    const type = e.dataTransfer.getData(DND_MIME) as ComponentType
    if (!COMPONENT_TYPES.includes(type)) return
    e.preventDefault()
    const { doc, ui } = useEditor.getState()
    if (!doc || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    const world = screenToWorld({ x: e.clientX - r.left, y: e.clientY - r.top }, ui.viewport)
    const ab = artboardAtWorld(doc, ui, world)
    if (ab) addComponent(type, { artboardId: ab.id, center: { x: world.x - ab.canvasX, y: world.y - ab.canvasY } })
    else addComponent(type)
  }

  return (
    <div
      ref={ref}
      data-testid="canvas"
      className="absolute inset-0 overflow-hidden bg-zinc-200"
      style={{ backgroundImage: 'radial-gradient(rgba(0,0,0,0.08) 1px, transparent 1px)', backgroundSize: '16px 16px', touchAction: 'none' }}
      onPointerDown={onPointerDown}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <World />
      <SelectionOverlay>{overlay}</SelectionOverlay>
    </div>
  )
}
