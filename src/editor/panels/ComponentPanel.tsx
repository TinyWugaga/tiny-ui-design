import { COMPONENTS } from '../../components/registry'
import { COMPONENT_TYPES } from '../../model'
import { addArtboard, addComponent } from '../actions'
import { DND_MIME } from '../canvas/CanvasViewport'
import { promptDialog } from '../../ui/dialogs'

const SIZE = /^(\d+)\s*[x×*]\s*(\d+)$/i

export function ComponentPanel() {
  const onAddArtboard = async (value: string) => {
    if (value === 'custom') {
      const input = await promptDialog({
        title: '自訂畫板尺寸',
        label: '寬×高（px）',
        defaultValue: '1280×800',
        confirmLabel: '新增',
        validate: (v) => (SIZE.test(v) ? null : '請輸入「寬×高」，例如 1280×800'),
      })
      const m = input?.match(SIZE)
      if (m) addArtboard({ width: Math.max(1, Number(m[1])), height: Math.max(1, Number(m[2])) })
    } else if (value === 'desktop' || value === 'tablet' || value === 'mobile') addArtboard(value)
  }
  return (
    <div className="flex flex-col gap-4 p-3">
      <section>
        <h2 className="mb-2 text-xs font-semibold text-zinc-500">新增畫板</h2>
        <div className="grid grid-cols-2 gap-1" data-testid="add-artboard">
          {[
            ['desktop', 'Desktop'],
            ['tablet', 'Tablet'],
            ['mobile', 'Mobile'],
            ['custom', '自訂…'],
          ].map(([v, label]) => (
            <button key={v} type="button" data-artboard-preset={v} className="rounded border border-zinc-200 px-2 py-1 text-xs hover:bg-zinc-50" onClick={() => void onAddArtboard(v!)}>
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
