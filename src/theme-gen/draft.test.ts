import { describe, expect, it } from 'vitest'
import type { PaletteEntry } from '../model'
import { ThemeSchema } from '../model'
import { contrastWarnings, draftToTheme, fallbackDraft, ThemeDraftSchema } from './draft'

const pal = (hex: string, share: number, lightness: number, chroma: number): PaletteEntry => ({ hex, share, lightness, chroma })

describe('fallbackDraft', () => {
  const palette = [pal('#FAFAF9', 0.55, 0.98, 0.002), pal('#1C1917', 0.15, 0.22, 0.006), pal('#E7E5E4', 0.12, 0.92, 0.004), pal('#EA580C', 0.1, 0.65, 0.19), pal('#0EA5E9', 0.08, 0.68, 0.14)]

  it('assigns roles by lightness and chroma', () => {
    const d = fallbackDraft(palette)
    expect(d.colors).toMatchObject({ background: '#FAFAF9', text: '#1C1917', primary: '#EA580C', secondary: '#0EA5E9', surface: '#E7E5E4' })
    expect(ThemeDraftSchema.safeParse(d).success).toBe(true)
  })

  it('uses the lightest colour covering ≥15% as background, or white when none does', () => {
    expect(fallbackDraft([pal('#0A0A0A', 0.7, 0.15, 0), pal('#FFFFFF', 0.05, 1, 0)]).colors.background).toBe('#0A0A0A')
    const scattered = Array.from({ length: 8 }, (_, i) => pal(`#00000${i}`, 0.125, i / 10, 0))
    expect(fallbackDraft(scattered).colors.background).toBe('#FFFFFF')
  })

  it('ignores anti-aliasing noise below 1% share when picking roles', () => {
    expect(fallbackDraft([...palette, pal('#FF00FF', 0.001, 0.7, 0.32)]).colors.primary).toBe('#EA580C')
  })

  it('converts to a valid image theme', () => {
    const t = draftToTheme(fallbackDraft(palette))
    expect(t.source).toBe('image')
    expect(ThemeSchema.safeParse(t).success).toBe(true)
  })
})

describe('contrastWarnings', () => {
  it('flags pairs below 4.5:1', () => {
    const d = fallbackDraft([])
    expect(contrastWarnings(d.colors)).toEqual([])
    const w = contrastWarnings({ ...d.colors, text: '#999999', primaryForeground: '#EEEEEE', primary: '#FFFFFF' })
    expect(w.map((x) => x.pair.join('/'))).toEqual(['text/background', 'primaryForeground/primary'])
  })
})

describe('AI output', async () => {
  const { aiJsonSchema, buildPrompt, fromAiOutput } = await import('./prompt')
  const fixture = (await import('../../bridge/fixtures/claude-success.json')).default as { structured_output: unknown }

  it('accepts the recorded CLI structured_output after adding constants', () => {
    expect(ThemeDraftSchema.safeParse(fromAiOutput(fixture.structured_output)).success).toBe(true)
  })

  it('produces a JSON Schema without $schema that requires every top-level key', () => {
    const s = aiJsonSchema() as { $schema?: string; required: string[]; additionalProperties: boolean }
    expect(s.$schema).toBeUndefined()
    expect(s.required).toEqual(['name', 'colors', 'rounded', 'shadow', 'typography', 'spacing', 'rationale'])
    expect(s.additionalProperties).toBe(false)
  })

  it('embeds the palette in the prompt', () => {
    const p = buildPrompt([{ hex: '#533AFD', share: 0.12, lightness: 0.5, chroma: 0.2 }], 2)
    expect(p).toContain('#533AFD（佔比 12.0%）')
    expect(p).toContain('2 張')
  })
})
