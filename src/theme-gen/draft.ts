import { z } from 'zod'
import { newId, ThemeSchema, type PaletteEntry, type Theme } from '../model'
import { NEUTRAL_THEME } from '../theme/neutral'
import { contrastRatio } from './color'

export const ThemeDraftSchema = ThemeSchema.omit({ id: true, source: true }).extend({
  name: z.string().min(1),
  rationale: z.object({ colors: z.string(), shape: z.string(), typography: z.string() }),
})
export type ThemeDraft = z.infer<typeof ThemeDraftSchema>

export const FALLBACK_RATIONALE = '未使用 AI，僅依色彩自動分配'

/** Rule-based colour assignment used when AI analysis is unavailable (SPEC-004「只取色降級」). */
export const MIN_ROLE_SHARE = 0.01

export function fallbackDraft(allEntries: PaletteEntry[], name = '圖片主題'): ThemeDraft {
  const significant = allEntries.filter((p) => p.share >= MIN_ROLE_SHARE)
  const palette = significant.length ? significant : allEntries
  const { id: _id, source: _source, ...base } = structuredClone(NEUTRAL_THEME)
  const colors = { ...base.colors }
  if (palette.length) {
    const byLight = [...palette].sort((a, b) => b.lightness - a.lightness)
    const byChroma = [...palette].sort((a, b) => b.chroma - a.chroma)
    const bg = byLight.find((p) => p.share >= 0.15)
    colors.background = bg?.hex ?? '#FFFFFF'
    const text = byLight.at(-1)!
    colors.text = text.hex
    const primary = byChroma[0]!
    colors.primary = primary.hex
    if (byChroma[1]) colors.secondary = byChroma[1].hex
    const bgL = bg?.lightness ?? 1
    const surface = palette
      .filter((p) => p.hex !== colors.background && p.lightness < bgL && p.lightness > text.lightness)
      .sort((a, b) => b.lightness - a.lightness)[0]
    if (surface) colors.surface = surface.hex
    colors.primaryForeground = bestForeground(colors.primary)
    colors.secondaryForeground = bestForeground(colors.secondary)
  }
  return { ...base, colors, name, rationale: { colors: FALLBACK_RATIONALE, shape: FALLBACK_RATIONALE, typography: FALLBACK_RATIONALE } }
}

function bestForeground(bg: string) {
  const white = contrastRatio('#FFFFFF', bg) ?? 0
  const black = contrastRatio('#0A0A0A', bg) ?? 0
  return white >= black ? '#FFFFFF' : '#0A0A0A'
}

export const MIN_CONTRAST = 4.5

export interface ContrastWarning {
  pair: [keyof Theme['colors'], keyof Theme['colors']]
  ratio: number
}

export function contrastWarnings(colors: Theme['colors']): ContrastWarning[] {
  const pairs: ContrastWarning['pair'][] = [['text', 'background'], ['primaryForeground', 'primary']]
  return pairs.flatMap((pair) => {
    const ratio = contrastRatio(colors[pair[0]], colors[pair[1]])
    return ratio !== null && ratio < MIN_CONTRAST ? [{ pair, ratio: Math.round(ratio * 100) / 100 }] : []
  })
}

export function draftToTheme(d: ThemeDraft): Theme {
  const { rationale: _r, ...rest } = d
  return { ...rest, id: newId(), source: 'image' }
}
