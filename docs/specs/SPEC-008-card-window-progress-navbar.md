---
id: SPEC-008
type: spec
title: 新元件：Card window 變體、Progress、Navbar
status: implemented
date: 2026-12-21
implements: [ADR-006]
adr_rev:
  ADR-006: bbeae005ebbf6a7735e48c6b63222c6af15cfc62
---

## Scope

涵蓋：

- Card 新增 `window` 變體、`showControls` 與 `actions` 兩個 props。
- 新增元件類型 `Progress` 與 `Navbar`，包含 schema、registry、CSS、屬性面板、匯出 HTML、DESIGN.md、元件庫分類與 icon。

不涵蓋：icon 按鈕、資料表格、前置 icon 輸入框、Badge 狀態圓點。這 4 項依 ADR-006 列在待辦 Task 中。

## Design

所有元件都遵守 ADR-001：外觀只用 class 與 `data-*` 表達，值只讀 `--tui-*`，支援 `StyleOverrides` 的 `--tui-c-*` 覆寫。

### Card（擴充）

| prop | kind | 預設 |
| --- | --- | --- |
| `variant` | select：`default` / `outlined` / `elevated` / `window` | `default` |
| `showControls` | boolean | `true` |
| `actions` | text，逗號分隔 | `''` |

- `window` 的結構：`.tui-card__chrome`（標題列：底色是 `secondary` 與 `surface` 的混色，下框線是 border 色；左邊是 mono 字的 title，`showControls` 為 true 時右邊有兩個 16px 方框，內容是 `_` 與 `×`），接著是內容區，最後是 `actions` 非空時才出現的 `.tui-card__actions`（靠右的按鈕列）。按鈕列的最後一顆用 `tui-button--primary`，其餘用 `tui-button--outline`，尺寸都是 `sm`。
- `window` 的陰影預設是 `4px 4px 0 var(--tui-color-border)`，仍然可以被 shadow override 覆蓋。
- 非 `window` 變體時，`showControls` 不起作用；`actions` 非空時同樣顯示按鈕列。

### Progress（新增）

| prop | kind | 預設 |
| --- | --- | --- |
| `label` | text | `Progress` |
| `value` | number，0–100 | `60` |
| `showValue` | boolean | `true` |
| `variant` | select：`default` / `success` / `warning` / `danger` | `default` |

- 結構：頂部一列放 label 與 `value%`（`showValue` 為 false 時隱藏百分比；label 為空時整列隱藏），下方是軌道 `.tui-progress__track`（`secondary` 底色加上 border）與填滿 `.tui-progress__fill`（寬度用 inline style `width: <value>%`，顏色依 variant 取 `primary` / `success` / `warning` / `danger`）。
- `value` 超出 0–100 時夾到邊界。
- `defaultSize`：240×40。

### Navbar（新增，複合元件）

| prop | kind | 預設 |
| --- | --- | --- |
| `brand` | text | `Brand` |
| `links` | text，逗號分隔 | `Home, Work, About, Contact` |
| `activeIndex` | number，最小 0 | `0` |
| `cta` | text，空字串表示不顯示 | `Get started` |
| `variant` | select：`default` / `filled` | `default` |

- 結構：`<nav class="tui-navbar">`，由左到右是 `.tui-navbar__brand`（標題字型、粗體）、`.tui-navbar__links`（一排 `<a>`，active 那個加 `aria-current="page"` 與底線）、`cta` 非空時的 `tui-button--primary tui-button--sm`。
- `default`：底色 `surface`，下框線是 border。`filled`：底色 `primary`，文字是 `primaryForeground`，CTA 改用 `tui-button--secondary`。
- 寬度不夠時，連結列以 `overflow: hidden` 截斷，不換行。
- `defaultSize`：640×56。

### 共用改動

- `COMPONENT_TYPES` 依序在尾端加上 `Progress`、`Navbar`。
- `ComponentDef.category`：Progress → `feedback`，Navbar → `navigation`。
- 元件 icon 加入 `src/ui/icons.tsx`。
- `componentCss` 只輸出用到的元件 CSS，所以新元件的 CSS 檔也要登錄到同一份對照表。
- DESIGN.md 的元件段落涵蓋新類型，寫法比照既有元件。

## Acceptance Criteria

- [x] `npm run typecheck` 與 `npm test` 通過，新元件與 Card `window` 變體都有 snapshot 測試。
- [x] 舊版專案 JSON（只含原本 12 種元件）仍能通過 `parseProjectJson`。
- [x] 含 Progress、Navbar 與 Card `window` 的專案存檔後重新載入，所有 props 都保留。
- [x] 本機瀏覽器：從左欄加入 Progress，把 `value` 改成 150，顯示 100%；切換 `variant` 會改變填滿色。
- [x] 本機瀏覽器：Card 改成 `window`、把 `actions` 設為「略過, 套用」，畫面出現標題列控制鈕與兩顆按鈕，最後一顆是 primary。
- [x] 本機瀏覽器：Navbar 把 `activeIndex` 改成 2，第 3 個連結有 `aria-current="page"`；`cta` 清空後按鈕消失；`filled` 變體的底色是 theme primary。
- [x] 匯出 zip 後，在瀏覽器直接開啟 HTML，三種元件的外觀與畫布一致（截圖比對），而且 HTML 只含用到的元件 CSS。
- [x] DESIGN.md 列出新元件。
- [x] 元件庫的「狀態回饋」分類含 Progress，「導覽」分類含 Navbar。
