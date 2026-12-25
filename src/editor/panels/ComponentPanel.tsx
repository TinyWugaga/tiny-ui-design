import { COMPONENTS } from '../../components/registry'
import { useState } from 'react'
import { addArtboard, addComponent } from '../actions'
import { DND_MIME } from '../canvas/CanvasViewport'
import { promptDialog } from '../../ui/dialogs'
import { AddIcon, COMPONENT_ICONS, ImageIcon, InfoIcon, SearchIcon } from '../../ui/icons'
import { ScreenFromImageDialog } from '../../screen-gen/ScreenFromImageDialog'
import { filterComponents } from '../quickStyle'

const SIZE = /^(\d+)\s*[x×*]\s*(\d+)$/i

export function ComponentPanel() {
  const [query, setQuery] = useState('')
  const [fromImage, setFromImage] = useState(false)
  const types = filterComponents(query)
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
    <div className="flex flex-col gap-3 p-3">
      <h2 className="font-display text-sm font-bold text-retro-cobalt">新增元件</h2>
      <label className="flex items-center gap-1.5 rounded-xs border border-retro-cobalt bg-white px-2 py-1 focus-within:ring-1 focus-within:ring-retro-cobalt">
        <SearchIcon size={14} className="shrink-0 text-retro-muted" />
        <input
          type="search"
          data-testid="component-search"
          aria-label="搜尋元件"
          placeholder="搜尋元件…"
          className="min-w-0 flex-1 bg-transparent text-xs text-retro-ink outline-none placeholder:text-retro-muted"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <ul className="grid gap-1" data-testid="component-panel">
        {types.map((t) => {
          const Icon = COMPONENT_ICONS[t]
          return (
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
                className="group flex w-full items-center gap-2 rounded-xs border border-transparent px-2 py-1.5 text-left text-sm text-retro-ink hover:border-retro-cobalt hover:bg-retro-lavender"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-xs border border-retro-cobalt bg-retro-surface text-retro-cobalt">
                  <Icon size={14} />
                </span>
                <span className="min-w-0 flex-1 truncate">{COMPONENTS[t].label}</span>
                <span className="font-mono text-[11px] text-retro-muted">{t}</span>
                <AddIcon size={14} className="shrink-0 text-retro-cobalt" />
              </button>
            </li>
          )
        })}
        {types.length === 0 && <li className="px-2 py-3 text-center text-xs text-retro-muted" data-testid="component-search-empty">沒有符合「{query.trim()}」的元件</li>}
      </ul>
      <section className="border-t border-retro-outline pt-3">
        <h3 className="retro-label mb-2">新增畫板</h3>
        <div className="grid grid-cols-2 gap-1.5" data-testid="add-artboard">
          {[
            ['desktop', 'Desktop'],
            ['tablet', 'Tablet'],
            ['mobile', 'Mobile'],
            ['custom', '自訂…'],
          ].map(([v, label]) => (
            <button key={v} type="button" data-artboard-preset={v} className="retro-btn px-2 py-1 text-xs" onClick={() => void onAddArtboard(v!)}>
              {label}
            </button>
          ))}
        </div>
        <button type="button" data-testid="screen-from-image-open" className="retro-btn-primary mt-1.5 w-full px-2 py-1 text-xs" onClick={() => setFromImage(true)}>
          <ImageIcon size={14} />
          從圖片產生畫面…
        </button>
        {fromImage && <ScreenFromImageDialog onClose={() => setFromImage(false)} />}
      </section>
      <aside className="flex gap-2 rounded-xs border border-retro-cobalt bg-retro-pink-soft p-2 text-xs leading-relaxed text-retro-muted" data-testid="component-hint">
        <InfoIcon size={14} className="mt-0.5 shrink-0 text-retro-cobalt" />
        <p>點擊元件會加到目前畫板中央，也可以直接拖曳到畫板上的指定位置。</p>
      </aside>
    </div>
  )
}
