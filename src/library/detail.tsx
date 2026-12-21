import { renderToStaticMarkup } from 'react-dom/server'
import type { ComponentDef, Props } from '../components/types'
import { FONT_LABELS } from '../editor/panels/ThemePanel'
import { SHADOW_PRESETS } from '../editor/quickStyle'
import { COMPONENT_TYPES, type ColorKey, type ComponentType, type StyleOverrides, type StyleValue, type Theme, type TokenPath } from '../model'

export interface Tune {
  background?: ColorKey
  shadow?: string
  radius?: number
}

export function tuneToOverrides(t: Tune): StyleOverrides {
  const o: StyleOverrides = {}
  if (t.background) o.background = { token: `colors.${t.background}` }
  const shadow = SHADOW_PRESETS.find((p) => p.id === t.shadow)
  if (shadow) o.shadow = shadow.value
  if (t.radius !== undefined) o.radius = { raw: `${t.radius}px` }
  return o
}

export function previewProps(variant: string | undefined, state: string | undefined): Props {
  return { ...(variant && { variant }), ...(state && { state }) }
}

export interface TokenRow {
  label: string
  path: string
  value: string
  overridden: boolean
}

function resolveToken(theme: Theme, path: TokenPath): string {
  const [group, key] = path.split('.') as [string, string]
  if (group === 'colors') return theme.colors[key as ColorKey]
  if (group === 'rounded') return `${theme.rounded[key as keyof Theme['rounded']]}px`
  return theme.shadow[key as keyof Theme['shadow']]
}

const resolveValue = (theme: Theme, v: StyleValue) => ('token' in v ? resolveToken(theme, v.token) : v.raw)

const TOKEN_ROWS: { label: string; path: TokenPath; override: 'background' | 'borderColor' | 'radius' | 'shadow' }[] = [
  { label: '底色', path: 'colors.surface', override: 'background' },
  { label: '邊框色', path: 'colors.border', override: 'borderColor' },
  { label: '圓角', path: 'rounded.md', override: 'radius' },
  { label: '陰影', path: 'shadow.md', override: 'shadow' },
]

export function tokenRows(theme: Theme, overrides: StyleOverrides): TokenRow[] {
  return [
    ...TOKEN_ROWS.map(({ label, path, override }) => {
      const o = overrides[override]
      return { label, path, value: o ? resolveValue(theme, o) : resolveToken(theme, path), overridden: !!o }
    }),
    { label: '字型', path: 'typography.fontFamily', value: FONT_LABELS[theme.typography.fontFamily], overridden: false },
  ]
}

export function componentHtml(def: ComponentDef, props: Props, overrides: StyleOverrides): string {
  return renderToStaticMarkup(<def.Render props={props} overrides={overrides} />)
}

export const libraryHash = (projectId: string) => `#/p/${encodeURIComponent(projectId)}/library`

export function detailTarget(projectId: string, type: string): { type: ComponentType } | { redirect: string } {
  return (COMPONENT_TYPES as readonly string[]).includes(type) ? { type: type as ComponentType } : { redirect: libraryHash(projectId) }
}

export const DESCRIPTIONS: Record<ComponentType, string> = {
  Button: '觸發動作的主要互動元件，支援多種樣式、尺寸與狀態。',
  Input: '單行文字輸入欄位，可搭配標籤與提示文字。',
  Textarea: '多行文字輸入欄位，適合較長的內容。',
  Select: '從預先定義的選項中挑選一個值。',
  Checkbox: '勾選或取消單一選項，可用於多選清單。',
  Radio: '在一組互斥選項中選擇其一。',
  Switch: '即時切換開關狀態的設定控制。',
  Card: '承載標題與內容的容器，用來分組相關資訊；window 樣式帶標題列與底部按鈕列。',
  Badge: '標示狀態、分類或數量的小型標籤。',
  Avatar: '以圖片或縮寫代表使用者或對象。',
  Tabs: '在同一區域切換多個並列的內容分頁。',
  Alert: '向使用者傳達重要訊息或操作結果。',
  Progress: '以填滿比例顯示工作完成度，可依狀態切換顏色。',
  Navbar: '頁面頂端的導覽列，包含品牌、連結與行動按鈕。',
}
