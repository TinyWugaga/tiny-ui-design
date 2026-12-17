import { z } from 'zod'

export const IdSchema = z.string().min(1)
export type Id = z.infer<typeof IdSchema>

export const FONT_STACKS = {
  'system-sans': 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans TC", sans-serif',
  humanist: 'Seravek, "Gill Sans Nova", Ubuntu, Calibri, "DejaVu Sans", source-sans-pro, sans-serif',
  geometric: 'Avenir, Montserrat, Corbel, "URW Gothic", source-sans-pro, sans-serif',
  grotesque: '"Helvetica Neue", Helvetica, Inter, Arial, "Noto Sans TC", sans-serif',
  serif: 'Charter, "Bitstream Charter", "Sitka Text", Cambria, "Noto Serif TC", serif',
  slab: 'Rockwell, "Rockwell Nova", "Roboto Slab", "DejaVu Serif", "Sitka Small", serif',
  mono: 'ui-monospace, "Cascadia Code", "Source Code Pro", Menlo, Consolas, "DejaVu Sans Mono", monospace',
  rounded: 'ui-rounded, "Hiragino Maru Gothic ProN", Quicksand, Comfortaa, Manjari, "Arial Rounded MT", sans-serif',
} as const
export type FontStackId = keyof typeof FONT_STACKS
export const FontStackIdSchema = z.enum(Object.keys(FONT_STACKS) as [FontStackId, ...FontStackId[]])

export const COLOR_KEYS = [
  'primary', 'primaryForeground', 'secondary', 'secondaryForeground',
  'background', 'surface', 'text', 'textMuted', 'border',
  'success', 'warning', 'danger', 'info',
] as const
export type ColorKey = (typeof COLOR_KEYS)[number]

const ColorSchema = z.string().min(1)

export const ThemeSchema = z.object({
  id: IdSchema,
  name: z.string().min(1),
  source: z.enum(['preset', 'image', 'import']),
  colors: z.object(Object.fromEntries(COLOR_KEYS.map((k) => [k, ColorSchema])) as Record<ColorKey, typeof ColorSchema>),
  rounded: z.object({
    sm: z.number().min(0),
    md: z.number().min(0),
    lg: z.number().min(0),
    full: z.literal(9999),
  }),
  shadow: z.object({ sm: z.string(), md: z.string(), lg: z.string() }),
  typography: z.object({
    fontFamily: FontStackIdSchema,
    headingFontFamily: FontStackIdSchema,
    baseSize: z.number().positive(),
    scaleRatio: z.number().min(1),
    weightRegular: z.number().int().min(100).max(900),
    weightBold: z.number().int().min(100).max(900),
  }),
  spacing: z.object({
    unit: z.number().positive(),
    density: z.enum(['compact', 'comfortable', 'spacious']),
  }),  rationale: z.object({ colors: z.string(), shape: z.string(), typography: z.string() }).optional(),
})
export type Theme = z.infer<typeof ThemeSchema>

export const TOKEN_PATHS = [
  ...COLOR_KEYS.map((k) => `colors.${k}` as const),
  'rounded.sm', 'rounded.md', 'rounded.lg', 'rounded.full',
  'shadow.sm', 'shadow.md', 'shadow.lg',
] as const
export type TokenPath = (typeof TOKEN_PATHS)[number]
export const TokenPathSchema = z.enum(TOKEN_PATHS as unknown as [TokenPath, ...TokenPath[]])

export interface PaletteEntry {
  hex: string
  share: number
  lightness: number
  chroma: number
}
