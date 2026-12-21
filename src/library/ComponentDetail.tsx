import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { ComponentStyles } from '../components/ComponentStyles'
import { categoryLabel } from '../components/categories'
import { COMPONENTS } from '../components/registry'
import type { ColorKey, ComponentType, Theme } from '../model'
import { QuickStyleControls } from '../editor/panels/QuickStyleControls'
import { SHADOW_PRESETS } from '../editor/quickStyle'
import { activeTheme } from '../editor/tree'
import { useEditor } from '../store/editor'
import { themeToCssVars } from '../theme/cssVars'
import { AddIcon, ArrowBackIcon, COMPONENT_ICONS, CopyIcon } from '../ui/icons'
import { addToCanvas } from './catalog'
import { ComponentMatrix, Frame, selectOptions } from './ComponentMatrix'
import { DESCRIPTIONS, componentHtml, detailTarget, libraryHash, previewProps, tokenRows, tuneToOverrides, type Tune } from './detail'

const SCALE = 1.5

type CopyState = 'idle' | 'copied' | 'failed'

function useCopy(text: string) {
  const [state, setState] = useState<CopyState>('idle')
  useEffect(() => setState('idle'), [text])
  const copy = () =>
    navigator.clipboard.writeText(text).then(
      () => setState('copied'),
      () => setState('failed'),
    )
  return [state, copy] as const
}

const copyLabel = (s: CopyState, idle: string) => (s === 'copied' ? '已複製' : s === 'failed' ? '複製失敗' : idle)

function Detail({ projectId, type, theme }: { projectId: string; type: ComponentType; theme: Theme }) {
  const def = COMPONENTS[type]
  const Icon = COMPONENT_ICONS[type]
  const variants = selectOptions(def, 'variant')
  const states = selectOptions(def, 'state')
  const [variant, setVariant] = useState<string | undefined>(variants[0])
  const [state, setState] = useState<string | undefined>(states[0])
  const [tune, setTune] = useState<Tune>({})
  const [matrixOpen, setMatrixOpen] = useState(false)

  const overrides = useMemo(() => tuneToOverrides(tune), [tune])
  const props = previewProps(variant, state)
  const html = componentHtml(def, props, overrides)
  const [copyState, copy] = useCopy(html)
  const rows = tokenRows(theme, overrides)
  const themeVars = themeToCssVars(theme) as CSSProperties
  const { width, height } = def.defaultSize

  const previewRef = useRef<HTMLDivElement>(null)
  const [borderWidth, setBorderWidth] = useState('')
  useLayoutEffect(() => {
    const el = previewRef.current?.querySelector('.tui-c')
    setBorderWidth(el ? getComputedStyle(el).borderTopWidth : '')
  }, [html, theme])

  const facts: [string, string][] = [
    ['變體數', String(variants.length || 1)],
    ['預設尺寸', `${width}×${height}`],
    ['圓角 md', `${theme.rounded.md}px`],
    ['邊框寬', borderWidth || '—'],
  ]

  const add = () => addToCanvas(projectId, type, undefined, { props, overrides })

  return (
    <main className="retro-grid-bg min-h-0 flex-1 overflow-y-auto p-6" data-testid="detail-view" data-component={type}>
      <ComponentStyles />
      <div className="mx-auto flex max-w-6xl flex-col gap-5">
        <section className="retro-panel flex flex-wrap items-start gap-4 p-4 shadow-retro">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex items-center gap-2">
              <a href={libraryHash(projectId)} className="retro-btn-ghost -ml-2" data-testid="detail-back">
                <ArrowBackIcon size={14} />
                返回元件庫
              </a>
              <span className="retro-chip">{categoryLabel(def.category)}</span>
            </div>
            <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-retro-cobalt" data-testid="detail-title">
              <Icon size={22} />
              {def.label} <span className="font-mono text-lg font-medium">&lt;{type}&gt;</span>
            </h1>
            <p className="text-sm text-retro-muted">{DESCRIPTIONS[type]}</p>
            <dl className="mt-1 flex flex-wrap gap-2" data-testid="detail-facts">
              {facts.map(([k, v]) => (
                <div key={k} className="flex items-baseline gap-1.5 rounded-xs border border-retro-outline bg-retro-surface-low px-2 py-1 text-xs">
                  <dt className="text-retro-muted">{k}</dt>
                  <dd className="font-mono font-medium text-retro-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="flex shrink-0 gap-2">
            <button type="button" className="retro-btn" data-testid="copy-html" onClick={copy}>
              <CopyIcon size={14} />
              {copyLabel(copyState, '複製 HTML 程式碼')}
            </button>
            <button type="button" className="retro-btn-primary" data-testid="detail-add-to-canvas" onClick={add}>
              <AddIcon size={14} />
              加入畫布
            </button>
          </div>
        </section>

        <div className="grid grid-cols-3 gap-5">
          <section className="retro-panel col-span-2 flex min-w-0 flex-col overflow-hidden shadow-retro-sm">
            <header className="flex items-center gap-1 border-b border-retro-cobalt px-2 py-1.5">
              <nav className="flex flex-wrap gap-1" role="tablist" aria-label="變體" data-testid="variant-tabs">
                {(variants.length ? variants : ['default']).map((v) => {
                  const active = variants.length ? v === variant : true
                  return (
                    <button
                      key={v}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      data-variant-tab={v}
                      disabled={!variants.length}
                      className={`rounded-xs px-2 py-0.5 font-mono text-xs font-medium ${active ? 'border border-retro-cobalt bg-retro-lavender text-retro-cobalt' : 'border border-transparent text-retro-muted hover:bg-retro-lavender'}`}
                      onClick={() => setVariant(v)}
                    >
                      {v}
                    </button>
                  )
                })}
              </nav>
              <span className="ml-auto font-mono text-xs text-retro-muted" data-testid="preview-state">狀態：{state ?? 'default'}</span>
            </header>
            <div className="flex min-h-72 flex-1 items-center justify-center overflow-auto bg-retro-pink-soft p-8" data-testid="preview-stage" style={themeVars}>
              <div style={{ width: width * SCALE, height: height * SCALE, flex: 'none' }}>
                <div ref={previewRef} data-testid="detail-preview" style={{ transform: `scale(${SCALE})`, transformOrigin: 'top left', width, height }}>
                  <Frame w={width} h={height}>
                    <def.Render props={props} overrides={overrides} />
                  </Frame>
                </div>
              </div>
            </div>
          </section>

          <aside className="retro-panel flex flex-col gap-3 p-3 shadow-retro-sm" data-testid="detail-tune">
            <h2 className="font-display text-sm font-bold text-retro-cobalt">即時樣式微調</h2>
            <QuickStyleControls
              overrides={overrides}
              theme={theme}
              onBackground={(v) => 'token' in v && setTune((t) => ({ ...t, background: v.token.slice('colors.'.length) as ColorKey }))}
              onShadow={(v) => setTune((t) => ({ ...t, shadow: SHADOW_PRESETS.find((p) => p.value === v)?.id }))}
              onRadius={(px) => setTune((t) => ({ ...t, radius: px }))}
            />
            {states.length > 0 && (
              <div className="flex flex-col gap-1">
                <span className="retro-label">狀態</span>
                <div className="flex flex-wrap gap-1" data-testid="state-switch">
                  {states.map((s) => (
                    <button
                      key={s}
                      type="button"
                      data-state-option={s}
                      aria-pressed={s === state}
                      className={`rounded-xs border border-retro-cobalt px-2 py-0.5 font-mono text-[11px] ${s === state ? 'bg-retro-cobalt text-white' : 'bg-white text-retro-cobalt hover:bg-retro-lavender'}`}
                      onClick={() => setState(s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <button type="button" className="retro-btn-ghost self-start" data-testid="reset-tune" disabled={!Object.keys(overrides).length} onClick={() => setTune({})}>
              重設微調
            </button>
            <p className="text-xs text-retro-muted">微調只影響這個畫面；按「加入畫布」時會一併帶入。</p>
          </aside>
        </div>

        <div className="grid grid-cols-2 gap-5">
          <section className="retro-panel min-w-0 overflow-hidden shadow-retro-sm">
            <h2 className="border-b border-retro-cobalt px-3 py-1.5 font-mono text-xs font-medium text-retro-cobalt">tokens</h2>
            <table className="w-full text-xs" data-testid="token-table">
              <thead className="text-left text-retro-muted">
                <tr>
                  <th className="px-3 py-1.5 font-semibold">項目</th>
                  <th className="px-3 py-1.5 font-semibold">Token</th>
                  <th className="px-3 py-1.5 font-semibold">值</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.label} className="border-t border-retro-outline" data-token-row={r.path} data-overridden={r.overridden || undefined}>
                    <td className="px-3 py-1.5 whitespace-nowrap text-retro-ink">{r.label}</td>
                    <td className="px-3 py-1.5 font-mono text-retro-muted">{r.path}</td>
                    <td className="px-3 py-1.5 font-mono text-retro-ink">
                      <span className="break-all">{r.value}</span>
                      {r.overridden && <span className="retro-chip ml-1.5 bg-retro-pink">已覆寫</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="retro-panel flex min-w-0 flex-col overflow-hidden shadow-retro-sm">
            <header className="flex items-center border-b border-retro-cobalt px-3 py-1">
              <h2 className="font-mono text-xs font-medium text-retro-cobalt">html</h2>
              <button type="button" className="retro-btn-ghost ml-auto px-1.5 py-0.5 text-xs" data-testid="copy-html-inline" onClick={copy}>
                <CopyIcon size={12} />
                {copyLabel(copyState, '複製')}
              </button>
            </header>
            <pre className="max-h-64 flex-1 overflow-auto bg-retro-surface-low p-3 font-mono text-xs break-all whitespace-pre-wrap text-retro-ink select-text" data-testid="html-snippet" tabIndex={0}>
              {html}
            </pre>
          </section>
        </div>

        <details className="retro-panel shadow-retro-sm" data-testid="all-combinations" open={matrixOpen} onToggle={(e) => setMatrixOpen(e.currentTarget.open)}>
          <summary className="cursor-pointer px-3 py-2 font-display text-sm font-bold text-retro-cobalt">所有組合</summary>
          {matrixOpen && (
            <div className="overflow-x-auto border-t border-retro-cobalt p-4" style={{ ...themeVars, background: 'var(--tui-color-background)' }}>
              <ComponentMatrix def={def} />
            </div>
          )}
        </details>
      </div>
    </main>
  )
}

export function ComponentDetail({ projectId, type }: { projectId: string; type: string }) {
  const theme = useEditor((s) => (s.doc ? activeTheme(s.doc) : undefined))
  const target = detailTarget(projectId, type)
  const redirect = 'redirect' in target ? target.redirect : undefined
  useEffect(() => {
    if (redirect) window.location.replace(redirect)
  }, [redirect])
  if ('redirect' in target || !theme) return null
  return <Detail key={target.type} projectId={projectId} type={target.type} theme={theme} />
}
