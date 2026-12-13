import { useState, type CSSProperties } from 'react'
import { ComponentStyles } from '../components/ComponentStyles'
import { COMPONENTS } from '../components/registry'
import type { ComponentDef, PropDef } from '../components/types'
import { COMPONENT_TYPES, type StyleOverrides } from '../model'
import { themeToCssVars } from '../theme/cssVars'
import { DEV_THEMES } from '../theme/presets'

const OVERRIDE_SAMPLES: Record<keyof StyleOverrides, StyleOverrides> = {
  background: { background: { raw: '#0EA5E9' } },
  textColor: { textColor: { raw: '#FDE047' } },
  borderColor: { borderColor: { token: 'colors.success' }, borderWidth: 3 },
  borderWidth: { borderWidth: 4 },
  borderStyle: { borderStyle: 'dashed', borderWidth: 2, borderColor: { token: 'colors.text' } },
  radius: { radius: { token: 'rounded.full' } },
  shadow: { shadow: { token: 'shadow.lg' } },
  paddingX: { paddingX: 2 },
  paddingY: { paddingY: 12 },
  fontSize: { fontSize: 20 },
}

const LONG_TEXT = { text: 'A long label text', label: 'A long label text', title: 'A rather long title text', initials: 'ABC', items: 'Overview, Activity, Settings, Billing' }

function selectOptions(def: ComponentDef, key: string): readonly string[] {
  const d = def.props.find((p): p is Extract<PropDef, { kind: 'select' }> => p.key === key && p.kind === 'select')
  return d ? d.options : []
}

function Frame({ w, h, children }: { w: number; h: number; children: React.ReactNode }) {
  return <div style={{ width: w, height: h, flex: 'none' }}>{children}</div>
}

const AXIS_KEYS = ['variant', 'size', 'shape'] as const

function ComponentMatrix({ def }: { def: ComponentDef }) {
  const axes: [string, readonly (string | boolean)[]][] = [
    ...AXIS_KEYS.filter((k) => selectOptions(def, k).length).map((k) => [k, selectOptions(def, k)] as [string, readonly string[]]),
    ...def.props.filter((p) => p.kind === 'boolean').map((p) => [p.key, [true, false]] as [string, readonly boolean[]]),
  ]
  const rows = axes.reduce<Record<string, string | boolean>[]>(
    (acc, [k, opts]) => acc.flatMap((c) => opts.map((o) => ({ ...c, [k]: o }))),
    [{}],
  )
  const states = selectOptions(def, 'state')
  const { width, height } = def.defaultSize
  return (
    <div style={{ display: 'grid', gap: 'var(--tui-space-3)' }}>
      {states.length > 0 && (
        <div style={{ display: 'flex', gap: 'var(--tui-space-3)' }} className="text-xs text-zinc-500">
          <span className="w-40" />
          {states.map((s) => <span key={s} style={{ width, flex: 'none' }}>{s}</span>)}
        </div>
      )}
      {rows.map((row) => {
        const rowLabel = Object.entries(row).map(([k, v]) => (typeof v === 'boolean' ? `${k}=${v}` : v)).join(' / ')
        return (
          <div key={rowLabel} style={{ display: 'flex', alignItems: 'center', gap: 'var(--tui-space-3)', flexWrap: 'wrap' }}>
            <span className="w-40 text-xs text-zinc-500">{rowLabel || 'default'}</span>
            {(states.length ? states : ['']).map((state) => (
              <Frame key={state} w={width} h={height}>
                <def.Render props={{ ...row, ...(state && { state }) }} overrides={{}} />
              </Frame>
            ))}
          </div>
        )
      })}
    </div>
  )
}

function OverridePlayground({ def }: { def: ComponentDef }) {
  const [on, setOn] = useState<Set<keyof StyleOverrides>>(new Set())
  const overrides = [...on].reduce<StyleOverrides>((acc, k) => ({ ...acc, ...OVERRIDE_SAMPLES[k] }), {})
  const { width, height } = def.defaultSize
  return (
    <div className="mt-4 rounded border border-dashed border-zinc-300 p-3" data-testid={`override-${def.type}`}>
      <div className="mb-2 flex flex-wrap gap-2 text-xs">
        {(Object.keys(OVERRIDE_SAMPLES) as (keyof StyleOverrides)[]).map((k) => (
          <label key={k} className="flex items-center gap-1">
            <input
              type="checkbox"
              data-override={k}
              checked={on.has(k)}
              onChange={(e) => {
                const next = new Set(on)
                if (e.target.checked) next.add(k)
                else next.delete(k)
                setOn(next)
              }}
            />
            {k}
          </label>
        ))}
        <button type="button" className="rounded bg-zinc-200 px-2" onClick={() => setOn(new Set())}>
          清除 override
        </button>
      </div>
      <div style={{ display: 'flex', gap: 'var(--tui-space-6)', alignItems: 'center' }}>
        <Frame w={width * 1.5} h={height * 1.5}>
          <def.Render props={{}} overrides={overrides} />
        </Frame>
        <span className="text-xs text-zinc-500">半尺寸：</span>
        <Frame w={width / 2} h={height / 2}>
          <def.Render props={LONG_TEXT} overrides={{}} />
        </Frame>
      </div>
    </div>
  )
}

export function LibraryPage() {
  const [themeId, setThemeId] = useState(DEV_THEMES[0]!.id)
  const theme = DEV_THEMES.find((t) => t.id === themeId) ?? DEV_THEMES[0]!
  const defs = COMPONENT_TYPES.map((t) => COMPONENTS[t]).filter((d): d is ComponentDef => !!d)
  return (
    <div className="min-h-screen bg-zinc-100 text-zinc-900">
      <ComponentStyles />
      <header className="sticky top-0 z-10 flex items-center gap-4 border-b border-zinc-200 bg-white px-6 py-3">
        <a href="#/" className="text-sm text-zinc-500">← 首頁</a>
        <h1 className="text-base font-semibold">元件庫</h1>
        <label className="ml-auto flex items-center gap-2 text-sm">
          Theme
          <select data-testid="theme-select" className="rounded border border-zinc-300 px-2 py-1" value={themeId} onChange={(e) => setThemeId(e.target.value)}>
            {DEV_THEMES.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </label>
      </header>
      <main
        data-testid="library-root"
        className="m-6 grid gap-8"
        style={{ ...themeToCssVars(theme), background: 'var(--tui-color-background)', padding: 'var(--tui-space-6)', borderRadius: 12 } as CSSProperties}
      >
        {defs.map((def) => (
          <section key={def.type} data-component={def.type}>
            <h2 className="mb-3 text-sm font-semibold" style={{ color: 'var(--tui-color-text)' }}>{def.label}（{def.type}）</h2>
            <ComponentMatrix def={def} />
            <OverridePlayground def={def} />
          </section>
        ))}
      </main>
    </div>
  )
}
