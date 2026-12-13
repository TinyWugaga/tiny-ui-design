import { describe, expect, it } from 'vitest'
import { themeToCssVars } from './cssVars'
import { NEUTRAL_THEME } from './neutral'

describe('themeToCssVars', () => {
  it('maps the Neutral theme', () => {
    expect(themeToCssVars(NEUTRAL_THEME)).toMatchSnapshot()
  })

  it('derives the type scale from baseSize × scaleRatio^n, rounded', () => {
    const v = themeToCssVars(NEUTRAL_THEME)
    expect([v['--tui-text-sm'], v['--tui-text-base'], v['--tui-text-lg'], v['--tui-text-xl'], v['--tui-text-2xl']])
      .toEqual(['13px', '16px', '20px', '25px', '31px'])
  })

  it('scales spacing by density factor', () => {
    const at = (density: 'compact' | 'comfortable' | 'spacious') =>
      themeToCssVars({ ...NEUTRAL_THEME, spacing: { unit: 4, density } })
    expect(at('compact')['--tui-space-4']).toBe('12px')
    expect(at('comfortable')['--tui-space-4']).toBe('16px')
    expect(at('spacious')['--tui-space-4']).toBe('20px')
    expect(at('spacious')['--tui-space-8']).toBe('40px')
  })

  it('kebab-cases color keys', () => {
    expect(themeToCssVars(NEUTRAL_THEME)['--tui-color-primary-foreground']).toBe('#FAFAFA')
  })
})
