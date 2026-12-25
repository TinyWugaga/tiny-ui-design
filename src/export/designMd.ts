import { splitList } from '../components/library/display'
import { getComponent } from '../components/registry'
import { resolveProps, type Props } from '../components/types'
import { COLOR_KEYS, FONT_STACKS, type Artboard, type ColorKey, type ComponentNode, type LayoutHint, type Node, type Project, type StyleValue, type Theme } from '../model'
import { DENSITY_FACTOR, TEXT_STEPS } from '../theme/cssVars'
import { hexToRgb, oklabToRgb, rgbToHex, rgbToOklab } from '../theme-gen/color'
import type { ExportedArtboard } from './bundle'
import { visibleNodes } from './html'

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)
const q = (s: string) => JSON.stringify(s)
const px = (n: number) => `${Math.round(n * 100) / 100}px`
const md = (s: string) => s.replace(/([\\`*_[\]<>|#])/g, '\\$1').replace(/\s+/g, ' ').trim()
const tokenPath = (path: string) => path.replace(/\.([a-zA-Z]+)$/, (_, k: string) => `.${kebab(k)}`)
const ref = (path: string) => `{${tokenPath(path)}}`

/** Mirrors CSS `color-mix(in oklab, a p%, b)` so variants built with color-mix get a concrete hex value. */
export function mixOklab(a: string, b: string, p: number): string | null {
  const ra = hexToRgb(a), rb = hexToRgb(b)
  if (!ra || !rb) return null
  const la = rgbToOklab(ra), lb = rgbToOklab(rb)
  return rgbToHex(oklabToRgb([0, 1, 2].map((i) => la[i]! * p + lb[i]! * (1 - p)) as [number, number, number]))
}

function scale(theme: Theme) {
  const t = theme.typography
  const text = Object.fromEntries(Object.entries(TEXT_STEPS).map(([k, n]) => [k, Math.round(t.baseSize * t.scaleRatio ** n)])) as Record<keyof typeof TEXT_STEPS, number>
  const step = theme.spacing.unit * DENSITY_FACTOR[theme.spacing.density]
  const space = (n: number) => Math.round(step * n)
  return { text, step, space }
}

const TYPE_LEVELS = [
  { name: 'h1', size: '2xl', heading: true, bold: true, lineHeight: 1.2, use: '頁面主標題' },
  { name: 'h2', size: 'xl', heading: true, bold: true, lineHeight: 1.25, use: '區塊標題、大頭像文字' },
  { name: 'h3', size: 'lg', heading: true, bold: true, lineHeight: 1.3, use: '卡片標題、Alert 標題' },
  { name: 'body', size: 'base', heading: false, bold: false, lineHeight: 1.5, use: '內文' },
  { name: 'small', size: 'sm', heading: false, bold: false, lineHeight: 1.4, use: '說明文字、表單欄位、Badge' },
  { name: 'label', size: 'sm', heading: false, bold: true, lineHeight: 1.25, use: '按鈕、欄位標籤、Tabs' },
  { name: 'label-lg', size: 'base', heading: false, bold: true, lineHeight: 1.25, use: '大尺寸按鈕' },
] as const

const SPACING_LEVELS = { xs: 1, sm: 2, md: 4, lg: 6, xl: 8 } as const

export type Tokens = Partial<Record<'backgroundColor' | 'textColor' | 'typography' | 'rounded' | 'padding' | 'size', string>>

function buttonTokens(v: string, size: string, space: (n: number) => number): Record<string, Tokens> {
  const colors: Record<string, Tokens> = {
    primary: { backgroundColor: ref('colors.primary'), textColor: ref('colors.primaryForeground') },
    secondary: { backgroundColor: ref('colors.secondary'), textColor: ref('colors.secondaryForeground') },
    outline: { backgroundColor: ref('colors.background'), textColor: ref('colors.text') },
    ghost: { backgroundColor: 'transparent', textColor: ref('colors.text') },
    destructive: { backgroundColor: ref('colors.danger'), textColor: ref('colors.primaryForeground') },
  }
  const sizes: Record<string, Tokens> = {
    sm: { rounded: ref('rounded.sm'), padding: px(space(3)), typography: ref('typography.label') },
    md: { rounded: ref('rounded.md'), padding: px(space(4)), typography: ref('typography.label') },
    lg: { rounded: ref('rounded.lg'), padding: px(space(6)), typography: ref('typography.label-lg') },
  }
  const out: Record<string, Tokens> = { [`button-${v}`]: { ...colors[v], ...sizes.md } }
  if (size !== 'md') out[`button-${size}`] = sizes[size]!
  return out
}

/** Component tokens per variant, kept in step with src/components/library/*.css. Keys follow the DESIGN.md `<component>-<variant>` convention. */
export function componentTokens(node: ComponentNode, theme: Theme): Record<string, Tokens> {
  const p = resolveProps(getComponent(node.component).props, node.props)
  const { space } = scale(theme)
  const c = theme.colors
  const tone = (k: ColorKey, bg: number, fg?: number): Tokens => ({
    backgroundColor: mixOklab(c[k], c.background, bg) ?? ref(`colors.${k}`),
    ...(fg !== undefined ? { textColor: mixOklab(c[k], c.text, fg) ?? ref(`colors.${k}`) } : { textColor: ref('colors.text') }),
  })
  switch (node.component) {
    case 'Button':
      return buttonTokens(String(p.variant), String(p.size), space)
    case 'Input':
    case 'Textarea':
    case 'Select':
      return {
        [node.component.toLowerCase()]: { backgroundColor: ref('colors.background'), textColor: ref('colors.text'), rounded: ref('rounded.md'), padding: px(space(3)), typography: ref('typography.small') },
      }
    case 'Checkbox':
      return { checkbox: { backgroundColor: ref('colors.primary'), textColor: ref('colors.primaryForeground'), rounded: ref('rounded.sm'), typography: ref('typography.small') } }
    case 'Radio':
      return { radio: { backgroundColor: ref('colors.primary'), textColor: ref('colors.text'), rounded: ref('rounded.full'), typography: ref('typography.small') } }
    case 'Switch':
      return { switch: { backgroundColor: ref('colors.primary'), textColor: ref('colors.text'), rounded: ref('rounded.full'), typography: ref('typography.small') } }
    case 'Card': {
      const bg = p.variant === 'outlined' ? 'colors.background' : 'colors.surface'
      const out: Record<string, Tokens> = {
        [`card-${p.variant}`]: { backgroundColor: ref(bg), textColor: ref('colors.text'), rounded: ref('rounded.lg'), padding: px(space(p.variant === 'window' ? 4 : 5)) },
      }
      if (p.variant === 'window') out['card-window-chrome'] = { backgroundColor: mixOklab(c.secondary, c.surface, 0.5) ?? ref('colors.secondary'), textColor: ref('colors.text'), typography: ref('typography.small'), padding: px(space(2)) }
      const actions = splitList(p.actions)
      if (actions.length) {
        if (actions.length > 1) Object.assign(out, buttonTokens('outline', 'sm', space))
        Object.assign(out, buttonTokens('primary', 'sm', space))
      }
      return out
    }
    case 'Badge': {
      const v = String(p.variant)
      const base = { rounded: ref('rounded.full'), padding: px(space(2)), typography: ref('typography.small') }
      const colors: Record<string, Tokens> = {
        default: { backgroundColor: ref('colors.primary'), textColor: ref('colors.primaryForeground') },
        secondary: { backgroundColor: ref('colors.secondary'), textColor: ref('colors.secondaryForeground') },
        outline: { backgroundColor: 'transparent', textColor: ref('colors.text') },
        success: tone('success', 0.16, 0.8),
        warning: tone('warning', 0.16, 0.8),
        danger: tone('danger', 0.16, 0.8),
      }
      return { [`badge-${v}`]: { ...colors[v], ...base } }
    }
    case 'Avatar': {
      const typo = { sm: 'typography.small', md: 'typography.body', lg: 'typography.h2' }[String(p.size)] ?? 'typography.body'
      return {
        [`avatar-${p.shape}`]: { backgroundColor: ref('colors.secondary'), textColor: ref('colors.secondaryForeground'), rounded: ref(p.shape === 'rounded' ? 'rounded.md' : 'rounded.full'), typography: ref(typo), size: px(node.width) },
      }
    }
    case 'Tabs':
      return p.variant === 'pills'
        ? { 'tabs-pills': { backgroundColor: ref('colors.secondary'), textColor: ref('colors.text'), rounded: ref('rounded.md'), padding: px(space(1)), typography: ref('typography.label') } }
        : { 'tabs-underline': { backgroundColor: 'transparent', textColor: ref('colors.text'), typography: ref('typography.label') } }
    case 'Alert': {
      const v = String(p.variant) as 'info' | 'success' | 'warning' | 'danger'
      return { [`alert-${v}`]: { ...tone(v, 0.1), rounded: ref('rounded.md'), padding: px(space(4)), typography: ref('typography.small') } }
    }
    case 'Navbar': {
      const filled = p.variant === 'filled'
      const fg = ref(filled ? 'colors.primaryForeground' : 'colors.text')
      const out: Record<string, Tokens> = {
        [`navbar-${p.variant}`]: { backgroundColor: ref(filled ? 'colors.primary' : 'colors.surface'), textColor: fg, padding: px(space(4)), typography: ref('typography.small'), size: px(node.height) },
        'navbar-brand': { textColor: fg, typography: ref('typography.h3') },
      }
      if (String(p.cta).trim()) Object.assign(out, buttonTokens(filled ? 'secondary' : 'primary', 'sm', space))
      return out
    }
    case 'Text': {
      const color = p.tone === 'muted' ? 'colors.textMuted' : p.tone === 'primary' ? 'colors.primary' : 'colors.text'
      const suffix = p.tone === 'default' ? '' : `-${p.tone}`
      return { [`text-${p.variant}${suffix}`]: { textColor: ref(color), typography: ref(`typography.${p.variant}`) } }
    }
    case 'Progress': {
      const fill = p.variant === 'default' ? 'primary' : String(p.variant)
      return {
        'progress-track': { backgroundColor: ref('colors.secondary'), rounded: ref('rounded.full'), size: px(space(2)) },
        [`progress-${p.variant}`]: { backgroundColor: ref(`colors.${fill}`), textColor: ref('colors.text'), rounded: ref('rounded.full'), typography: ref('typography.small') },
      }
    }
  }
}

const camel = (s: string) => s.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())

/** Resolves a component token value: a `{group.key}` reference gives its path and theme value; anything else is a concrete value with no path. */
export function resolveTokenRef(theme: Theme, v: string): { path: string | null; value: string } {
  const m = /^\{([a-z]+)\.([a-z0-9-]+)\}$/i.exec(v)
  if (!m) return { path: null, value: v }
  const [, group, key] = m as unknown as [string, string, string]
  const path = `${group}.${camel(key)}`
  if (group === 'colors') return { path, value: theme.colors[camel(key) as ColorKey] }
  if (group === 'rounded') return { path, value: px(theme.rounded[key as keyof Theme['rounded']]) }
  if (group === 'typography') {
    const l = TYPE_LEVELS.find((t) => t.name === key)
    if (l) return { path: `typography.${key}`, value: `${px(scale(theme).text[l.size])} · ${l.bold ? theme.typography.weightBold : theme.typography.weightRegular}` }
  }
  return { path, value: v }
}

function frontMatter(project: Project, theme: Theme, components: Map<string, Tokens>): string {
  const { text, space } = scale(theme)
  const t = theme.typography
  const lines = ['---', 'version: alpha', `name: ${q(theme.name)}`, `description: ${q(`${project.name} 的 UI 設計系統，由 Tiny UI Design 匯出。`)}`]
  lines.push('omitted:', '  - section: motion', `    reason: ${q('元件為靜態設計稿，沒有定義動態')}`)
  lines.push('colors:', ...COLOR_KEYS.map((k) => `  ${kebab(k)}: ${q(theme.colors[k])}`))
  lines.push('typography:')
  for (const l of TYPE_LEVELS) {
    lines.push(
      `  ${l.name}:`,
      `    fontFamily: ${q(FONT_STACKS[l.heading ? t.headingFontFamily : t.fontFamily])}`,
      `    fontSize: ${px(text[l.size])}`,
      `    fontWeight: ${l.bold ? t.weightBold : t.weightRegular}`,
      `    lineHeight: ${l.lineHeight}`,
    )
  }
  lines.push('rounded:', ...Object.entries(theme.rounded).map(([k, v]) => `  ${k}: ${px(v)}`))
  lines.push('spacing:', ...Object.entries(SPACING_LEVELS).map(([k, n]) => `  ${k}: ${px(space(n))}`))
  if (components.size) {
    lines.push('components:')
    for (const [key, tokens] of components) {
      lines.push(`  ${key}:`, ...Object.entries(tokens).map(([k, v]) => `    ${k}: ${q(v!)}`))
    }
  }
  lines.push('---')
  return lines.join('\n')
}

const COLOR_USE: Record<ColorKey, string> = {
  primary: '主要動作（主按鈕、選取中的核取方塊與開關、focus 外框）、filled 導覽列底色',
  primaryForeground: '放在 primary 上的文字與圖示',
  secondary: '次要按鈕、hover 底色、Tabs pills 底色、頭像底色',
  secondaryForeground: '放在 secondary 上的文字',
  background: '頁面與畫板底色、輸入框底色',
  surface: '卡片、導覽列等浮在背景上的容器',
  text: '主要文字',
  textMuted: '說明文字、placeholder、未選取的 Tab',
  border: '輸入框、卡片與分隔線的邊框',
  success: '成功狀態（Badge、Alert、Progress）',
  warning: '警告狀態（Badge、Alert、Progress）',
  danger: '錯誤與破壞性動作（destructive 按鈕、欄位錯誤）',
  info: '一般提示（Alert info）',
}

const SOURCE_LABEL: Record<Theme['source'], string> = { preset: '內建預設 theme', image: '由參考圖片分析產生', import: '由 JSON 匯入' }
const NARROW_LABEL: Record<NonNullable<LayoutHint['narrow']>, string> = { stack: '改為直向堆疊', wrap: '允許換行', hide: '隱藏', same: '維持相同排列' }
const DIRECTION_LABEL: Record<LayoutHint['direction'], string> = { row: '橫向（row）', column: '直向（column）', free: '自由排列（依座標）' }

function overview(project: Project, theme: Theme): string {
  const bg = hexToRgb(theme.colors.background)
  const dark = bg ? rgbToOklab(bg)[0] < 0.5 : false
  const r = theme.rounded.md
  const shape = r === 0 ? '直角' : r <= 4 ? '微圓角' : r <= 10 ? '中等圓角' : '大圓角'
  const flat = Object.values(theme.shadow).every((s) => s === 'none')
  const out = [
    '## Overview',
    '',
    `「${md(project.name)}」的設計系統。Theme 為「${md(theme.name)}」，${SOURCE_LABEL[theme.source]}。`,
    '',
    `整體風格：${dark ? '深色' : '淺色'}背景、${shape}（md ${px(r)}）、${flat ? '扁平無陰影' : '以陰影區分層次'}，字型氣質為 ${theme.typography.fontFamily}。`,
  ]
  if (theme.rationale) {
    out.push('', '分析依據：', '', `- 色彩：${md(theme.rationale.colors)}`, `- 形狀：${md(theme.rationale.shape)}`, `- 字型：${md(theme.rationale.typography)}`)
  }
  return out.join('\n')
}

function colorsSection(theme: Theme): string {
  return ['## Colors', '', '| Token | 值 | 用途 |', '| --- | --- | --- |', ...COLOR_KEYS.map((k) => `| \`colors.${kebab(k)}\` | \`${md(theme.colors[k])}\` | ${COLOR_USE[k]} |`)].join('\n')
}

function typographySection(theme: Theme): string {
  const { text } = scale(theme)
  const t = theme.typography
  return [
    '## Typography',
    '',
    `內文字型 \`${t.fontFamily}\`，標題字型 \`${t.headingFontFamily}\`；基準字級 ${px(t.baseSize)}，級距倍率 ${t.scaleRatio}。字重只用 ${t.weightRegular}（一般）與 ${t.weightBold}（粗體）。`,
    '',
    '| Token | 字級 | 字重 | 行高 | 用途 |',
    '| --- | --- | --- | --- | --- |',
    ...TYPE_LEVELS.map((l) => `| \`typography.${l.name}\` | ${px(text[l.size])} | ${l.bold ? t.weightBold : t.weightRegular} | ${l.lineHeight} | ${l.use} |`),
  ].join('\n')
}

const box = (n: { x: number; y: number; width: number; height: number }) => `x ${Math.round(n.x)}、y ${Math.round(n.y)}、${Math.round(n.width)}×${Math.round(n.height)}`
const readingOrder = (nodes: readonly Node[]) => nodes.filter((n) => !n.hidden).toSorted((a, b) => a.y - b.y || a.x - b.x)

function layoutTree(nodes: readonly Node[], depth: number): string[] {
  const out: string[] = []
  const pad = '  '.repeat(depth)
  for (const n of readingOrder(nodes)) {
    if (n.kind === 'component') {
      out.push(`${pad}- ${md(n.name)}（${n.component}，${box(n)}）`)
      continue
    }
    const l = n.layout
    const parts = [DIRECTION_LABEL[l.direction]]
    if (l.gap !== undefined) parts.push(`間距 ${px(l.gap)}`)
    if (l.align) parts.push(`對齊 ${l.align}`)
    parts.push(`窄螢幕：${l.narrow ? NARROW_LABEL[l.narrow] : '未指定'}`)
    out.push(`${pad}- **${md(n.name)}**：${parts.join('，')}（${box(n)}）${l.note ? `。備註：${md(l.note)}` : ''}`)
    out.push(...layoutTree(n.children, depth + 1))
  }
  return out
}

const visibleNames = (a: Artboard) => new Set([...visibleNodes(a.nodes)].map((n) => n.name))

/** Same-named elements across a page's artboards are one element; say which ones a narrower breakpoint drops. */
function breakpointMapping(boards: Artboard[]): string[] {
  if (boards.length < 2) return []
  const sorted = boards.toSorted((a, b) => b.width - a.width)
  const out = ['', `本頁有 ${sorted.length} 個斷點的畫板：${sorted.map((a) => `${md(a.name)}（${a.width}px）`).join('、')}。不同畫板中名稱相同的元素是同一個元素，實作時只寫一份，用 media query 切換排列。`]
  const widest = visibleNames(sorted[0]!)
  for (const a of sorted.slice(1)) {
    const names = visibleNames(a)
    const hidden = [...widest].filter((n) => !names.has(n))
    const added = [...names].filter((n) => !widest.has(n))
    if (hidden.length) out.push(`- ${md(a.name)}（${a.width}px）隱藏：${hidden.map(md).join('、')}`)
    if (added.length) out.push(`- ${md(a.name)}（${a.width}px）才出現：${added.map(md).join('、')}`)
  }
  return out
}

function layoutSection(theme: Theme, artboards: ExportedArtboard[]): string {
  const { step, space } = scale(theme)
  const widths = [...new Map(artboards.map(({ artboard: a }) => [`${a.breakpoint}-${a.width}`, a])).values()].toSorted((a, b) => b.width - a.width)
  const out = [
    '## Layout',
    '',
    '匯出的 HTML 是絕對定位的視覺參考，只代表各斷點的設計畫面。實作時依本段的群組結構改用 flex／grid 排版，並在斷點之間做 responsive 過渡，不要沿用絕對座標。',
    '',
    '### 斷點',
    '',
    ...widths.map((a) => `- ${a.breakpoint}：${a.width}px`),
    '',
    '### 間距系統',
    '',
    `基本單位 ${px(theme.spacing.unit)}，密度 ${theme.spacing.density}，每級 ${px(step)}。Token：${Object.entries(SPACING_LEVELS).map(([k, n]) => `\`spacing.${k}\` ${px(space(n))}`).join('、')}。`,
    '',
    '### 群組結構',
    '',
    '每個畫板依閱讀順序（由上而下、由左而右）列出元素。粗體為群組，標示排列方向、間距、對齊與窄螢幕行為；子層縮排列在群組下。',
  ]
  let page = ''
  for (const { page: p, artboard: a, path } of artboards) {
    if (p.id !== page) {
      page = p.id
      out.push('', `#### ${md(p.name)}`)
      out.push(...breakpointMapping(artboards.filter((x) => x.page.id === p.id).map((x) => x.artboard)))
    }
    out.push('', `${md(a.name)}（${a.breakpoint}，${a.width}×${a.height}，\`@${path}\`）：`, '')
    const tree = layoutTree(a.nodes, 0)
    out.push(...(tree.length ? tree : ['- （空白畫板）']))
  }
  return out.join('\n')
}

function elevationSection(theme: Theme): string {
  const use = { sm: '卡片（default）', md: '浮起的卡片（elevated）', lg: '彈出層、選單等最上層元素' }
  const out = ['## Elevation & Depth', '']
  if (Object.values(theme.shadow).every((s) => s === 'none')) out.push('此 theme 不使用陰影，層次以底色（background／surface）與邊框區分。', '')
  out.push('| 層級 | CSS box-shadow | 使用時機 |', '| --- | --- | --- |', ...(['sm', 'md', 'lg'] as const).map((k) => `| ${k} | \`${md(theme.shadow[k])}\` | ${use[k]} |`))
  return out.join('\n')
}

function shapesSection(theme: Theme): string {
  const use = { sm: '小按鈕、核取方塊', md: '按鈕、輸入框、Alert、Tabs pills、圓角頭像', lg: '卡片、大按鈕', full: 'Badge、圓形頭像、單選按鈕、開關、進度條' }
  return ['## Shapes', '', '| Token | 圓角 | 使用時機 |', '| --- | --- | --- |', ...(['sm', 'md', 'lg', 'full'] as const).map((k) => `| \`rounded.${k}\` | ${px(theme.rounded[k])} | ${use[k]} |`)].join('\n')
}

interface Usage {
  keys: Set<string>
  files: Set<string>
  nodes: Set<string>
}

function componentsSection(usage: Map<string, Usage>): string {
  const out = ['## Components', '', '各元件的 token 見 YAML 前置的 `components`。HTML 檔中元件外層帶 `data-node`（元素名稱）與 `data-component`（元件類型）。', '']
  if (!usage.size) out.push('- （沒有使用任何元件）')
  for (const [type, u] of usage) {
    const files = [...u.files].map((f) => `\`@${f}\``).join('、')
    out.push(`- **${type}** → ${files} — ${[...u.keys].map((k) => `\`${k}\``).join('、')}；元素：${[...u.nodes].map(md).join('、')}`)
  }
  return out.join('\n')
}

function styleValue(v: StyleValue): string {
  return 'token' in v ? `\`${tokenPath(v.token)}\`` : `\`${md(v.raw)}\``
}

function describeNode(n: ComponentNode): string {
  const def = getComponent(n.component)
  const props: Props = resolveProps(def.props, n.props)
  const shown = def.props.filter((d) => d.kind === 'text' ? props[d.key] !== '' : props[d.key] !== d.default)
  const parts = shown.map((d) => `${d.key}: ${typeof props[d.key] === 'string' ? `「${md(String(props[d.key]))}」` : props[d.key]}`)
  const ov = Object.entries(n.overrides).filter(([, v]) => v !== undefined).map(([k, v]) => `${k} = ${typeof v === 'object' ? styleValue(v) : v}`)
  return `${md(n.name)}：${n.component}${parts.length ? `（${parts.join('；')}）` : ''}${ov.length ? `；override：${ov.join('、')}` : ''}`
}

function screenLines(nodes: readonly Node[], depth: number): string[] {
  const out: string[] = []
  const pad = '  '.repeat(depth)
  for (const n of readingOrder(nodes)) {
    if (n.kind === 'component') out.push(`${pad}- ${describeNode(n)}`)
    else out.push(`${pad}- **${md(n.name)}**（群組）`, ...screenLines(n.children, depth + 1))
  }
  return out
}

function screensSection(artboards: ExportedArtboard[]): string {
  const out = ['## Screens', '', '每個頁面 × 畫板的元素清單。text 類 props 一律列出（畫面上的文字內容），其他 props 只列與預設不同的值；override 是元素自己覆寫 theme 的樣式。']
  for (const { page, artboard, path } of artboards) {
    out.push('', `### ${md(page.name)} / ${md(artboard.name)}（${artboard.width}×${artboard.height}）`, '', `檔案：\`@${path}\``, '')
    const lines = screenLines(artboard.nodes, 0)
    out.push(...(lines.length ? lines : ['- （空白畫板）']))
  }
  return out.join('\n')
}

function collectComponents(artboards: ExportedArtboard[], theme: Theme) {
  const tokens = new Map<string, Tokens>()
  const usage = new Map<string, Usage>()
  for (const { artboard, path } of artboards) {
    for (const n of visibleNodes(artboard.nodes)) {
      if (n.kind !== 'component') continue
      const entries = componentTokens(n, theme)
      const u = usage.get(n.component) ?? { keys: new Set(), files: new Set(), nodes: new Set() }
      for (const [k, v] of Object.entries(entries)) {
        if (!tokens.has(k)) tokens.set(k, v)
        u.keys.add(k)
      }
      u.files.add(path)
      u.nodes.add(n.name)
      usage.set(n.component, u)
    }
  }
  return { tokens: new Map([...tokens].toSorted(([a], [b]) => a.localeCompare(b))), usage }
}

export function designMd(project: Project, theme: Theme, artboards: ExportedArtboard[]): string {
  const { tokens, usage } = collectComponents(artboards, theme)
  return [
    frontMatter(project, theme, tokens),
    '',
    `# ${md(project.name)}`,
    '',
    overview(project, theme),
    '',
    colorsSection(theme),
    '',
    typographySection(theme),
    '',
    layoutSection(theme, artboards),
    '',
    elevationSection(theme),
    '',
    shapesSection(theme),
    '',
    componentsSection(usage),
    '',
    screensSection(artboards),
    '',
  ].join('\n')
}

