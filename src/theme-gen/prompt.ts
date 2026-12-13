import { z } from 'zod'
import { COLOR_KEYS, FONT_STACKS, type FontStackId, type PaletteEntry } from '../model'

const HEX = z.string().regex(/^#[0-9A-Fa-f]{6}$/)
const FONT_IDS = Object.keys(FONT_STACKS) as [FontStackId, ...FontStackId[]]
const px = z.number().min(0).max(64)

/** The shape Claude is asked to return; `rounded.full` is added afterwards (it is a constant). */
export const ThemeDraftAiSchema = z.object({
  name: z.string(),
  colors: z.object(Object.fromEntries(COLOR_KEYS.map((k) => [k, HEX])) as Record<(typeof COLOR_KEYS)[number], typeof HEX>),
  rounded: z.object({ sm: px, md: px, lg: px }),
  shadow: z.object({ sm: z.string(), md: z.string(), lg: z.string() }),
  typography: z.object({
    fontFamily: z.enum(FONT_IDS),
    headingFontFamily: z.enum(FONT_IDS),
    baseSize: z.number().min(12).max(20),
    scaleRatio: z.number().min(1.05).max(1.6),
    weightRegular: z.literal([300, 400, 500]),
    weightBold: z.literal([500, 600, 700, 800]),
  }),
  spacing: z.object({ unit: z.literal([4, 8]), density: z.enum(['compact', 'comfortable', 'spacious']) }),
  rationale: z.object({ colors: z.string(), shape: z.string(), typography: z.string() }),
})

export function aiJsonSchema(): Record<string, unknown> {
  const { $schema: _s, ...schema } = z.toJSONSchema(ThemeDraftAiSchema) as Record<string, unknown>
  return schema
}

/** Adds constants the AI schema leaves out so the result can be validated as a ThemeDraft. */
export function fromAiOutput(raw: unknown): unknown {
  if (typeof raw !== 'object' || raw === null) return raw
  const r = raw as { rounded?: unknown }
  return typeof r.rounded === 'object' && r.rounded !== null ? { ...raw, rounded: { ...r.rounded, full: 9999 } } : raw
}

const FONT_HINTS: Record<FontStackId, string> = {
  'system-sans': '系統預設無襯線，中性',
  humanist: '人文無襯線（如 Segoe、Frutiger），溫和',
  geometric: '幾何無襯線（如 Futura、Avenir），俐落',
  grotesque: 'Grotesque（如 Helvetica、Inter），現代',
  serif: '襯線（如 Georgia），典雅',
  slab: '粗襯線（如 Rockwell），厚重',
  mono: '等寬，技術感',
  rounded: '圓體，親切可愛',
}

export function buildPrompt(palette: PaletteEntry[], imageCount: number): string {
  const swatches = palette.map((p) => `- ${p.hex}（佔比 ${(p.share * 100).toFixed(1)}%）`).join('\n')
  const fonts = (Object.keys(FONT_HINTS) as FontStackId[]).map((k) => `- ${k}：${FONT_HINTS[k]}`).join('\n')
  return `你是 UI 設計系統分析師。根據${imageCount > 1 ? ` ${imageCount} 張` : ''}參考圖的視覺風格，產生一組可套用到按鈕、輸入框、卡片等元件的 UI theme token。

從參考圖取出的候選色票（依佔比排序）：
${swatches || '（無）'}

規則：
- 色彩角色優先從候選色票挑選；primary 用圖中最主要的強調色（例如主要按鈕的顏色）。
- *Foreground 是放在對應底色上的文字色，可用接近白或黑的顏色，確保對比至少 4.5:1；text 與 background 也要至少 4.5:1。
- success／warning／danger／info 若圖中沒有，選與整體色調協調的顏色。
- rounded 依圖中按鈕、輸入框、卡片的轉角估計（px）。
- shadow 用 CSS box-shadow 字串；圖中幾乎沒有陰影就三個都寫 "none"，柔和或明顯則依圖調整。
- typography.fontFamily／headingFontFamily 從下列字型氣質選最接近的：
${fonts}
- spacing.density 依留白多寡判斷：compact、comfortable、spacious。
- name 取一個簡短的 theme 名稱。
- rationale 用繁體中文，colors、shape、typography 各 1～2 句，說明判斷依據。
只輸出符合 schema 的結果。`
}
