import type { ComponentDef, PropDef } from '../components/types'

export function selectOptions(def: ComponentDef, key: string): readonly string[] {
  const d = def.props.find((p): p is Extract<PropDef, { kind: 'select' }> => p.key === key && p.kind === 'select')
  return d ? d.options : []
}

export function Frame({ w, h, children }: { w: number; h: number; children: React.ReactNode }) {
  return <div style={{ width: w, height: h, flex: 'none' }}>{children}</div>
}

const AXIS_KEYS = ['variant', 'size', 'shape'] as const

export function ComponentMatrix({ def }: { def: ComponentDef }) {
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
        <div style={{ display: 'flex', gap: 'var(--tui-space-3)' }} className="text-xs text-retro-muted">
          <span className="w-40" />
          {states.map((s) => <span key={s} style={{ width, flex: 'none' }}>{s}</span>)}
        </div>
      )}
      {rows.map((row) => {
        const rowLabel = Object.entries(row).map(([k, v]) => (typeof v === 'boolean' ? `${k}=${v}` : v)).join(' / ')
        return (
          <div key={rowLabel} style={{ display: 'flex', alignItems: 'center', gap: 'var(--tui-space-3)', flexWrap: 'wrap' }}>
            <span className="w-40 text-xs text-retro-muted">{rowLabel || 'default'}</span>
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
