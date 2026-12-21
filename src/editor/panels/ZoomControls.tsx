import { useEditor } from '../../store/editor'
import { fitAll, setZoom } from '../actions'

export function ZoomControls() {
  const zoom = useEditor((s) => s.ui.viewport.zoom)
  return (
    <div className="flex items-center rounded-xs border border-retro-cobalt bg-white font-mono text-xs" data-testid="zoom-controls">
      <button type="button" className="px-2 py-0.5 text-retro-cobalt hover:bg-retro-lavender" onClick={() => setZoom(zoom / 1.25)} title="縮小" aria-label="縮小">−</button>
      <button type="button" data-testid="zoom-value" className="w-12 border-x border-retro-cobalt py-0.5 text-center font-medium text-retro-ink tabular-nums hover:bg-retro-lavender" onClick={() => setZoom(1)} title="回到 100%（⌘0）">
        {Math.round(zoom * 100)}%
      </button>
      <button type="button" className="px-2 py-0.5 text-retro-cobalt hover:bg-retro-lavender" onClick={() => setZoom(zoom * 1.25)} title="放大" aria-label="放大">＋</button>
      <button type="button" className="border-l border-retro-cobalt px-2 py-0.5 text-retro-cobalt hover:bg-retro-lavender" onClick={fitAll} title="顯示全部畫板（⇧1）">全部</button>
    </div>
  )
}
