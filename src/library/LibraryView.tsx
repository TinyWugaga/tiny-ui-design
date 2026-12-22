import { useState, type CSSProperties } from 'react'
import { ComponentStyles } from '../components/ComponentStyles'
import { COMPONENT_CATEGORIES, categoryLabel } from '../components/categories'
import { COMPONENTS } from '../components/registry'
import type { ComponentType, Theme } from '../model'
import { FONT_LABELS } from '../editor/panels/ThemePanel'
import { setActiveTheme } from '../editor/themeCommands'
import { activeTheme } from '../editor/tree'
import { useEditor } from '../store/editor'
import { ThemeFromImageDialog } from '../theme-gen/ThemeFromImageDialog'
import { themeToCssVars } from '../theme/cssVars'
import { AddIcon, COMPONENT_ICONS, SearchIcon, UploadIcon } from '../ui/icons'
import { addToCanvas, categoryCounts, filterLibrary, type CategoryFilter } from './catalog'
import { Frame, selectOptions } from './ComponentMatrix'

const COUNTS = categoryCounts()
const CATEGORY_ITEMS: { key: CategoryFilter; label: string }[] = [{ key: 'all', label: '全部' }, ...COMPONENT_CATEGORIES]

function ThemeExtractor({ theme }: { theme: Theme }) {
  const themes = useEditor((s) => s.doc?.themes ?? [])
  const [fromImage, setFromImage] = useState(false)
  const summary: [string, string][] = [
    ['圓角 md', `${theme.rounded.md}px`],
    ['邊框色', theme.colors.border],
    ['陰影 md', theme.shadow.md],
    ['標題字型', FONT_LABELS[theme.typography.headingFontFamily]],
  ]
  return (
    <section className="retro-panel overflow-hidden shadow-retro" data-testid="theme-extractor">
      <header className="flex items-center gap-2 border-b border-retro-cobalt bg-retro-cobalt px-3 py-1.5 text-white">
        <span className="font-mono text-xs font-medium">theme_extractor</span>
        <button type="button" data-testid="open-theme-from-image" className="ml-auto inline-flex items-center gap-1 rounded-xs border border-white/70 px-1.5 py-0.5 text-[11px] font-semibold hover:bg-white hover:text-retro-cobalt" onClick={() => setFromImage(true)}>
          <UploadIcon size={12} />
          更換參考圖
        </button>
      </header>
      <div className="flex flex-col gap-3 p-3">
        <div>
          <h3 className="retro-label mb-1.5">色票</h3>
          <ul className="grid gap-1" data-testid="theme-swatches">
            {themes.map((t) => {
              const active = t.id === theme.id
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    data-theme-swatch={t.id}
                    aria-pressed={active}
                    className={`flex w-full items-center gap-2 rounded-xs border px-2 py-1 text-left text-xs ${active ? 'border-retro-cobalt bg-retro-lavender font-semibold text-retro-cobalt' : 'border-transparent text-retro-ink hover:border-retro-cobalt hover:bg-retro-surface-low'}`}
                    onClick={() => !active && setActiveTheme(t.id)}
                  >
                    <span className="h-5 w-5 shrink-0 rounded-xs border border-retro-ink" style={{ background: t.colors.primary }} aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate">{t.name}</span>
                    <span className="font-mono text-[10px] text-retro-muted">{t.colors.primary}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
        <dl className="grid grid-cols-[64px_1fr] gap-x-2 gap-y-1 border-t border-retro-outline pt-3 text-xs" data-testid="theme-summary">
          {summary.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-retro-muted">{k}</dt>
              <dd className="truncate font-mono text-retro-ink" title={v}>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      {fromImage && <ThemeFromImageDialog onClose={() => setFromImage(false)} />}
    </section>
  )
}

function CategoryNav({ value, onChange }: { value: CategoryFilter; onChange: (c: CategoryFilter) => void }) {
  return (
    <nav className="retro-panel p-2" aria-label="元件分類" data-testid="category-nav">
      <h3 className="retro-label px-1 pb-1.5">分類</h3>
      <ul className="grid gap-0.5">
        {CATEGORY_ITEMS.map((c) => (
          <li key={c.key}>
            <button
              type="button"
              data-category={c.key}
              aria-pressed={value === c.key}
              className={`flex w-full items-center justify-between rounded-xs px-2 py-1 text-left text-sm ${value === c.key ? 'bg-retro-cobalt font-semibold text-white' : 'text-retro-ink hover:bg-retro-lavender'}`}
              onClick={() => onChange(c.key)}
            >
              <span>{c.label}</span>
              <span className="font-mono text-xs opacity-80">{COUNTS[c.key]}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function ComponentCard({ projectId, type, theme }: { projectId: string; type: ComponentType; theme: Theme }) {
  const def = COMPONENTS[type]
  const Icon = COMPONENT_ICONS[type]
  const variants = selectOptions(def, 'variant')
  const { width, height } = def.defaultSize
  return (
    <article className="retro-panel flex min-w-0 flex-col shadow-retro-sm" data-library-card={type}>
      <header className="flex items-center gap-2 border-b border-retro-cobalt px-3 py-2">
        <a href={`#/p/${encodeURIComponent(projectId)}/library/${type}`} className="flex min-w-0 items-center gap-1.5 text-retro-cobalt hover:underline" data-testid="card-detail-link">
          <Icon size={14} className="shrink-0" />
          <span className="truncate font-mono text-sm font-medium">&lt;{type}&gt;</span>
        </a>
        <span className="retro-chip shrink-0">{categoryLabel(def.category)}</span>
        <button type="button" data-add-to-canvas={type} className="retro-btn ml-auto shrink-0 px-2 py-1 text-xs" onClick={() => addToCanvas(projectId, type)}>
          <AddIcon size={12} />
          加入畫布
        </button>
      </header>
      <div
        className="flex flex-1 flex-wrap items-start gap-4 overflow-x-auto p-4"
        data-testid="card-preview"
        style={{ ...themeToCssVars(theme), background: 'var(--tui-color-background)' } as CSSProperties}
      >
        {(variants.length ? variants : ['']).map((v) => (
          <figure key={v} className="flex flex-col gap-1" data-variant={v || 'default'}>
            <Frame w={width} h={height}>
              <def.Render props={v ? { variant: v } : {}} overrides={{}} />
            </Frame>
            <figcaption className="font-mono text-[10px]" style={{ color: 'var(--tui-color-text-muted)' }}>{v || 'default'}</figcaption>
          </figure>
        ))}
      </div>
    </article>
  )
}

export function LibraryView({ projectId }: { projectId: string }) {
  const theme = useEditor((s) => (s.doc ? activeTheme(s.doc) : undefined))
  const [category, setCategory] = useState<CategoryFilter>('all')
  const [query, setQuery] = useState('')
  if (!theme) return null
  const types = filterLibrary(category, query)
  return (
    <main className="bg-retro-backdrop flex min-h-0 flex-1" data-testid="library-view">
      <ComponentStyles />
      <aside className="flex w-72 shrink-0 flex-col gap-4 overflow-y-auto border-r border-retro-cobalt p-4">
        <ThemeExtractor theme={theme} />
        <CategoryNav value={category} onChange={setCategory} />
      </aside>
      <section className="min-w-0 flex-1 overflow-y-auto p-6">
        <div className="mb-5 flex flex-wrap items-end gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-2xl font-bold text-retro-cobalt" data-testid="library-title">元件庫（已套用 {theme.name}）</h1>
            <p className="mt-1 text-sm text-retro-muted">每張卡片都用目前的 theme 渲染；點標題看詳細規格，或直接加入畫布。</p>
          </div>
          <label className="flex w-64 items-center gap-1.5 rounded-xs border border-retro-cobalt bg-white px-2 py-1.5 focus-within:ring-1 focus-within:ring-retro-cobalt">
            <SearchIcon size={14} className="shrink-0 text-retro-muted" />
            <input
              type="search"
              data-testid="library-search"
              aria-label="搜尋元件"
              placeholder="搜尋元件…"
              className="min-w-0 flex-1 bg-transparent text-sm text-retro-ink outline-none placeholder:text-retro-muted"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </div>
        {types.length ? (
          <div className="grid grid-cols-2 gap-5" data-testid="library-grid">
            {types.map((t) => <ComponentCard key={t} projectId={projectId} type={t} theme={theme} />)}
          </div>
        ) : (
          <div className="retro-panel p-8 text-center text-sm text-retro-muted" data-testid="library-empty">
            {query.trim() ? `沒有符合「${query.trim()}」的元件` : '這個分類還沒有元件'}
          </div>
        )}
      </section>
    </main>
  )
}
