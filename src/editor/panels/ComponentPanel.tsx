import { COMPONENTS } from '../../components/registry'
import { COMPONENT_TYPES } from '../../model'
import { addArtboard, addComponent } from '../actions'
import { DND_MIME } from '../canvas/CanvasViewport'

export function ComponentPanel() {
  const onAddArtboard = (value: string) => {
    if (value === 'custom') {
      const input = window.prompt('自訂尺寸（寬×高）', '1280×800')
      const m = input?.match(/(\d+)\s*[x×*]\s*(\d+)/i)
      if (m) addArtboard({ width: Math.max(1, Number(m[1])), height: Math.max(1, Number(m[2])) })
    } else if (value === 'desktop' || value === 'tablet' || value === 'mobile') addArtboard(value)
  }
  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-3">
      <section>
        <h2 className="mb-2 text-xs font-semibold text-zinc-500">新增畫板</h2>
        <div className="grid grid-cols-2 gap-1" data-testid="add-artboard">
          {[
            ['desktop', 'Desktop'],
            ['tablet', 'Tablet'],
            ['mobile', 'Mobile'],
            ['custom', '自訂…'],
          ].map(([v, label]) => (
            <button key={v} type="button" data-artboard-preset={v} className="rounded border border-zinc-200 px-2 py-1 text-xs hover:bg-zinc-50" onClick={() => onAddArtboard(v!)}>
              {label}
            </button>
          ))}
        </div>
      </section>
      <section>
        <h2 className="mb-2 text-xs font-semibold text-zinc-500">元件</h2>
        <ul className="grid gap-1" data-testid="component-panel">
          {COMPONENT_TYPES.map((t) => (
            <li key={t}>
              <button
                type="button"
                draggable
                data-add-component={t}
                onDragStart={(e) => {
                  e.dataTransfer.setData(DND_MIME, t)
                  e.dataTransfer.effectAllowed = 'copy'
                }}
                onClick={() => addComponent(t)}
                className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-sm hover:bg-zinc-100"
              >
                <span>{COMPONENTS[t].label}</span>
                <span className="text-xs text-zinc-400">{t}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
