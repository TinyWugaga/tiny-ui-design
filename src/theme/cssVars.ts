import { COLOR_KEYS, FONT_STACKS, type Theme } from '../model'

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)

export const TEXT_STEPS = { sm: -1, base: 0, lg: 1, xl: 2, '2xl': 3 } as const
export const DENSITY_FACTOR = { compact: 0.75, comfortable: 1, spacious: 1.25 } as const
export const SPACE_STEPS = 8

export function themeToCssVars(theme: Theme): Record<string, string> {
  const vars: Record<string, string> = {}
  for (const k of COLOR_KEYS) vars[`--tui-color-${kebab(k)}`] = theme.colors[k]
  for (const [k, v] of Object.entries(theme.rounded)) vars[`--tui-radius-${k}`] = `${v}px`
  for (const [k, v] of Object.entries(theme.shadow)) vars[`--tui-shadow-${k}`] = v

  const t = theme.typography
  vars['--tui-font-family'] = FONT_STACKS[t.fontFamily]
  vars['--tui-font-family-heading'] = FONT_STACKS[t.headingFontFamily]
  vars['--tui-font-weight-regular'] = String(t.weightRegular)
  vars['--tui-font-weight-bold'] = String(t.weightBold)
  for (const [k, n] of Object.entries(TEXT_STEPS)) {
    vars[`--tui-text-${k}`] = `${Math.round(t.baseSize * t.scaleRatio ** n)}px`
  }

  const step = theme.spacing.unit * DENSITY_FACTOR[theme.spacing.density]
  for (let n = 1; n <= SPACE_STEPS; n++) vars[`--tui-space-${n}`] = `${Math.round(step * n)}px`
  return vars
}
