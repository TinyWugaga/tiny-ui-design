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

function selectOptions(def: ComponentDef, key: string): readonly string[] {
  const d = def.props.find((p): p is Extract<PropDef, { kind: 'select' }> => p.key === key && p.kind === 'select')
  return d ? d.options : []
}

function Frame({ w, h, children }: { w: number; h: number; children: React.ReactNode }) {
  return <div style={{ width: w, height: h, flex: 'none' }}>{children}</div>
}

function ComponentMatrix({ def }: { def: ComponentDef }) {
  const variantKey = def.props.find((p) => p.key === 'variant') ? 'variant' : undefined
  const variants = variantKey ? selectOptions(def, variantKey) : ['']
  const sizes = selectOptions(def, 'size')
  const states = selectOptions(def, 'state')
  const { width, height } = def.defaultSize
  const sizeScale: Record<string, number> = { sm: 0.8, md: 1, lg: 1.2 }
  return (
    <div style={{ display: 'grid', gap: 'var(--tui-space-4)' }}>
      {(sizes.length ? sizes : ['']).map((size) => (
        <div key={size} style={{ display: 'grid', gap: 'var(--tui-space-2)' }}>
          {size && <h3 className="text-xs font-medium text-zinc-500">size: {size}</h3>}
          {variants.map((variant) => (
            <div key={variant} style={{ display: 'flex', alignItems: 'center', gap: 'var(--tui-space-3)', flexWrap: 'wrap' }}>
              <span className="w-24 text-xs text-zinc-500">{variant}</span>
              {(states.length ? states : ['']).map((state) => {
                const props = { ...(variant && { variant }), ...(size && { size }), ...(state && { state }) }
                const s = sizeScale[size] ?? 1
                return (
                  <Frame key={state} w={Math.round(width * s)} h={Math.round(height * s)}>
                    <def.Render props={props} overrides={{}} />
                  </Frame>
                )
              })}
            </div>
          ))}
        </div>
      ))}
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
          <def.Render props={{ text: 'A long button label' }} overrides={{}} />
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
