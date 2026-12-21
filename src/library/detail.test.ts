import { describe, expect, it } from 'vitest'
import { COMPONENTS } from '../components/registry'
import { SUNSET_TEST_THEME as theme } from '../theme/testTheme'
import { componentHtml, detailTarget, previewProps, tokenRows, tuneToOverrides } from './detail'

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
  it('lists the theme tokens with resolved values', () => {
    expect(tokenRows(theme, {})).toEqual([
      { label: '底色', path: 'colors.surface', value: '#FFFFFF', overridden: false },
      { label: '邊框色', path: 'colors.border', value: '#EBCDB8', overridden: false },
      { label: '圓角', path: 'rounded.md', value: '14px', overridden: false },
      { label: '陰影', path: 'shadow.md', value: '0 6px 16px rgba(91, 42, 23, 0.16)', overridden: false },
      { label: '字型', path: 'typography.fontFamily', value: '圓體', overridden: false },
    ])
  })

  it('shows the tuned value and marks it overridden', () => {
    const rows = tokenRows(theme, tuneToOverrides({ background: 'primary', shadow: 'hard2', radius: 4 }))
    expect(rows[0]).toEqual({ label: '底色', path: 'colors.surface', value: '#E4572E', overridden: true })
    expect(rows[1]!.overridden).toBe(false)
    expect(rows[2]).toEqual({ label: '圓角', path: 'rounded.md', value: '4px', overridden: true })
    expect(rows[3]).toEqual({ label: '陰影', path: 'shadow.md', value: '2px 2px 0 var(--tui-color-primary)', overridden: true })
    expect(rows[4]!.overridden).toBe(false)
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
