import { useEditor } from '../../store/editor'
import { fitAll, setZoom } from '../actions'

export function ZoomControls() {
  const zoom = useEditor((s) => s.ui.viewport.zoom)
  return (
    <div className="flex items-center gap-1" data-testid="zoom-controls">
      <button type="button" className="rounded px-1.5 hover:bg-zinc-100" onClick={() => setZoom(zoom / 1.25)} title="縮小">−</button>
      <button type="button" data-testid="zoom-value" className="w-12 rounded text-center tabular-nums hover:bg-zinc-100" onClick={() => setZoom(1)} title="回到 100%（⌘0）">
        {Math.round(zoom * 100)}%
      </button>
      <button type="button" className="rounded px-1.5 hover:bg-zinc-100" onClick={() => setZoom(zoom * 1.25)} title="放大">＋</button>
      <button type="button" className="rounded px-1.5 hover:bg-zinc-100" onClick={fitAll} title="顯示全部畫板（⇧1）">全部</button>
    </div>
  )
}
