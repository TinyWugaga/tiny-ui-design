---
id: SPEC-002
type: spec
title: 元件庫：12 個元件與 token 對應
status: implemented
date: 2026-12-14
implements: [ADR-001]
adr_rev:
  ADR-001: 031275c258f5b368752618df470a62afd642ee28
---

## Scope

涵蓋：

- 12 個靜態元件：Button、Input、Textarea、Select、Checkbox、Radio、Switch、Card、Badge、Avatar、Tabs、Alert。
- 元件定義（registry）、props、variant 與 state 的表達方式、CSS 撰寫規則、override 如何作用到元件。

不涵蓋：

- 真實互動（點擊切換、輸入、下拉展開）；Dialog、Dropdown、Toast（v2）。
- Avatar 圖片（v1 只有縮寫文字）。
- 畫布上的選取與拖曳（SPEC-003）。

## Design

### 元件定義

```ts
interface ComponentDef {
  type: ComponentType
  label: string // 面板顯示名稱
  defaultSize: { width: number; height: number }
  props: PropDef[]
  Render: (p: { props: Props; overrides: StyleOverrides }) => ReactElement
}

type PropDef =
  | { key: string; label: string; kind: 'text'; default: string }
  | { key: string; label: string; kind: 'number'; default: number; min?: number; max?: number }
  | { key: string; label: string; kind: 'boolean'; default: boolean }
  | { key: string; label: string; kind: 'select'; options: string[]; default: string }
```

`src/components/registry.ts` 匯出 `COMPONENTS: Record<ComponentType, ComponentDef>`；畫布、屬性面板、匯出都只透過 registry 取得元件。

### 渲染規則

- `Render` 是純函式元件：不使用 state、effect、事件處理，輸出只由 props 與 overrides 決定，因此 `renderToStaticMarkup` 與畫布上的 DOM 相同。
- 根元素填滿 node 的框（`width:100%; height:100%; box-sizing:border-box`），定位由外層負責。
- class 命名：`tui-<type>`，variant 用 modifier class `tui-button--primary`，尺寸用 `tui-button--sm`；state 用 `data-state="default|hover|focus|disabled|error"`；勾選類用 `data-checked="true"`。
- 原生表單元素（input、textarea）只當外觀使用：加 `readonly`、`tabindex="-1"`；Select 以 div 畫出收合狀態，不用原生 `<select>`。

### CSS 撰寫規則

- 每個元件一份 `src/components/library/<type>.css`，只能使用 `var(--tui-*)` 與元件自身的 `--tui-c-*` 變數，不寫死顏色、圓角、陰影。
- override 透過元件層級變數作用：根元素的 inline style 設 `--tui-c-bg`、`--tui-c-fg`、`--tui-c-border-color`、`--tui-c-border-width`、`--tui-c-border-style`、`--tui-c-radius`、`--tui-c-shadow`、`--tui-c-px`、`--tui-c-py`、`--tui-c-font-size`；CSS 以 `var(--tui-c-bg, <variant 預設值>)` 讀取。這樣 override 不需要知道元件內部結構。
- `StyleValue` 轉換：`{token:'colors.primary'}` → `var(--tui-color-primary)`；`{raw:'#ff0000'}` → 原值。
- 所有元件 CSS 以 `?raw` 匯入成字串，同一份字串在畫布注入 `<style>`、在匯出內嵌，確保一致。

### 元件清單

| 元件 | props | variant / state | 預設尺寸 |
| --- | --- | --- | --- |
| Button | text、variant、size、state | primary／secondary／outline／ghost／destructive；sm／md／lg；default／hover／focus／disabled | 120×40 |
| Input | label、placeholder、value、state | default／focus／disabled／error；error 時顯示 helperText | 280×64 |
| Textarea | label、placeholder、value、rows、state | 同 Input | 280×120 |
| Select | label、placeholder、value、state | default／focus／disabled | 280×64 |
| Checkbox | label、checked、state | default／disabled | 160×24 |
| Radio | label、checked、state | default／disabled | 160×24 |
| Switch | label、checked、state | default／disabled | 160×24 |
| Card | title、description、variant | default／outlined／elevated | 320×180 |
| Badge | text、variant | default／secondary／outline／success／warning／danger | 72×24 |
| Avatar | initials、size、shape | sm／md／lg；circle／rounded | 40×40 |
| Tabs | items（逗號分隔）、activeIndex | underline／pills | 320×40 |
| Alert | title、description、variant | info／success／warning／danger | 360×80 |

### 預覽頁

`/#/library` 開發用頁面：以目前 theme 列出每個元件的所有 variant × state，作為 SPEC-004 預覽與人工驗收的基準。

## Acceptance Criteria

- [x] 12 個元件都在 registry 中，且每個 `PropDef` 的預設值能渲染出元件。
- [x] 元件 CSS 檔中沒有寫死的色碼、圓角或陰影值（以 lint 規則或測試掃描 `#hex`、`rgb(`、`px` 圓角／陰影宣告）。
- [x] `/#/library` 頁面在 Neutral theme 下顯示所有 variant × state，切換 theme 後全部即時改變外觀。
- [x] 對任一元件設定 background、textColor、border、radius、shadow、padding、fontSize override 後外觀改變；清除 override 後回到 theme 外觀。
- [x] 每個元件的 `renderToStaticMarkup` 結果有 snapshot 測試，且輸出不含事件處理屬性或 `<script>`。
- [x] 元件放進固定尺寸的框中縮放時（最小到預設尺寸的一半），內容不溢出框外或以省略號截斷。
