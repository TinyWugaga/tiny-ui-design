import type { CSSProperties } from 'react'
import type { StyleOverrides, StyleValue, TokenPath } from '../model'

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)

export function tokenToVar(path: TokenPath): string {
  const [group, key] = path.split('.') as [string, string]
  const prefix = group === 'colors' ? 'color' : group === 'rounded' ? 'radius' : 'shadow'
  return `var(--tui-${prefix}-${kebab(key)})`
}

export function styleValueToCss(v: StyleValue): string {
  return 'token' in v ? tokenToVar(v.token) : v.raw
}

const px = (n: number) => `${n}px`

export function overridesToVars(o: StyleOverrides): CSSProperties {
  const vars: Record<string, string> = {}
  if (o.background) vars['--tui-c-bg'] = styleValueToCss(o.background)
  if (o.textColor) vars['--tui-c-fg'] = styleValueToCss(o.textColor)
  if (o.borderColor) vars['--tui-c-border-color'] = styleValueToCss(o.borderColor)
  if (o.borderWidth !== undefined) vars['--tui-c-border-width'] = px(o.borderWidth)
  if (o.borderStyle) vars['--tui-c-border-style'] = o.borderStyle
  if (o.radius) vars['--tui-c-radius'] = styleValueToCss(o.radius)
  if (o.shadow) vars['--tui-c-shadow'] = styleValueToCss(o.shadow)
  if (o.paddingX !== undefined) vars['--tui-c-px'] = px(o.paddingX)
  if (o.paddingY !== undefined) vars['--tui-c-py'] = px(o.paddingY)
  if (o.fontSize !== undefined) vars['--tui-c-font-size'] = px(o.fontSize)
  return vars as CSSProperties
}
