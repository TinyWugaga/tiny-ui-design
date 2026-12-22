import { describe, expect, it } from 'vitest'
import { COMPONENTS } from '../components/registry'
import { SUNSET_TEST_THEME as theme } from '../theme/testTheme'
import { componentHtml, detailTarget, previewProps, tokenRows, tuneToOverrides, type TokenRow } from './detail'

describe('tuneToOverrides', () => {
  it('is empty without tuning', () => {
    expect(tuneToOverrides({})).toEqual({})
  })

  it('maps swatch, shadow preset and radius to the same values as the canvas quick style', () => {
    expect(tuneToOverrides({ background: 'primary', shadow: 'hard4', radius: 12 })).toEqual({
      background: { token: 'colors.primary' },
      shadow: { raw: '4px 4px 0 var(--tui-color-primary)' },
      radius: { raw: '12px' },
    })
    expect(tuneToOverrides({ shadow: 'soft' })).toEqual({ shadow: { token: 'shadow.md' } })
    expect(tuneToOverrides({ shadow: 'none', radius: 0 })).toEqual({ shadow: { raw: 'none' }, radius: { raw: '0px' } })
  })
})

describe('previewProps', () => {
  it('only carries the chosen variant and state', () => {
    expect(previewProps(undefined, undefined)).toEqual({})
    expect(previewProps('outlined', undefined)).toEqual({ variant: 'outlined' })
    expect(previewProps('primary', 'hover')).toEqual({ variant: 'primary', state: 'hover' })
  })
})

describe('tokenRows', () => {
  const row = (rows: TokenRow[], label: string) => rows.find((r) => r.label === label)

  it('lists the tokens the component variant actually uses, as in DESIGN.md', () => {
    const { group, rows } = tokenRows(theme, 'Card', { variant: 'default' }, {})
    expect(group).toBe('card-default')
    expect(row(rows, '底色')).toEqual({ label: '底色', path: 'colors.surface', value: theme.colors.surface, overridden: false })
    expect(row(rows, '文字色')).toEqual({ label: '文字色', path: 'colors.text', value: theme.colors.text, overridden: false })
    expect(row(rows, '圓角')).toEqual({ label: '圓角', path: 'rounded.lg', value: `${theme.rounded.lg}px`, overridden: false })
    expect(row(rows, '內距')).toMatchObject({ path: null, overridden: false })
    expect(row(rows, '字型')).toEqual({ label: '字型', path: 'typography.fontFamily', value: '圓體', overridden: false })
    expect(row(rows, '陰影')).toBeUndefined()
  })

  it('follows the variant', () => {
    expect(tokenRows(theme, 'Card', { variant: 'outlined' }, {}).rows[0]).toMatchObject({ label: '底色', path: 'colors.background' })
    expect(tokenRows(theme, 'Card', { variant: 'window' }, {}).group).toBe('card-window')
    expect(row(tokenRows(theme, 'Badge', { variant: 'default' }, {}).rows, '圓角')).toMatchObject({ path: 'rounded.full' })
    expect(row(tokenRows(theme, 'Badge', { variant: 'success' }, {}).rows, '底色')).toMatchObject({ path: null, value: expect.stringMatching(/^#[0-9A-F]{6}$/i) })
  })

  it('resolves typography levels to a size', () => {
    expect(row(tokenRows(theme, 'Button', { variant: 'primary' }, {}).rows, '字級')).toMatchObject({ path: 'typography.label', value: expect.stringMatching(/^\d+px · \d+$/) })
  })

  it('shows the tuned value, marks it overridden and adds rows for tuned properties the component has no token for', () => {
    const { rows } = tokenRows(theme, 'Card', { variant: 'default' }, tuneToOverrides({ background: 'primary', shadow: 'hard2', radius: 4 }))
    expect(row(rows, '底色')).toEqual({ label: '底色', path: 'colors.surface', value: theme.colors.primary, overridden: true })
    expect(row(rows, '圓角')).toEqual({ label: '圓角', path: 'rounded.lg', value: '4px', overridden: true })
    expect(row(rows, '文字色')!.overridden).toBe(false)
    expect(row(rows, '陰影')).toEqual({ label: '陰影', path: null, value: '2px 2px 0 var(--tui-color-primary)', overridden: true })
  })
})

describe('componentHtml', () => {
  it('renders only the component markup with tui- classes, props and overrides', () => {
    const html = componentHtml(COMPONENTS.Card, { variant: 'outlined' }, tuneToOverrides({ shadow: 'hard4' }))
    expect(html.startsWith('<div class="tui-c tui-surface tui-card tui-card--outlined"')).toBe(true)
    expect(html).toContain('--tui-c-shadow:4px 4px 0 var(--tui-color-primary)')
    expect(html).not.toContain('retro')
  })
})

describe('detailTarget', () => {
  it('accepts a known component type', () => {
    expect(detailTarget('p1', 'Card')).toEqual({ type: 'Card' })
  })

  it('redirects an unknown type back to the project library', () => {
    expect(detailTarget('p 1', 'Nope')).toEqual({ redirect: '#/p/p%201/library' })
    expect(detailTarget('p1', 'card')).toEqual({ redirect: '#/p/p1/library' })
  })
})
