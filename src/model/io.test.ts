import { describe, expect, it } from 'vitest'
import { createProject } from '../store/factory'
import { NEUTRAL_THEME } from '../theme/neutral'
import { groupSiblings, type ComponentNode, type Project } from '.'
import { parseProjectJson, parseThemeJson, projectFilename, safeFilename, serialize } from './io'

const btn = (id: string, x: number): ComponentNode => ({ id, name: id, kind: 'component', component: 'Button', x, y: 0, width: 100, height: 40, props: { text: id }, overrides: { radius: { raw: '2px' } } })

function sample(): Project {
  const p = createProject('Demo')
  const nodes = p.pages[0]!.artboards[0]!.nodes
  nodes.push(btn('a', 0), btn('b', 200), btn('c', 400))
  groupSiblings(nodes, [0, 1], 'G')
  return p
}

/** Replaces every id-like field with a placeholder so structure and content can be compared. */
function stripIds(p: Project) {
  return JSON.parse(JSON.stringify(p, (k, v) => (k === 'id' || k === 'activeThemeId' || k === 'updatedAt' ? '#' : v))) as unknown
}

describe('project JSON', () => {
  it('round-trips to identical content with fresh ids', () => {
    const p = sample()
    const r = parseProjectJson(serialize(p))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(stripIds(r.value)).toEqual(stripIds(p))
    expect(r.value.id).not.toBe(p.id)
    expect(r.value.themes.map((t) => t.id)).toContain(r.value.activeThemeId)
    const ids = JSON.stringify(r.value).match(/"id":"[^"]+"/g)!
    const old = new Set(JSON.stringify(p).match(/"id":"[^"]+"/g))
    expect(ids.some((i) => old.has(i))).toBe(false)
  })

  it('reports the first invalid field path', () => {
    const p = sample() as unknown as { pages: { artboards: { width: unknown }[] }[] }
    p.pages[0]!.artboards[0]!.width = 'wide'
    const r = parseProjectJson(JSON.stringify(p))
    expect(r).toMatchObject({ ok: false })
    if (!r.ok) expect(r.error).toContain('pages.0.artboards.0.width')
  })

  it('rejects a newer schemaVersion and non-JSON text', () => {
    const r = parseProjectJson(JSON.stringify({ ...sample(), schemaVersion: 2 }))
    expect(!r.ok && r.error).toContain('schemaVersion 2')
    expect(parseProjectJson('{oops').ok).toBe(false)
  })

  it('accepts a legacy project whose Card has no window props', () => {
    const p = sample()
    p.pages[0]!.artboards[0]!.nodes.push({ id: 'k', name: 'Old card', kind: 'component', component: 'Card', x: 0, y: 100, width: 320, height: 180, props: { title: 'Hi', variant: 'outlined' }, overrides: {} })
    expect(parseProjectJson(serialize(p)).ok).toBe(true)
  })

  it('keeps Card window props through save and reload', () => {
    const p = sample()
    const props = { title: 'Dialog', variant: 'window', showControls: false, actions: '略過, 套用' }
    p.pages[0]!.artboards[0]!.nodes.push({ id: 'w', name: 'Win', kind: 'component', component: 'Card', x: 0, y: 100, width: 320, height: 200, props, overrides: { shadow: { token: 'shadow.lg' } } })
    const r = parseProjectJson(serialize(p))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    const node = r.value.pages[0]!.artboards[0]!.nodes.find((n) => n.name === 'Win')
    expect(node).toMatchObject({ props, overrides: { shadow: { token: 'shadow.lg' } } })
  })

  it('accepts a legacy project that only uses the original 12 component types', () => {
    const legacy = ['Button', 'Input', 'Textarea', 'Select', 'Checkbox', 'Radio', 'Switch', 'Card', 'Badge', 'Avatar', 'Tabs', 'Alert'] as const
    const p = createProject('Legacy')
    p.pages[0]!.artboards[0]!.nodes.push(...legacy.map((component, i): ComponentNode => ({ id: `l${i}`, name: component, kind: 'component', component, x: 0, y: i * 50, width: 120, height: 40, props: {}, overrides: {} })))
    expect(parseProjectJson(serialize(p)).ok).toBe(true)
  })

  it('keeps Progress props through save and reload', () => {
    const p = sample()
    const props = { label: '上傳中', value: 150, showValue: false, variant: 'danger' }
    p.pages[0]!.artboards[0]!.nodes.push({ id: 'pg', name: 'Bar', kind: 'component', component: 'Progress', x: 0, y: 100, width: 240, height: 40, props, overrides: { background: { token: 'colors.surface' } } })
    const r = parseProjectJson(serialize(p))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    const node = r.value.pages[0]!.artboards[0]!.nodes.find((n) => n.name === 'Bar')
    expect(node).toMatchObject({ component: 'Progress', props, overrides: { background: { token: 'colors.surface' } } })
  })

  it('keeps Navbar, Progress and Card window props through save and reload', () => {
    const p = sample()
    const nodes: ComponentNode[] = [
      { id: 'nv', name: 'Nav', kind: 'component', component: 'Navbar', x: 0, y: 200, width: 640, height: 56, props: { brand: 'Acme', links: 'A, B, C', activeIndex: 2, cta: '', variant: 'filled' }, overrides: { paddingX: 24 } },
      { id: 'pg2', name: 'Load', kind: 'component', component: 'Progress', x: 0, y: 300, width: 240, height: 40, props: { label: 'L', value: 30, showValue: true, variant: 'success' }, overrides: {} },
      { id: 'cw', name: 'Win', kind: 'component', component: 'Card', x: 0, y: 400, width: 320, height: 200, props: { title: 'W', variant: 'window', showControls: false, actions: '略過, 套用' }, overrides: {} },
    ]
    p.pages[0]!.artboards[0]!.nodes.push(...nodes)
    const r = parseProjectJson(serialize(p))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    const saved = r.value.pages[0]!.artboards[0]!.nodes
    for (const n of nodes) expect(saved.find((s) => s.name === n.name)).toMatchObject({ component: n.component, props: n.props, overrides: n.overrides })
  })

  it('makes safe filenames', () => {
    expect(safeFilename('a/b:c*?')).toBe('a_b_c__')
    expect(projectFilename(sample())).toBe('Demo.tui.json')
  })
})

describe('theme JSON', () => {
  it('imports a theme with a new id and source=import', () => {
    const r = parseThemeJson(serialize(NEUTRAL_THEME))
    expect(r.ok && r.value.id !== NEUTRAL_THEME.id && r.value.source).toBe('import')
  })

  it('rejects an invalid theme with a field path', () => {
    const r = parseThemeJson(JSON.stringify({ ...NEUTRAL_THEME, rounded: { ...NEUTRAL_THEME.rounded, md: -1 } }))
    expect(!r.ok && r.error).toContain('rounded.md')
  })
})
