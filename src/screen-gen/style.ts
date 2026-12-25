import { z } from 'zod'
import type { Props } from '../components/types'
import { tokenToVar } from '../components/style'
import { COLOR_KEYS, type ColorKey, type ComponentType, type StyleOverrides, type Theme } from '../model'
import type { PixelSource } from '../theme-gen/palette'
import { hexToRgb, labDistance, rgbToHex, rgbToOklab } from '../theme-gen/color'

const role = z.enum(COLOR_KEYS).nullable().catch(null)
const size = z.number().min(0)

export const ShadowSchema = z.object({
  x: z.number(),
  y: z.number(),
  blur: size,
  spread: z.number(),
  color: z.enum(COLOR_KEYS),
  opacity: z.number().min(0).max(1),
})

/** Look shared by several elements, measured in image pixels. */
export const LookSchema = z.object({
  id: z.string(),
  radius: size,
  borderWidth: size,
  borderColor: role,
  shadow: ShadowSchema.nullable().catch(null),
  paddingX: size.nullable().catch(null),
})
export type Look = z.infer<typeof LookSchema>

export type RoleColors = Partial<Record<ColorKey, string>>

/** Components drawn as one box, so radius, border and shadow describe the whole element. */
const BOXES = new Set<ComponentType>(['Button', 'Input', 'Textarea', 'Select', 'Card', 'Badge'])
const FIELDS = new Set<ComponentType>(['Input', 'Textarea', 'Select'])

interface Defaults {
  background: ColorKey | null
  text: ColorKey | null
  borderWidth: number
  borderColor: ColorKey | null
  radius: keyof Theme['rounded']
  shadow: 'sm' | 'md' | null
}

/** What each component looks like without overrides; mirrors src/components/library/*.css. */
export function boxDefaults(component: ComponentType, props: Props): Defaults | null {
  const variant = String(props.variant)
  if (component === 'Button') {
    const background = ({ primary: 'primary', secondary: 'secondary', outline: 'background', destructive: 'danger' } as Record<string, ColorKey>)[variant] ?? null
    const text = background === null || variant === 'outline' ? 'text' : variant === 'secondary' ? 'secondaryForeground' : 'primaryForeground'
    return { background, text, borderWidth: 1, borderColor: variant === 'outline' ? 'border' : null, radius: props.size === 'sm' ? 'sm' : props.size === 'lg' ? 'lg' : 'md', shadow: null }
  }
  if (FIELDS.has(component)) return { background: 'background', text: 'text', borderWidth: 1, borderColor: 'border', radius: 'md', shadow: null }
  if (component === 'Card') {
    const elevated = variant === 'elevated'
    return { background: variant === 'outlined' ? 'background' : 'surface', text: 'text', borderWidth: elevated ? 0 : 1, borderColor: 'border', radius: 'lg', shadow: variant === 'outlined' ? null : elevated ? 'md' : 'sm' }
  }
  if (component === 'Badge') {
    const background = ({ default: 'primary', secondary: 'secondary' } as Record<string, ColorKey>)[variant] ?? null
    const text = variant === 'default' ? 'primaryForeground' : variant === 'secondary' ? 'secondaryForeground' : variant === 'outline' ? 'text' : null
    return { background, text, borderWidth: 1, borderColor: background ? null : 'border', radius: 'full', shadow: null }
  }
  return null
}

const half = (n: number) => Math.round(n * 2) / 2

/** A line that is visible in the image stays visible after scaling. */
const scaleBorder = (width: number, scale: number) => (width > 0 ? Math.max(0.5, half(width * scale)) : 0)

const shadowSize = (s: NonNullable<Look['shadow']>, scale: number) => [s.x, s.y, s.blur, s.spread].map((v) => `${half(v * scale)}px`).join(' ')

/** For an override: follows the colour role when the theme changes. */
function shadowOverride(s: NonNullable<Look['shadow']>, scale: number): string {
  const color = tokenToVar(`colors.${s.color}`)
  return `${shadowSize(s, scale)} ${s.opacity === 1 ? color : `color-mix(in srgb, ${color} ${Math.round(s.opacity * 100)}%, transparent)`}`
}

/** For a theme token: a concrete colour, as in the other themes. */
function shadowToken(s: NonNullable<Look['shadow']>, scale: number, theme: Theme): string {
  const alpha = Math.round(s.opacity * 255).toString(16).padStart(2, '0').toUpperCase()
  const color = theme.colors[s.color]
  return `${shadowSize(s, scale)} ${alpha === 'FF' || !hexToRgb(color) ? color : color + alpha}`
}

/** Overrides that make a component look like `look`, leaving out whatever the theme already gives it. */
export function lookOverrides(component: ComponentType, props: Props, look: Look, box: { width: number; height: number }, scale: number, theme: Theme): StyleOverrides {
  const base = boxDefaults(component, props)
  if (!base) return {}
  const out: StyleOverrides = {}

  const radius = Math.round(look.radius * scale)
  const near = (k: 'sm' | 'md' | 'lg') => Math.abs(theme.rounded[k] - radius) <= 0.5
  if (radius > 0 && radius >= Math.min(box.width, box.height) / 2 - 1) {
    if (base.radius !== 'full') out.radius = { token: 'rounded.full' }
  } else if (base.radius === 'full' || !near(base.radius)) {
    const token = (['md', 'lg', 'sm'] as const).find(near)
    out.radius = token ? { token: `rounded.${token}` } : { raw: `${radius}px` }
  }

  const border = scaleBorder(look.borderWidth, scale)
  if (border === 0) {
    if (base.borderWidth > 0 && base.borderColor) out.borderWidth = 0
  } else {
    if (border !== base.borderWidth) out.borderWidth = border
    const color = look.borderColor ?? 'border'
    if (color !== base.borderColor) out.borderColor = { token: `colors.${color}` }
  }

  const windowShadow = component === 'Card' && props.variant === 'window'
  if (look.shadow) {
    const css = shadowToken(look.shadow, scale, theme)
    const token = (['md', 'sm', 'lg'] as const).find((k) => theme.shadow[k] === css)
    if (!token) out.shadow = { raw: shadowOverride(look.shadow, scale) }
    else if (token !== base.shadow) out.shadow = { token: `shadow.${token}` }
  } else if (base.shadow && !windowShadow) out.shadow = { raw: 'none' }

  if (look.paddingX !== null && FIELDS.has(component)) out.paddingX = Math.round(look.paddingX * scale)
  return out
}

const MAX_FLAT_COLORS = 32
const MIN_FLAT_SHARE = 0.0005

/** The exact colours that fill the image's flat areas, most frequent first. Unlike the theme palette, near shades such as white on off-white stay apart. */
export function flatColors({ data }: PixelSource): string[] {
  const count = new Map<number, number>()
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3]! < 128) continue
    const rgb = (data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!
    count.set(rgb, (count.get(rgb) ?? 0) + 1)
  }
  const min = (data.length / 4) * MIN_FLAT_SHARE
  return [...count]
    .filter(([, n]) => n >= min)
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_FLAT_COLORS)
    .map(([c]) => rgbToHex([c >> 16, (c >> 8) & 255, c & 255]))
}

const SAME_COLOR = 0.05

/** Colours Claude reads off the image are a little off; `flat` holds the exact ones. */
function measured(hex: string, flat: string[]): string {
  const rgb = hexToRgb(hex)
  if (!rgb) return hex
  const lab = rgbToOklab(rgb)
  let best = rgbToHex(rgb)
  let min = SAME_COLOR
  for (const f of flat) {
    const d = labDistance(lab, rgbToOklab(hexToRgb(f)!))
    if (d < min) (min = d), (best = f)
  }
  return best
}

function mostCommon<T>(items: T[]): T | undefined {
  const count = new Map<T, number>()
  for (const i of items) count.set(i, (count.get(i) ?? 0) + 1)
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0]
}

/**
 * Aligns a theme generated from the same image with the screen: the theme analysis runs separately, so its colour roles can differ,
 * and it reads radii in image pixels, which are too large for a 2x screenshot.
 */
export function matchTheme(theme: Theme, draft: { colors: RoleColors; looks: Look[]; elements: { component: ComponentType; look: string | null }[] }, scale: number, flat: string[]): Theme {
  const colors = { ...theme.colors }
  for (const [k, hex] of Object.entries(draft.colors) as [ColorKey, string][]) colors[k] = measured(hex, flat)
  const looks = new Map(draft.looks.map((l) => [l.id, l]))
  const used = draft.elements.flatMap((e) => (BOXES.has(e.component) && looks.has(e.look ?? '') ? [{ component: e.component, look: looks.get(e.look!)! }] : []))
  const radiusOf = (match: (c: ComponentType) => boolean) => mostCommon(used.filter((u) => match(u.component)).map((u) => Math.round(u.look.radius * scale)))

  const r = theme.rounded
  const md = radiusOf((c) => c === 'Button' || FIELDS.has(c)) ?? Math.round(r.md * scale)
  const lg = radiusOf((c) => c === 'Card') ?? Math.max(md, Math.round(r.lg * scale))
  const next: Theme = { ...theme, colors, rounded: { sm: Math.min(md, Math.round(r.sm * scale)), md, lg, full: 9999 } }
  const shadow = mostCommon(used.flatMap((u) => (u.look.shadow ? [shadowToken(u.look.shadow, scale, next)] : [])))
  return shadow ? { ...next, shadow: { ...theme.shadow, md: shadow } } : next
}
