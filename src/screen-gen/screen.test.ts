import { afterEach, describe, expect, it, vi } from 'vitest'
import { COMPONENTS } from '../components/registry'
import { insertArtboard } from '../editor/actions'
import { ArtboardSchema, COMPONENT_TYPES, newId, type ComponentNode, type GroupNode } from '../model'
import { platform } from '../platform'
import { AiError } from '../platform/ports'
import { useEditor } from '../store/editor'
import { createProject } from '../store/factory'
import { NEUTRAL_THEME } from '../theme/neutral'
import { analyzeScreenImage, visionSize } from './analyze'
import { buildScreen, cleanProps, countLines, parseScreen, snapValues, stackOrder } from './layout'
import { flatColors, matchTheme } from './style'
import { buildScreenPrompt, screenJsonSchema } from './prompt'

const el = (component: string, box: number[], props: Record<string, unknown> = {}, extra: Record<string, unknown> = {}) => ({
  component, name: component, box, group: null, props, background: null, textColor: null, fontSize: null, ...extra,
})
const raw = (elements: unknown[], extra: Record<string, unknown> = {}) => ({ name: '首頁', breakpoint: 'desktop', background: 'background', groups: [], elements, ...extra })
const build = (elements: unknown[], extra: Record<string, unknown> = {}, image = { width: 1440, height: 900 }) =>
  buildScreen(parseScreen(raw(elements, extra))!, { image, theme: NEUTRAL_THEME })
const first = (r: ReturnType<typeof build>) => r.artboard.nodes[0] as ComponentNode

describe('visionSize', () => {
  it.each([[1440, 900], [2880, 1800], [390, 844], [1170, 2532], [1200, 9000], [8000, 200]])('fits %d×%d in the limits and keeps the ratio', (w, h) => {
    const s = visionSize(w, h)
    expect(Math.max(s.width, s.height)).toBeLessThanOrEqual(1568)
    expect(Math.ceil(s.width / 28) * Math.ceil(s.height / 28)).toBeLessThanOrEqual(1568)
    expect(Math.abs(s.height - (h * s.width) / w)).toBeLessThanOrEqual(1)
    expect(s.width).toBeLessThanOrEqual(w)
  })

  it('leaves small images alone and matches the documented 1920×1080 result', () => {
    expect(visionSize(390, 844)).toEqual({ width: 390, height: 844 })
    expect(visionSize(1920, 1080)).toEqual({ width: 1456, height: 819 })
  })
})

describe('prompt and schema', () => {
  it('describes every component with exactly its registry props', () => {
    const schema = screenJsonSchema() as { properties: { elements: { items: { anyOf: { properties: { component: { const: string }; props: { properties: object } } }[] } } } }
    const items = schema.properties.elements.items.anyOf
    expect(items.map((i) => i.properties.component.const)).toEqual([...COMPONENT_TYPES])
    for (const i of items) expect(Object.keys(i.properties.props.properties)).toEqual(COMPONENTS[i.properties.component.const as 'Text'].props.map((p) => p.key))
  })

  it('states the pixel size and stays under the bridge prompt limit', () => {
    const p = buildScreenPrompt(1456, 819, [])
    expect(p).toContain('1456×819')
    expect(p.length).toBeLessThan(20_000)
  })
})

describe('parseScreen', () => {
  it('drops only the broken elements', () => {
    const d = parseScreen(raw([el('Button', [0, 0, 100, 40]), el('Carousel', [0, 0, 1, 1]), el('Card', [0, 0]), 'x']))
    expect(d?.elements).toHaveLength(1)
    expect(d?.dropped).toBe(3)
  })

  it('returns null when nothing is usable', () => {
    for (const v of [null, 'text', {}, raw([]), raw([el('Nope', [0, 0, 1, 1])])]) expect(parseScreen(v)).toBeNull()
  })
})

describe('cleanProps', () => {
  it('blanks missing texts, clamps numbers and drops unknown keys and options', () => {
    expect(cleanProps(COMPONENTS.Progress, { value: 150, variant: 'nope', extra: 1 })).toEqual({ label: '', value: 100 })
  })
})

describe('buildScreen', () => {
  it('scales the image to the breakpoint width and yields a valid artboard', () => {
    const r = build([el('Card', [72, 100, 360, 300])], { breakpoint: 'mobile' }, { width: 720, height: 1560 })
    expect(r.artboard).toMatchObject({ width: 390, height: 845, breakpoint: 'mobile', name: '首頁' })
    expect(first(r)).toMatchObject({ x: 39, y: 54, width: 156, height: 109 })
    expect(ArtboardSchema.safeParse(r.artboard).success).toBe(true)
  })

  it('aligns edges that are a few pixels apart and clamps to the artboard', () => {
    const r = build([el('Card', [100, 0, 300, 50]), el('Card', [102, 60, 301, 110]), el('Card', [1400, 60, 1500, 110])])
    const [a, b, c] = r.artboard.nodes
    expect([a!.x, a!.width]).toEqual([b!.x, b!.width])
    expect(c!.x + c!.width).toBe(1440)
  })

  it('keeps thin elements whose two edges snap to different neighbours', () => {
    const r = build([
      el('Card', [100, 0, 400, 100]), el('Progress', [100, 100, 400, 104]), el('Card', [100, 104, 400, 300]),
      el('Card', [600, 0, 900, 100]), el('Card', [600, 100, 900, 101]), el('Card', [600, 104, 900, 300]),
    ])
    expect(r.count).toBe(6)
    expect(r.dropped).toBe(0)
    expect(r.artboard.nodes.map((n) => n.height).sort((a, b) => a - b).slice(0, 2)).toEqual([1, 4])
  })

  it('overrides the text size only when it is clearly off the theme scale', () => {
    const text = (fontSize: number) => first(build([el('Text', [0, 0, 400, 30], { text: 'Hi', variant: 'body' }, { fontSize })])).overrides.fontSize
    expect(text(17)).toBeUndefined()
    expect(text(28)).toBe(28)
  })

  it('widens single-line text so it does not wrap, growing away from the aligned edge', () => {
    const props = { text: 'Forgot your password?', variant: 'body' }
    const left = first(build([el('Text', [500, 100, 600, 120], { ...props, align: 'left' })]))
    const right = first(build([el('Text', [500, 100, 600, 120], { ...props, align: 'right' })]))
    expect(left.x).toBe(500)
    expect(left.width).toBeGreaterThan(150)
    expect(right.x + right.width).toBe(600)
  })

  it('widens a short number that has no space to break at', () => {
    expect(first(build([el('Text', [0, 0, 20, 24], { text: '1,284', variant: 'body' })])).width).toBeGreaterThan(40)
  })

  it('trims padding when a label or field would not fit its box', () => {
    expect(first(build([el('Button', [0, 0, 32, 32], { text: '✕' })])).overrides.paddingX).toBeLessThan(16)
    expect(first(build([el('Button', [0, 0, 200, 40], { text: 'OK' })])).overrides.paddingX).toBeUndefined()
    expect(first(build([el('Input', [0, 0, 200, 50], { label: 'Email' })])).overrides.paddingY).toBeLessThan(8)
  })

  it('makes a labelled field tall enough for its control and keeps the bottom edge in place', () => {
    const r = build([el('Input', [100, 100, 300, 150], { label: '每隔', value: '30' }), el('Input', [100, 300, 300, 330], { value: '30' })])
    const [labelled, plain] = r.artboard.nodes as ComponentNode[]
    expect(labelled!.y + labelled!.height).toBe(150)
    expect(labelled!.height).toBe(17 + 4 + 30) // label line, gap, 2.25em at 13px
    expect(plain).toMatchObject({ y: 300, height: 30 })
  })

  it('maps colours to theme tokens', () => {
    const r = build([el('Card', [0, 0, 100, 100], {}, { background: 'primary', textColor: 'primaryForeground' })], { background: 'surface' })
    expect(first(r).overrides).toMatchObject({ background: { token: 'colors.primary' }, textColor: { token: 'colors.primaryForeground' } })
    expect(r.artboard.background).toEqual({ token: 'colors.surface' })
  })

  it('does not pull a loose text into a group', () => {
    const r = build([
      el('Text', [0, 0, 300, 300], { text: 'Big' }, { fontSize: 200 }),
      el('Badge', [20, 100, 80, 120], { text: 'A' }, { group: 'g' }),
      el('Badge', [600, 100, 660, 120], { text: 'B' }, { group: 'g' }),
    ], { groups: [{ id: 'g', name: 'Tags', direction: 'row' }] })
    expect(r.artboard.nodes.map((n) => n.kind).sort()).toEqual(['component', 'group'])
  })

  it('groups members with relative positions and a measured gap; single-member groups dissolve', () => {
    const groups = [{ id: 'g', name: '按鈕列', direction: 'row', narrow: 'stack' }, { id: 'solo', name: 'x', direction: 'row', narrow: 'same' }]
    const r = build([
      el('Button', [100, 200, 200, 240], { text: 'A' }, { group: 'g' }),
      el('Button', [216, 200, 316, 240], { text: 'B' }, { group: 'g' }),
      el('Card', [600, 600, 900, 800], {}, { group: 'solo' }),
    ], { groups })
    const g = r.artboard.nodes.find((n): n is GroupNode => n.kind === 'group')!
    expect(g).toMatchObject({ name: '按鈕列', x: 100, y: 200, width: 216, height: 40, layout: { direction: 'row', gap: 16, narrow: 'stack' } })
    expect(g.children.map((c) => c.x)).toEqual([0, 116])
    expect(r.artboard.nodes).toHaveLength(2)
  })

  it('puts a loose highlight card behind the group member it belongs to', () => {
    const r = build([
      el('Text', [20, 20, 100, 40], { text: '總覽' }, { group: 'nav' }),
      el('Text', [20, 60, 100, 80], { text: '訂單' }, { group: 'nav' }),
      el('Card', [10, 14, 200, 46], {}),
    ], { groups: [{ id: 'nav', name: '導覽', direction: 'column', narrow: 'hide' }] })
    const g = r.artboard.nodes[0] as GroupNode
    expect(r.artboard.nodes).toHaveLength(1)
    const at = (f: (c: ComponentNode) => boolean) => g.children.findIndex((c) => f(c as ComponentNode))
    expect(at((c) => c.component === 'Card')).toBeLessThan(at((c) => c.props.text === '總覽'))
    expect(g.children).toHaveLength(3)
  })
})

describe('looks', () => {
  const raised = { id: 'raised', radius: 16, borderWidth: 4, borderColor: 'border', shadow: { x: 0, y: 6, blur: 0, spread: 0, color: 'border', opacity: 1 }, paddingX: null }
  const field = { ...raised, id: 'field', shadow: null, paddingX: 24 }
  const image = { width: 780, height: 1200 }
  const elements = [
    el('Button', [20, 20, 220, 100], { text: 'A', variant: 'outline' }, { look: 'raised', background: 'surface' }),
    el('Input', [20, 200, 760, 280], {}, { look: 'field', background: 'surface' }),
  ]
  const extra = { breakpoint: 'mobile', looks: [raised, field], colors: { surface: '#FEFEFE', border: '#2D3B4C', info: 'red' } }

  it('scales radius, border, shadow and padding from image pixels to the artboard', () => {
    const [button, input] = build(elements, extra, image).artboard.nodes as ComponentNode[]
    expect(button!.overrides).toMatchObject({ borderWidth: 2, shadow: { raw: '0px 3px 0px 0px var(--tui-color-border)' }, background: { token: 'colors.surface' } })
    expect(button!.overrides.radius).toBeUndefined() // 8px is Neutral's `md`
    expect(input!.overrides).toMatchObject({ borderWidth: 2, paddingX: 12 })
    expect(input!.overrides.shadow).toBeUndefined()
  })

  it('removes a border, shadow and radius the component has by default, and turns round ends into `full`', () => {
    const flat = { ...raised, id: 'flat', radius: 0, borderWidth: 0, borderColor: null, shadow: null }
    const r = build([el('Card', [0, 0, 400, 300], {}, { look: 'flat' }), el('Button', [0, 400, 200, 440], { text: 'A' }, { look: 'pill' })], { looks: [flat, { ...flat, id: 'pill', radius: 20 }] })
    const [card, pill] = r.artboard.nodes as ComponentNode[]
    expect(card!.overrides).toMatchObject({ borderWidth: 0, shadow: { raw: 'none' }, radius: { raw: '0px' } })
    expect(pill!.overrides).toEqual({ radius: { token: 'rounded.full' } })
  })

  it('matches a generated theme to the screen, so the usual look comes from tokens', () => {
    const draft = parseScreen(raw(elements, extra))!
    const theme = matchTheme({ ...NEUTRAL_THEME, rounded: { sm: 8, md: 16, lg: 24, full: 9999 } }, draft, 0.5, ['#FFFFFF'])
    expect(theme.rounded).toEqual({ sm: 4, md: 8, lg: 12, full: 9999 })
    expect(theme.colors).toMatchObject({ surface: '#FFFFFF', border: '#2D3B4C', info: NEUTRAL_THEME.colors.info })
    expect(theme.shadow.md).toBe('0px 3px 0px 0px #2D3B4C')
    const button = buildScreen(draft, { image, theme }).artboard.nodes[0] as ComponentNode
    expect(button.overrides.shadow).toEqual({ token: 'shadow.md' })
  })

  it('keeps the readable default text when the image uses one colour for both roles', () => {
    const save = el('Button', [0, 0, 200, 80], { text: 'Save', variant: 'primary' }, { textColor: 'text' })
    expect(first(build([save], { colors: { text: '#2D3B4C', primaryForeground: '#2D3B4C' } })).overrides.textColor).toBeUndefined()
    expect(first(build([save], { colors: { text: '#2D3B4C', primaryForeground: '#FFFFFF' } })).overrides.textColor).toEqual({ token: 'colors.text' })
  })

  it('flatColors keeps near shades apart and ignores rare pixels', () => {
    const px = (n: number, ...rgb: number[]) => Array.from({ length: n }, () => [...rgb, 255]).flat()
    const data = new Uint8ClampedArray([...px(3000, 255, 255, 255), ...px(6000, 250, 250, 252), ...px(1, 10, 20, 30)])
    expect(flatColors({ data, width: 9001, height: 1 })).toEqual(['#FAFAFC', '#FFFFFF'])
  })
})

describe('stackOrder', () => {
  const card = (id: string, x: number, y: number, width: number, height: number): ComponentNode => ({ id, name: id, kind: 'component', component: 'Card', x, y, width, height, props: {}, overrides: {} })

  it('keeps nested containers behind their contents even when an outer one only overlaps', () => {
    const frame = card('frame', 0, 0, 500, 500)
    const toolbar = card('toolbar', 100, 440, 600, 100)
    const button = card('button', 600, 460, 60, 40)
    expect(stackOrder([button, toolbar, frame]).map((n) => n.id)).toEqual(['frame', 'toolbar', 'button'])
  })
})

describe('helpers', () => {
  it('snapValues joins close values only', () => {
    expect(snapValues([10, 50, 12, 11], 4)).toEqual([11, 50, 11, 11])
  })

  it('countLines breaks at spaces, between CJK characters and inside words that are too long', () => {
    const m = (s: string) => [...s].length * 10
    expect(countLines('aa bb', 50, m)).toBe(1)
    expect(countLines('aa bb', 40, m)).toBe(2)
    expect(countLines('一二三四', 20, m)).toBe(2)
    expect(countLines('abcdef', 30, m)).toBe(2)
    expect(countLines('a\nb', 100, m)).toBe(2)
  })
})

describe('analyzeScreenImage', () => {
  afterEach(() => vi.restoreAllMocks())
  const input = { image: new Blob(), width: 10, height: 10, flatColors: [] }

  it('returns a draft, or an error without any fallback', async () => {
    const spy = vi.spyOn(platform.ai, 'analyzeScreen').mockResolvedValueOnce(raw([el('Button', [0, 0, 5, 5])]))
    expect((await analyzeScreenImage(input, new AbortController().signal)).draft?.elements).toHaveLength(1)
    spy.mockResolvedValueOnce({ nonsense: true })
    expect((await analyzeScreenImage(input, new AbortController().signal)).error?.code).toBe('INVALID_OUTPUT')
    spy.mockRejectedValueOnce(new AiError('TIMEOUT', ''))
    expect((await analyzeScreenImage(input, new AbortController().signal)).error?.code).toBe('TIMEOUT')
  })

  it('does not blame the theme when the bridge got no structured output', async () => {
    vi.spyOn(platform.ai, 'analyzeScreen').mockRejectedValue(new AiError('INVALID_OUTPUT', ''))
    const r = await analyzeScreenImage({ image: new Blob(), width: 1, height: 1, flatColors: [] }, new AbortController().signal)
    expect(r.error?.message).toContain('沒有可用的元件')
  })
})

describe('insertArtboard', () => {
  it('adds the artboard beside the others and activates the theme in one undo step', () => {
    useEditor.getState().loadProject(createProject('P'))
    const theme = { ...structuredClone(NEUTRAL_THEME), id: newId(), name: 'New' }
    const { artboard } = build([el('Button', [0, 0, 100, 40], { text: 'A' })])
    const id = insertArtboard(artboard, theme)
    const s = useEditor.getState()
    const boards = s.doc!.pages[0]!.artboards
    expect(boards[1]).toMatchObject({ id, canvasX: boards[0]!.width + 80 })
    expect(s.doc!.activeThemeId).toBe(theme.id)
    expect(s.ui.selection).toEqual([id])
    s.undo()
    expect(useEditor.getState().doc!.pages[0]!.artboards).toHaveLength(1)
    expect(useEditor.getState().doc!.activeThemeId).toBe(NEUTRAL_THEME.id)
  })
})
