import { getComponent } from '../../components/registry'
import type { PropDef } from '../../components/types'
import type { Artboard, ComponentNode, GroupNode, Id, LayoutHint, Node, Project, StyleOverrides, StyleValue, Theme, TokenPath } from '../../model'
import { useEditor } from '../../store/editor'
import { deleteSelection, groupSelection } from '../commands'
import { BG_SWATCHES, RADIUS_MAX, SHADOW_PRESETS, beginRadiusDrag, endRadiusDrag, setOverride, setRadius } from '../quickStyle'
import { activeTheme, findArtboard, locateNode } from '../tree'
import { DeleteIcon } from '../../ui/icons'
import { ColorField, NumberField, Row, Section, SelectField, TextField, inputCls } from './fields'

function editNode(id: Id, label: string, field: string, fn: (n: Node) => void) {
  useEditor.getState().commit(label, (d) => {
    const loc = locateNode(d as Project, id)
    if (loc) fn(loc.node as Node)
  }, { mergeKey: `${id}:${field}` })
}

function editArtboard(id: Id, label: string, field: string, fn: (a: Artboard) => void) {
  useEditor.getState().commit(label, (d) => {
    const ab = findArtboard(d as Project, id)
    if (ab) fn(ab.artboard as Artboard)
  }, { mergeKey: `${id}:${field}` })
}

function resolver(theme: Theme | undefined) {
  return (t: TokenPath) => {
    const [g, k] = t.split('.') as [keyof Theme, string]
    const v = theme ? (theme[g] as Record<string, unknown>)?.[k] : undefined
    return typeof v === 'string' ? v : '#000000'
  }
}

function Geometry({ node, width = true }: { node: Node; width?: boolean }) {
  const set = (k: 'x' | 'y' | 'width' | 'height', label: string) => (v: number) => editNode(node.id, label, k, (n) => void (n[k] = Math.round(v)))
  return (
    <div className="grid grid-cols-2 gap-2">
      <Row compact label="X"><NumberField field="x" value={node.x} onChange={set('x', '修改位置')} /></Row>
      <Row compact label="Y"><NumberField field="y" value={node.y} onChange={set('y', '修改位置')} /></Row>
      {width && <Row compact label="W"><NumberField field="width" min={8} value={node.width} onChange={set('width', '修改尺寸')} /></Row>}
      {width && <Row compact label="H"><NumberField field="height" min={8} value={node.height} onChange={set('height', '修改尺寸')} /></Row>}
    </div>
  )
}

function PropField({ node, def }: { node: ComponentNode; def: PropDef }) {
  const raw = node.props[def.key]
  const set = (v: string | number | boolean) => editNode(node.id, `修改 ${def.label}`, `prop.${def.key}`, (n) => {
    if (n.kind === 'component') n.props[def.key] = v
  })
  switch (def.kind) {
    case 'text':
      return <Row label={def.label}><TextField field={`prop.${def.key}`} value={typeof raw === 'string' ? raw : def.default} onChange={set} multiline={def.default.length > 40} /></Row>
    case 'number':
      return <Row label={def.label}><NumberField field={`prop.${def.key}`} value={typeof raw === 'number' ? raw : def.default} min={def.min} max={def.max} onChange={set} /></Row>
    case 'boolean':
      return (
        <Row label={def.label}>
          <input type="checkbox" data-field={`prop.${def.key}`} checked={typeof raw === 'boolean' ? raw : def.default} onChange={(e) => set(e.target.checked)} />
        </Row>
      )
    case 'select':
      return <Row label={def.label}><SelectField field={`prop.${def.key}`} value={typeof raw === 'string' && def.options.includes(raw) ? raw : def.default} options={def.options} onChange={set} /></Row>
  }
}

const RADIUS_TOKENS = ['rounded.sm', 'rounded.md', 'rounded.lg', 'rounded.full'] as const
const SHADOW_TOKENS = ['shadow.sm', 'shadow.md', 'shadow.lg'] as const

/** Radius: theme token or a px number. */
function RadiusField({ value, onChange }: { value: StyleValue | undefined; onChange: (v: StyleValue) => void }) {
  const isToken = value !== undefined && 'token' in value
  const px = value && 'raw' in value ? Number.parseFloat(value.raw) : undefined
  return (
    <div className="flex gap-1" data-field="radius">
      <select
        className={inputCls}
        value={value === undefined ? '' : isToken ? (value as { token: string }).token : 'custom'}
        onChange={(e) => onChange(e.target.value === 'custom' ? { raw: `${px ?? 8}px` } : { token: e.target.value as TokenPath })}
      >
        {value === undefined && <option value="">（theme）</option>}
        {RADIUS_TOKENS.map((t) => <option key={t} value={t}>{t.split('.')[1]}</option>)}
        <option value="custom">自訂 px</option>
      </select>
      {value && !isToken && <div className="w-16 shrink-0"><NumberField value={Number.isFinite(px) ? px : 0} min={0} onChange={(n) => onChange({ raw: `${n}px` })} /></div>}
    </div>
  )
}

function ShadowField({ value, onChange }: { value: StyleValue | undefined; onChange: (v: StyleValue) => void }) {
  const isCustom = value !== undefined && 'raw' in value && value.raw !== 'none'
  const current = value === undefined ? '' : 'token' in value ? value.token : isCustom ? 'custom' : 'none'
  return (
    <select data-field="shadow" className={inputCls} value={current} onChange={(e) => e.target.value !== 'custom' && onChange(e.target.value === 'none' ? { raw: 'none' } : { token: e.target.value as TokenPath })}>
      {value === undefined && <option value="">（theme）</option>}
      {isCustom && <option value="custom">自訂</option>}
      <option value="none">無</option>
      {SHADOW_TOKENS.map((t) => <option key={t} value={t}>{t.split('.')[1]}</option>)}
    </select>
  )
}

function Overrides({ node, theme }: { node: ComponentNode; theme: Theme | undefined }) {
  const o = node.overrides
  const set = <K extends keyof StyleOverrides>(k: K) => (v: StyleOverrides[K]) => editNode(node.id, '修改樣式', `ov.${k}`, (n) => {
    if (n.kind === 'component') n.overrides[k] = v
  })
  const reset = (k: keyof StyleOverrides) => (o[k] === undefined ? undefined : () => useEditor.getState().commit('回到 theme', (d) => {
    const loc = locateNode(d as Project, node.id)
    if (loc?.node.kind === 'component') delete loc.node.overrides[k]
  }))
  const resolve = resolver(theme)
  return (
    <Section title="樣式">
      <QuickStyle node={node} theme={theme} />
      <Row label="背景" onReset={reset('background')}><ColorField field="background" value={o.background} onChange={set('background')} resolve={resolve} /></Row>
      <Row label="文字顏色" onReset={reset('textColor')}><ColorField field="textColor" value={o.textColor} onChange={set('textColor')} resolve={resolve} /></Row>
      <Row label="邊框顏色" onReset={reset('borderColor')}><ColorField field="borderColor" value={o.borderColor} onChange={set('borderColor')} resolve={resolve} /></Row>
      <Row label="邊框寬度" onReset={reset('borderWidth')}><NumberField field="borderWidth" value={o.borderWidth} min={0} placeholder="theme" onChange={set('borderWidth')} /></Row>
      <Row label="邊框樣式" onReset={reset('borderStyle')}><SelectField field="borderStyle" value={o.borderStyle} options={['solid', 'dashed', 'none'] as const} labels={{ solid: '實線', dashed: '虛線', none: '無' }} onChange={set('borderStyle')} /></Row>
      <Row label="圓角" onReset={reset('radius')}><RadiusField value={o.radius} onChange={set('radius')} /></Row>
      <Row label="陰影" onReset={reset('shadow')}><ShadowField value={o.shadow} onChange={set('shadow')} /></Row>
      <Row label="水平內距" onReset={reset('paddingX')}><NumberField field="paddingX" value={o.paddingX} min={0} placeholder="theme" onChange={set('paddingX')} /></Row>
      <Row label="垂直內距" onReset={reset('paddingY')}><NumberField field="paddingY" value={o.paddingY} min={0} placeholder="theme" onChange={set('paddingY')} /></Row>
      <Row label="字級" onReset={reset('fontSize')}><NumberField field="fontSize" value={o.fontSize} min={1} placeholder="theme" onChange={set('fontSize')} /></Row>
    </Section>
  )
}

function NameRow({ node }: { node: Node }) {
  return <Row label="名稱"><TextField field="name" value={node.name} onChange={(v) => editNode(node.id, '重新命名', 'name', (n) => void (n.name = v))} /></Row>
}

function ComponentProps({ node, theme }: { node: ComponentNode; theme: Theme | undefined }) {
  const def = getComponent(node.component)
  return (
    <>
      <Section title={def.label}>
        <NameRow node={node} />
        <Geometry node={node} />
      </Section>
      {def.props.length > 0 && (
        <Section title="內容">
          {def.props.map((p) => <PropField key={p.key} node={node} def={p} />)}
        </Section>
      )}
      <Overrides node={node} theme={theme} />
    </>
  )
}

function GroupProps({ node }: { node: GroupNode }) {
  const set = <K extends keyof LayoutHint>(k: K) => (v: LayoutHint[K]) => editNode(node.id, '修改佈局提示', `layout.${k}`, (n) => {
    if (n.kind === 'group') n.layout[k] = v
  })
  const l = node.layout
  return (
    <>
      <Section title="群組">
        <NameRow node={node} />
        <Geometry node={node} width={false} />
        <p className="text-xs text-retro-muted">{node.width} × {node.height}（由子元件決定）</p>
      </Section>
      <Section title="佈局提示">
        <Row label="方向"><SelectField field="layout.direction" value={l.direction} options={['free', 'row', 'column'] as const} labels={{ free: '自由', row: '橫向', column: '直向' }} onChange={set('direction')} /></Row>
        <Row label="間距"><NumberField field="layout.gap" value={l.gap} min={0} placeholder="—" onChange={set('gap')} /></Row>
        <Row label="對齊"><SelectField field="layout.align" value={l.align} options={['start', 'center', 'end', 'stretch'] as const} labels={{ start: '起點', center: '置中', end: '終點', stretch: '填滿' }} onChange={set('align')} /></Row>
        <Row label="窄螢幕"><SelectField field="layout.narrow" value={l.narrow} options={['stack', 'wrap', 'hide', 'same'] as const} labels={{ stack: '改直排', wrap: '換行', hide: '隱藏', same: '不變' }} onChange={set('narrow')} /></Row>
        <Row label="備註"><TextField field="layout.note" multiline value={l.note ?? ''} onChange={(v) => set('note')(v || undefined)} /></Row>
      </Section>
    </>
  )
}

function ArtboardProps({ artboard, theme }: { artboard: Artboard; theme: Theme | undefined }) {
  const num = (k: 'width' | 'height') => (v: number) => editArtboard(artboard.id, '修改畫板尺寸', k, (a) => void (a[k] = Math.round(v)))
  return (
    <Section title="畫板">
      <Row label="名稱"><TextField field="name" value={artboard.name} onChange={(v) => editArtboard(artboard.id, '重新命名', 'name', (a) => void (a.name = v))} /></Row>
      <Row label="斷點">
        <SelectField field="breakpoint" value={artboard.breakpoint} options={['desktop', 'tablet', 'mobile', 'custom'] as const} onChange={(v) => editArtboard(artboard.id, '修改斷點', 'breakpoint', (a) => void (a.breakpoint = v))} />
      </Row>
      <div className="grid grid-cols-2 gap-2">
        <Row compact label="W"><NumberField field="width" min={1} value={artboard.width} onChange={num('width')} /></Row>
        <Row compact label="H"><NumberField field="height" min={1} value={artboard.height} onChange={num('height')} /></Row>
      </div>
      <Row
        label="背景"
        onReset={artboard.background ? () => editArtboard(artboard.id, '回到 theme', 'background-reset', (a) => void delete a.background) : undefined}
      >
        <ColorField field="background" value={artboard.background} resolve={resolver(theme)} onChange={(v) => editArtboard(artboard.id, '修改背景', 'background', (a) => void (a.background = v))} />
      </Row>
    </Section>
  )
}

export function PropertiesPanel() {
  const doc = useEditor((s) => s.doc)
  const selection = useEditor((s) => s.ui.selection)
  if (!doc) return null
  const theme = activeTheme(doc)
  if (selection.length === 0) return <p className="p-3 text-xs text-retro-muted">選取元件、群組或畫板以編輯屬性。</p>
  if (selection.length > 1)
    return (
      <>
        <PanelHeader name={`${selection.length} 個項目`} />
        <Section title={`已選取 ${selection.length} 個項目`}>
          <button type="button" data-testid="group-selection" className="retro-btn self-start px-2 py-1 text-xs" onClick={groupSelection}>
            建立群組（⌘G）
          </button>
        </Section>
      </>
    )
  const id = selection[0]!
  const loc = locateNode(doc, id)
  const ab = loc ? null : findArtboard(doc, id)
  const body = loc
    ? loc.node.kind === 'component' ? <ComponentProps key={id} node={loc.node} theme={theme} /> : <GroupProps key={id} node={loc.node} />
    : ab ? <ArtboardProps key={id} artboard={ab.artboard} theme={theme} /> : null
  if (!body) return null
  return (
    <>
      <PanelHeader name={loc ? loc.node.name : ab!.artboard.name} />
      {body}
    </>
  )
}

function PanelHeader({ name }: { name: string }) {
  return (
    <header className="flex items-center gap-2 border-b border-retro-cobalt bg-retro-surface-low px-3 py-2" data-testid="props-header">
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-sm font-bold text-retro-cobalt">即時設計屬性</h2>
        <p className="truncate font-mono text-xs text-retro-muted" data-testid="props-node-name" title={name}>{name}</p>
      </div>
      <button type="button" data-testid="delete-selection" className="retro-btn-danger px-2 py-1" onClick={() => void deleteSelection()} title="刪除（Delete）" aria-label="刪除">
        <DeleteIcon size={16} />
      </button>
    </header>
  )
}

const sameValue = (a: StyleValue | undefined, b: StyleValue) => a !== undefined && JSON.stringify(a) === JSON.stringify(b)

function radiusPx(value: StyleValue | undefined, theme: Theme | undefined) {
  if (value && 'raw' in value) {
    const n = Number.parseFloat(value.raw)
    if (Number.isFinite(n)) return n
  }
  const key = value && 'token' in value ? (value.token.split('.')[1] as keyof Theme['rounded']) : 'md'
  return theme?.rounded[key] ?? 0
}

function QuickStyle({ node, theme }: { node: ComponentNode; theme: Theme | undefined }) {
  const o = node.overrides
  const radius = Math.min(RADIUS_MAX, Math.max(0, Math.round(radiusPx(o.radius, theme))))
  const startDrag = () => {
    beginRadiusDrag()
    window.addEventListener('pointerup', endRadiusDrag, { once: true })
    window.addEventListener('pointercancel', endRadiusDrag, { once: true })
  }
  return (
    <div className="flex flex-col gap-2.5 rounded-xs border border-retro-cobalt bg-retro-surface p-2" data-testid="quick-style">
      <div className="flex flex-col gap-1">
        <span className="retro-label">背景色票</span>
        <div className="flex gap-1.5">
          {BG_SWATCHES.map((k) => {
            const value: StyleValue = { token: `colors.${k}` }
            const active = sameValue(o.background, value)
            return (
              <button
                key={k}
                type="button"
                data-swatch={k}
                title={k}
                aria-label={`背景：${k}`}
                aria-pressed={active}
                className={`h-6 w-6 rounded-xs border border-retro-cobalt ${active ? 'shadow-retro-sm ring-2 ring-retro-cobalt ring-offset-1' : ''}`}
                style={{ background: theme?.colors[k] }}
                onClick={() => setOverride(node.id, 'background', value)}
              />
            )
          })}
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <span className="retro-label">陰影預設</span>
        <div className="grid grid-cols-4 gap-1">
          {SHADOW_PRESETS.map((p) => {
            const active = sameValue(o.shadow, p.value)
            return (
              <button
                key={p.id}
                type="button"
                data-shadow-preset={p.id}
                aria-pressed={active}
                className={`rounded-xs border border-retro-cobalt px-1 py-1 font-mono text-[11px] leading-tight ${active ? 'bg-retro-cobalt text-white' : 'bg-white text-retro-cobalt hover:bg-retro-lavender'}`}
                onClick={() => setOverride(node.id, 'shadow', p.value)}
              >
                {p.label}
              </button>
            )
          })}
        </div>
      </div>
      <label className="flex flex-col gap-1">
        <span className="flex justify-between">
          <span className="retro-label">圓角</span>
          <span className="font-mono text-xs text-retro-cobalt" data-testid="radius-value">{radius}px</span>
        </span>
        <input
          type="range"
          min={0}
          max={RADIUS_MAX}
          step={1}
          data-testid="radius-slider"
          className="w-full accent-retro-cobalt"
          value={radius}
          onPointerDown={startDrag}
          onChange={(e) => setRadius(node.id, e.target.valueAsNumber)}
          onBlur={endRadiusDrag}
        />
      </label>
    </div>
  )
}
