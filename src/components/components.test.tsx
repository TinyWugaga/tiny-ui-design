import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { StyleOverrides } from '../model'
import { COMPONENTS } from './registry'
import { overridesToVars, styleValueToCss } from './style'
import type { ComponentDef, PropDef } from './types'

const defs = Object.values(COMPONENTS) as ComponentDef[]
const render = (def: ComponentDef, props = {}, overrides: StyleOverrides = {}) =>
  renderToStaticMarkup(<def.Render props={props} overrides={overrides} />)

const selectOptions = (def: ComponentDef, key: string) =>
  (def.props.find((p) => p.key === key && p.kind === 'select') as Extract<PropDef, { kind: 'select' }> | undefined)?.options ?? []

function combos(def: ComponentDef): Record<string, string>[] {
  const keys = ['variant', 'size', 'state', 'shape'].filter((k) => selectOptions(def, k).length)
  return keys.reduce<Record<string, string>[]>(
    (acc, k) => acc.flatMap((c) => selectOptions(def, k).map((o) => ({ ...c, [k]: o }))),
    [{}],
  )
}

describe.each(defs.map((d) => [d.type, d] as const))('%s', (_type, def) => {
  it('renders with PropDef defaults', () => {
    expect(render(def)).toMatchSnapshot()
  })

  it('renders every variant × size × state without events or scripts', () => {
    for (const c of combos(def)) {
      const html = render(def, c)
      expect(html).not.toMatch(/\son[a-z]+=/i)
      expect(html).not.toMatch(/<script/i)
      for (const v of Object.values(c)) if (v !== 'default') expect(html).toContain(v)
    }
  })

  it('falls back to defaults for invalid prop values', () => {
    expect(render(def, { variant: 'nope', size: 42, state: 'weird' })).toBe(render(def))
  })

  it('maps overrides onto component-level CSS variables', () => {
    const html = render(def, {}, {
      background: { token: 'colors.danger' },
      textColor: { raw: '#123456' },
      borderColor: { token: 'colors.border' },
      borderWidth: 2,
      borderStyle: 'dashed',
      radius: { token: 'rounded.full' },
      shadow: { token: 'shadow.lg' },
      paddingX: 10,
      paddingY: 6,
      fontSize: 18,
    })
    for (const s of ['--tui-c-bg:var(--tui-color-danger)', '--tui-c-fg:#123456', '--tui-c-border-color:var(--tui-color-border)',
      '--tui-c-border-width:2px', '--tui-c-border-style:dashed', '--tui-c-radius:var(--tui-radius-full)',
      '--tui-c-shadow:var(--tui-shadow-lg)', '--tui-c-px:10px', '--tui-c-py:6px', '--tui-c-font-size:18px']) {
      expect(html).toContain(s)
    }
  })
})

describe('style helpers', () => {
  it('converts StyleValue', () => {
    expect(styleValueToCss({ token: 'colors.primaryForeground' })).toBe('var(--tui-color-primary-foreground)')
    expect(styleValueToCss({ token: 'rounded.md' })).toBe('var(--tui-radius-md)')
    expect(styleValueToCss({ token: 'shadow.sm' })).toBe('var(--tui-shadow-sm)')
    expect(styleValueToCss({ raw: '#ff0000' })).toBe('#ff0000')
  })

  it('emits nothing for empty overrides', () => {
    expect(overridesToVars({})).toEqual({})
  })
})

describe('component CSS has no hard-coded design values', () => {
  const dir = join(__dirname, 'library')
  const files = readdirSync(dir).filter((f) => f.endsWith('.css'))
  const COLOR_LITERAL = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(|\b(?:white|black|red|green|blue|gray|grey|orange|yellow|purple|pink)\b/i
  const LENGTH = /\d*\.?\d+(?:px|rem|em)\b/

  it.each(files)('%s', (file) => {
    const css = readFileSync(join(dir, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    const problems: string[] = []
    for (const m of css.matchAll(/([\w-]+)\s*:\s*([^;{}]+);/g)) {
      const [, prop, value] = m as unknown as [string, string, string]
      if (COLOR_LITERAL.test(value)) problems.push(`${prop}: ${value.trim()} (color literal)`)
      if (/radius|shadow/i.test(prop) && LENGTH.test(value)) problems.push(`${prop}: ${value.trim()} (hard-coded radius/shadow)`)
    }
    expect(problems).toEqual([])
  })
})

describe('Card window variant and actions', () => {
  const card = COMPONENTS.Card as ComponentDef

  it.each([
    ['window with controls', { variant: 'window' }],
    ['window without controls', { variant: 'window', showControls: false }],
    ['window with actions', { variant: 'window', actions: '略過, 套用' }],
    ['outlined with actions', { variant: 'outlined', actions: 'Cancel, Save' }],
  ])('%s', (_name, props) => {
    expect(render(card, props)).toMatchSnapshot()
  })

  it('shows title-bar controls only on window and only when showControls is on', () => {
    expect(render(card, { variant: 'window' })).toContain('tui-card__controls')
    expect(render(card, { variant: 'window', showControls: false })).not.toContain('tui-card__controls')
    expect(render(card, { variant: 'default', showControls: true })).not.toContain('tui-card__controls')
    expect(render(card, { variant: 'default' })).not.toContain('tui-card__chrome')
  })

  it('renders actions as sm outline buttons with the last one primary', () => {
    const html = render(card, { variant: 'window', actions: ' 略過 , , 套用 ' })
    const buttons = [...html.matchAll(/<button[^>]*class="([^"]+)"[^>]*>.*?<\/button>/g)].map((m) => m[1])
    expect(buttons).toHaveLength(2)
    expect(buttons[0]).toContain('tui-button--outline')
    expect(buttons[1]).toContain('tui-button--primary')
    for (const b of buttons) expect(b).toContain('tui-button--sm')
    expect(html).toMatch(/略過[\s\S]*套用/)
  })

  it('omits the actions row when actions is blank', () => {
    expect(render(card, { variant: 'window', actions: ' , ' })).not.toContain('tui-card__actions')
    expect(render(card)).not.toContain('tui-card__actions')
  })
})

describe('Progress', () => {
  const progress = COMPONENTS.Progress as ComponentDef
  const fillWidth = (html: string) => html.match(/tui-progress__fill"[^>]*style="width:([^"]+)"/)?.[1]

  it.each([
    ['default', {}],
    ['success at 100', { variant: 'success', value: 100 }],
    ['warning without value', { variant: 'warning', showValue: false }],
    ['danger without label', { variant: 'danger', label: '' }],
  ])('%s', (_name, props) => {
    expect(render(progress, props)).toMatchSnapshot()
  })

  it.each([
    [150, '100%'],
    [-20, '0%'],
    [42, '42%'],
  ])('clamps value %d to %s', (value, pct) => {
    const html = render(progress, { value })
    expect(fillWidth(html)).toBe(pct)
    expect(html).toContain(`<span class="tui-progress__value">${pct}</span>`)
  })

  it('hides the percentage when showValue is off and the whole header when label is empty', () => {
    expect(render(progress, { showValue: false })).not.toContain('tui-progress__value')
    expect(render(progress, { showValue: false })).toContain('tui-progress__label')
    expect(render(progress, { label: '' })).not.toContain('tui-progress__header')
  })

  it('declares value as a number field limited to 0–100', () => {
    expect(progress.props.find((p) => p.key === 'value')).toMatchObject({ kind: 'number', min: 0, max: 100, default: 60 })
    expect(progress.category).toBe('feedback')
    expect(progress.defaultSize).toEqual({ width: 240, height: 40 })
  })
})

describe('Navbar', () => {
  const navbar = COMPONENTS.Navbar as ComponentDef
  const current = (html: string) => [...html.matchAll(/<a class="tui-navbar__link[^"]*"([^>]*)>([^<]*)<\/a>/g)].filter((m) => m[1]!.includes('aria-current="page"')).map((m) => m[2])

  it.each([
    ['default', {}],
    ['filled', { variant: 'filled' }],
    ['without cta', { cta: '' }],
    ['activeIndex out of range', { activeIndex: 9 }],
  ])('%s', (_name, props) => {
    expect(render(navbar, props)).toMatchSnapshot()
  })

  it('marks only the link at activeIndex as the current page', () => {
    expect(current(render(navbar))).toEqual(['Home'])
    expect(current(render(navbar, { activeIndex: 2 }))).toEqual(['About'])
    expect(current(render(navbar, { activeIndex: 4 }))).toEqual([])
  })

  it('renders the CTA as a small primary button, secondary on filled, and drops it when empty', () => {
    expect(render(navbar)).toMatch(/tui-button tui-button--primary tui-button--sm[^>]*><span[^>]*>Get started</)
    expect(render(navbar, { variant: 'filled' })).toContain('tui-button--secondary tui-button--sm')
    expect(render(navbar, { cta: '' })).not.toContain('tui-button')
    expect(render(navbar, { cta: '  ' })).not.toContain('tui-button')
  })

  it('splits links on commas and skips blanks', () => {
    const html = render(navbar, { links: 'A, , B,' })
    expect(html.match(/tui-navbar__link"/g)).toHaveLength(2)
  })

  it('declares its props, category and size', () => {
    expect(navbar.props.find((p) => p.key === 'activeIndex')).toMatchObject({ kind: 'number', min: 0, default: 0 })
    expect(navbar.props.find((p) => p.key === 'variant')).toMatchObject({ options: ['default', 'filled'], default: 'default' })
    expect(navbar.category).toBe('navigation')
    expect(navbar.defaultSize).toEqual({ width: 640, height: 56 })
  })
})

describe('Text', () => {
  const text = COMPONENTS.Text as ComponentDef

  it.each([['h1', 'h1'], ['h3', 'h3'], ['body', 'p'], ['label', 'p']])('renders %s as <%s>', (variant, tag) => {
    expect(render(text, { variant, text: 'Hi' })).toMatch(new RegExp(`^<${tag} .*>Hi</${tag}>$`))
  })
})
