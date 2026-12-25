import { z } from 'zod'
import { COMPONENTS } from '../components/registry'
import type { ComponentDef, Props } from '../components/types'
import { COLOR_KEYS, ComponentTypeSchema, newId, type Artboard, type ComponentNode, type GroupNode, type LayoutHint, type Node, type StyleOverrides, type Theme } from '../model'
import { ARTBOARD_PRESETS } from '../store/factory'
import { DENSITY_FACTOR, TEXT_STEPS } from '../theme/cssVars'
import { MAX_ELEMENTS } from './prompt'
import { boxDefaults, lookOverrides, LookSchema, type Look, type RoleColors } from './style'

export type Breakpoint = keyof typeof ARTBOARD_PRESETS

const color = z.enum(COLOR_KEYS).nullable().catch(null)

const ElementSchema = z.object({
  component: ComponentTypeSchema,
  name: z.string().catch(''),
  box: z.tuple([z.number(), z.number(), z.number(), z.number()]),
  group: z.string().nullable().catch(null),
  props: z.record(z.string(), z.unknown()).catch({}),
  background: color,
  textColor: color,
  fontSize: z.number().positive().nullable().catch(null),
  look: z.string().nullable().catch(null),
})
type Element = z.infer<typeof ElementSchema>

const GroupSchema = z.object({
  id: z.string(),
  name: z.string().catch(''),
  direction: z.enum(['row', 'column', 'free']).catch('free'),
  narrow: z.enum(['stack', 'wrap', 'hide', 'same']).optional().catch(undefined),
})

const ScreenSchema = z.object({
  name: z.string().catch(''),
  breakpoint: z.enum(['desktop', 'tablet', 'mobile']).catch('desktop'),
  background: z.enum(COLOR_KEYS).catch('background'),
  colors: z.record(z.string(), z.unknown()).catch({}),
  looks: z.array(z.unknown()).catch([]),
  groups: z.array(z.unknown()).catch([]),
  elements: z.array(z.unknown()),
})

export interface ScreenDraft {
  name: string
  breakpoint: Breakpoint
  background: (typeof COLOR_KEYS)[number]
  /** Hex values the colour roles have in the image; roles that do not occur are missing. */
  colors: RoleColors
  looks: Look[]
  groups: z.infer<typeof GroupSchema>[]
  elements: Element[]
  /** Elements Claude returned that could not be used. */
  dropped: number
}

const valid = <T>(schema: z.ZodType<T>, items: unknown[]): T[] => items.flatMap((i) => {
  const r = schema.safeParse(i)
  return r.success ? [r.data] : []
})

/** Validates element by element, so one bad element does not void the whole screen. Null when nothing is usable. */
export function parseScreen(raw: unknown): ScreenDraft | null {
  const r = ScreenSchema.safeParse(raw)
  if (!r.success) return null
  const elements = valid(ElementSchema, r.data.elements).slice(0, MAX_ELEMENTS)
  if (elements.length === 0) return null
  const colors: RoleColors = {}
  for (const k of COLOR_KEYS) {
    const hex = r.data.colors[k]
    if (typeof hex === 'string' && /^#[0-9a-f]{6}$/i.test(hex)) colors[k] = hex.toUpperCase()
  }
  return { ...r.data, colors, looks: valid(LookSchema, r.data.looks), groups: valid(GroupSchema, r.data.groups), elements, dropped: r.data.elements.length - elements.length }
}

/** Keeps values that fit the component's props. Missing texts become '' because the defaults are sample copy. */
export function cleanProps(def: ComponentDef, raw: Record<string, unknown>): Props {
  const out: Props = {}
  for (const d of def.props) {
    const v = raw[d.key]
    if (d.kind === 'text') out[d.key] = typeof v === 'string' ? v : ''
    else if (d.kind === 'boolean' && typeof v === 'boolean') out[d.key] = v
    else if (d.kind === 'number' && typeof v === 'number' && Number.isFinite(v)) out[d.key] = Math.min(d.max ?? Infinity, Math.max(d.min ?? -Infinity, v))
    else if (d.kind === 'select' && d.options.includes(v as string)) out[d.key] = v as string
  }
  return out
}

/** Moves values within `tolerance` of each other onto their rounded mean. */
export function snapValues(values: number[], tolerance: number): number[] {
  const order = values.map((_, i) => i).sort((a, b) => values[a]! - values[b]!)
  const out = [...values]
  for (let i = 0; i < order.length; ) {
    let j = i
    while (j < order.length && values[order[j]!]! - values[order[i]!]! <= tolerance) j++
    const members = order.slice(i, j)
    const mean = Math.round(members.reduce((n, k) => n + values[k]!, 0) / members.length)
    for (const k of members) out[k] = mean
    i = j
  }
  return out
}

interface Box {
  x: number
  y: number
  width: number
  height: number
}

/** In image pixels: a 2x screenshot has half the error once scaled down. */
const SNAP = 4

/** A thin element's two edges can snap to different neighbours and cross; it then keeps its own size. */
const extent = (snapped: number, own: number) => (snapped >= 1 ? snapped : own > 0 ? Math.max(1, Math.round(own)) : 0)

function fitBoxes(elements: Element[], scale: number, width: number, height: number): (Box | null)[] {
  const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v * scale))
  const edges = elements.map(({ box: [x1, y1, x2, y2] }) => [
    clamp(Math.min(x1, x2), width), clamp(Math.min(y1, y2), height), clamp(Math.max(x1, x2), width), clamp(Math.max(y1, y2), height),
  ] as const)
  const [l, t, r, b] = ([0, 1, 2, 3] as const).map((side) => snapValues(edges.map((e) => e[side]), SNAP * Math.min(1, scale))) as [number[], number[], number[], number[]]
  return edges.map(([x1, y1, x2, y2], i) => {
    const box = { x: l[i]!, y: t[i]!, width: extent(r[i]! - l[i]!, x2 - x1), height: extent(b[i]! - t[i]!, y2 - y1) }
    return box.width > 0 && box.height > 0 ? box : null
  })
}

export interface TextFont {
  size: number
  heading: boolean
  bold: boolean
}
/** Rendered width of one line of text in px. The dialog measures with the browser; the estimate is for environments without a canvas. */
export type MeasureText = (text: string, font: TextFont) => number

const WIDE = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/
export const estimateText: MeasureText = (text, font) => [...text].reduce((w, c) => w + (WIDE.test(c) ? 1 : font.bold ? 0.62 : 0.56), 0) * font.size

/** Slack for the font falling back to a slightly wider one on another machine. */
const SLACK = 1.04
const FONT_TOLERANCE = 0.15
const MIN_FONT = 8
/** Smallest height of a field's control; see `.tui-field__control`. */
const FIELD_MIN_EM = 2.25

const TEXT_STYLE = {
  h1: ['2xl', 1.2, true, true], h2: ['xl', 1.25, true, true], h3: ['lg', 1.3, true, true], body: ['base', 1.5, false, false], small: ['sm', 1.4, false, false], label: ['sm', 1.25, false, true],
} as const satisfies Record<string, readonly [step: keyof typeof TEXT_STEPS, lineHeight: number, heading: boolean, bold: boolean]>

/** Components whose text size may be overridden; the rest mix several sizes or have no text of their own. */
const RESIZABLE = new Set<ComponentNode['component']>(['Text', 'Button', 'Badge', 'Input', 'Textarea', 'Select', 'Checkbox', 'Radio', 'Switch', 'Tabs'])

/** How many lines `text` takes at `width`, breaking at spaces and between CJK characters like the browser does. */
export function countLines(text: string, width: number, measure: (s: string) => number): number {
  let lines = 0
  for (const paragraph of text.split('\n')) {
    lines++
    let line = ''
    for (const token of paragraph.match(/\s+|[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]|[^\s\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]+/g) ?? []) {
      if (line.trim() && measure((line + token).trimEnd()) > width) {
        lines++
        line = token.trimStart()
      } else line += token
      if (line === token && width > 0) lines += Math.max(0, Math.ceil(measure(token.trim()) / width) - 1)
    }
  }
  return lines
}

/** Widens a text box until its text takes as many lines as in the image, and centres single lines on the original position. */
function fitText(box: Box, props: Props, size: number, artboardWidth: number, measure: MeasureText): Box {
  const [, lineHeight, heading, bold] = TEXT_STYLE[props.variant as keyof typeof TEXT_STYLE] ?? TEXT_STYLE.body
  const line = Math.round(size * lineHeight)
  const text = String(props.text)
  const width = (t: string) => measure(t, { size, heading, bold }) * SLACK
  const lines = Math.max(text.split('\n').length, box.height < line * 1.6 ? 1 : Math.round(box.height / line))
  const out = { ...box }
  while (out.width < artboardWidth && countLines(text, out.width, width) > lines) out.width = Math.min(artboardWidth, Math.ceil(out.width * 1.02) + 1)
  const extra = out.width - box.width
  if (props.align === 'center') out.x -= Math.round(extra / 2)
  else if (props.align === 'right') out.x -= extra
  out.x = Math.max(0, Math.min(out.x, artboardWidth - out.width))
  if (lines === 1) {
    out.y = Math.max(0, Math.round(box.y + (box.height - line) / 2))
    out.height = line
  }
  return out
}

/** Adapts what the theme alone would not fit into the box taken from the image: text size, padding, and the width of text and choices. */
function fitElement(el: Element, box: Box, props: Props, look: StyleOverrides, scale: number, artboardWidth: number, theme: Theme, measure: MeasureText): { box: Box; overrides: StyleOverrides } {
  const text = (step: keyof typeof TEXT_STEPS) => Math.round(theme.typography.baseSize * theme.typography.scaleRatio ** TEXT_STEPS[step])
  const space = (n: number) => Math.round(theme.spacing.unit * DENSITY_FACTOR[theme.spacing.density] * n)
  const overrides: StyleOverrides = { ...look }
  const border = (look.borderWidth ?? 1) * 2
  const base = text(el.component === 'Text' ? (TEXT_STYLE[props.variant as keyof typeof TEXT_STYLE] ?? TEXT_STYLE.body)[0] : el.component === 'Button' && props.size === 'lg' ? 'base' : 'sm')
  let size = base
  const wanted = el.fontSize === null ? null : Math.max(MIN_FONT, Math.round(el.fontSize * scale))
  if (wanted !== null && RESIZABLE.has(el.component) && Math.abs(wanted - base) / base > FONT_TOLERANCE) {
    size = wanted
    overrides.fontSize = wanted
  }
  const width = (t: unknown, bold: boolean) => Math.ceil(measure(String(t), { size, heading: false, bold }) * SLACK)

  switch (el.component) {
    case 'Text':
      return { box: fitText(box, props, size, artboardWidth, measure), overrides }
    case 'Button':
    case 'Badge': {
      const pad = space(el.component === 'Badge' ? 2 : props.size === 'sm' ? 3 : props.size === 'lg' ? 6 : 4)
      const room = box.width - border - width(props.text, true)
      if (room < pad * 2) overrides.paddingX = Math.max(0, Math.floor(room / 2))
      break
    }
    case 'Input':
    case 'Textarea':
    case 'Select': {
      const line = Math.ceil(size * 1.25)
      const label = props.label === '' ? 0 : line + space(1)
      const room = box.height - border - line - label
      if (room < space(2) * 2) overrides.paddingY = Math.max(0, Math.floor(room / 2))
      if (label === 0) break
      // Below this height the control would stick out of the box; the label moves up so the control stays where it is in the image.
      const height = Math.max(box.height, label + Math.max(Math.ceil(size * FIELD_MIN_EM), line + border))
      const y = Math.max(0, box.y + box.height - height)
      return { box: { ...box, y, height }, overrides }
    }
    case 'Checkbox':
    case 'Radio':
    case 'Switch': {
      if (props.label === '') break
      const control = text('base') * (el.component === 'Switch' ? 2.2 : 1.1)
      const needed = Math.ceil(control + space(2) + width(props.label, false))
      return { box: { ...box, width: Math.max(box.width, Math.min(needed, artboardWidth - box.x)) }, overrides }
    }
  }
  return { box, overrides }
}

/** `a` is larger than `b` and `b`'s centre lies in it; edges are not compared because text boxes may have been widened. */
const holds = (a: Box, b: Box) => {
  const x = b.x + b.width / 2
  const y = b.y + b.height / 2
  return a.width * a.height > b.width * b.height && x >= a.x && x <= a.x + a.width && y >= a.y && y <= a.y + a.height
}

function painted(n: Node): Box[] {
  return n.kind === 'component' ? [n] : n.children.flatMap(painted).map((c) => ({ ...c, x: c.x + n.x, y: c.y + n.y }))
}

/** Puts containers behind what they hold; everything else keeps Claude's order. Groups paint nothing, so only their contents count. */
export function stackOrder<T extends Node>(nodes: T[]): T[] {
  const boxes = nodes.map(painted)
  const holders = nodes.map((n, i) => nodes.flatMap((_, k) => (k !== i && boxes[k]!.some((o) => holds(o, n)) ? [k] : [])))
  const depths = new Map<number, number>()
  const depth = (i: number): number => {
    const known = depths.get(i)
    if (known !== undefined) return known
    depths.set(i, 0) // two groups can hold parts of each other; the placeholder ends that loop
    const d = holders[i]!.reduce((m, k) => Math.max(m, depth(k) + 1), 0)
    depths.set(i, d)
    return d
  }
  return nodes.map((n, i) => [n, depth(i)] as const).toSorted((a, b) => a[1] - b[1]).map(([n]) => n)
}

function medianGap(children: Box[], direction: LayoutHint['direction']): number | undefined {
  if (direction === 'free') return undefined
  const items = children.filter((c) => !children.some((o) => o !== c && holds(c, o)))
  const [pos, size] = direction === 'row' ? (['x', 'width'] as const) : (['y', 'height'] as const)
  const sorted = items.toSorted((a, b) => a[pos] - b[pos])
  const gaps = sorted.slice(1).map((c, i) => c[pos] - sorted[i]![pos] - sorted[i]![size]).filter((g) => g >= 0).sort((a, b) => a - b)
  return gaps.length ? Math.round(gaps[Math.floor(gaps.length / 2)]!) : undefined
}

function toGroup(g: ScreenDraft['groups'][number], members: ComponentNode[]): GroupNode {
  const x = Math.min(...members.map((m) => m.x))
  const y = Math.min(...members.map((m) => m.y))
  const gap = medianGap(members, g.direction)
  return {
    id: newId(),
    name: g.name || '群組',
    kind: 'group',
    x,
    y,
    width: Math.max(...members.map((m) => m.x + m.width)) - x,
    height: Math.max(...members.map((m) => m.y + m.height)) - y,
    layout: { direction: g.direction, ...(gap !== undefined && { gap }), ...(g.narrow && { narrow: g.narrow }) },
    children: stackOrder(members).map((m) => ({ ...m, x: m.x - x, y: m.y - y })),
  }
}

export interface BuildOptions {
  /** Pixel size of the image the boxes refer to. */
  image: { width: number; height: number }
  theme: Theme
  breakpoint?: Breakpoint
  measure?: MeasureText
}

/** Turns a validated draft into an artboard scaled to the breakpoint's preset width. */
export function buildScreen(draft: ScreenDraft, { image, theme, breakpoint = draft.breakpoint, measure = estimateText }: BuildOptions): { artboard: Artboard; count: number; dropped: number } {
  const width = ARTBOARD_PRESETS[breakpoint].width
  const scale = width / image.width
  const height = Math.round(image.height * scale)
  const looks = new Map(draft.looks.map((l) => [l.id, l]))
  const boxes = fitBoxes(draft.elements, scale, width, height)
  const built = draft.elements.flatMap((el, i) => {
    const raw = boxes[i]
    if (!raw) return []
    const props = cleanProps(COMPONENTS[el.component], el.props)
    if (el.component === 'Text' && !String(props.text).trim()) return []
    const look = looks.get(el.look ?? '')
    const { box, overrides } = fitElement(el, raw, props, look ? lookOverrides(el.component, props, look, raw, scale, theme) : {}, scale, width, theme, measure)
    const base = boxDefaults(el.component, props)
    if (el.background && el.background !== base?.background) overrides.background = { token: `colors.${el.background}` }
    // Two roles can share one colour in the image but not in the theme in use, where the default role is the readable one.
    const sameText = base?.text && el.textColor && (el.textColor === base.text || (draft.colors[el.textColor] && draft.colors[el.textColor] === draft.colors[base.text]))
    if (el.textColor && !sameText) overrides.textColor = { token: `colors.${el.textColor}` }
    const node: ComponentNode = { id: newId(), name: el.name.trim() || `${el.component} ${i + 1}`, kind: 'component', component: el.component, ...box, props, overrides }
    return [{ node, group: el.group }]
  })

  const groups = new Map(draft.groups.map((g) => [g.id, { def: g, members: built.filter((b) => b.group === g.id).map((b) => b.node) }]))
  // A loose card behind some members of a group (a selected menu row) must be stacked with them, not above or below the whole group.
  for (const b of built) {
    if (b.node.component !== 'Card' || (b.group !== null && groups.has(b.group))) continue
    const host = [...groups.values()].find(({ members }) => members.some((m) => holds(b.node, m)) && !members.every((m) => holds(b.node, m)))
    if (!host) continue
    b.group = host.def.id
    host.members.push(b.node)
  }
  const placed = new Set<string>()
  const nodes: Node[] = []
  for (const { node, group } of built) {
    const g = group === null ? undefined : groups.get(group)
    if (!g || g.members.length < 2) nodes.push(node)
    else if (!placed.has(g.def.id)) {
      placed.add(g.def.id)
      nodes.push(toGroup(g.def, g.members))
    }
  }
  const artboard: Artboard = {
    id: newId(),
    name: draft.name.trim() || '圖片畫面',
    breakpoint,
    width,
    height,
    canvasX: 0,
    canvasY: 0,
    ...(draft.background !== 'background' && { background: { token: `colors.${draft.background}` as const } }),
    nodes: stackOrder(nodes),
  }
  return { artboard, count: built.length, dropped: draft.dropped + draft.elements.length - built.length }
}
