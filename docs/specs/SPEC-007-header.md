---
id: SPEC-007
type: spec
title: 外殼改版：全域 header、專案內元件庫、畫布與屬性面板
status: implemented
date: 2026-12-21
implements: [ADR-005]
adr_rev:
  ADR-005: 6ecc4d4b01dad513d698d540536ec9de994f14be
---

## Scope

涵蓋：

- 外殼視覺系統：復古 token、字型、內嵌 SVG icon。
- 所有外殼畫面套用新風格：專案列表、編輯器、元件庫、對話框（頁內對話框、匯出、診斷、圖片轉 theme）。
- 編輯器全域 header 與「元件庫 / 畫布」切換，以及對應的路由。
- 畫布：子工具列、左欄元件清單（搜尋、icon、提示框）、右欄快速樣式控制與刪除鈕、低飽和純色背景。
- 專案內元件庫：風格解析面板、分類目錄、搜尋、元件卡片與「加入畫布」。
- 元件詳細頁：變體分頁、即時樣式微調、Token 規格表、HTML 片段複製、加入畫布。
- DESIGN.md 預覽與複製。

不涵蓋：

- 儲存參考圖（ADR-005 決策 4）。
- 新元件（SPEC-008）。
- 畫布互動、匯出格式、儲存格式的任何變更。

## Design

### 視覺 token（只用在外殼）

`src/index.css` 的 `@theme` 新增以下 token：

| token | 值 |
| --- | --- |
| `--color-retro-cobalt` | `#23479B` |
| `--color-retro-cobalt-deep` | `#00184A` |
| `--color-retro-backdrop` | `#ECEEF2` |
| `--color-retro-pink` | `#F3C9D8` |
| `--color-retro-pink-soft` | `#FCECF1` |
| `--color-retro-lavender` | `#DDE3F3` |
| `--color-retro-surface` | `#FAF8FF` |
| `--color-retro-surface-low` | `#F4F3FB` |
| `--color-retro-ink` | `#1A1B21` |
| `--color-retro-muted` | `#444652` |
| `--color-retro-outline` | `#C4C6D3` |
| `--color-retro-error` | `#BA1A1A` |
| `--color-retro-error-soft` | `#FFDAD6` |
| `--color-retro-success` | `#15803D` |
| `--font-display` | Space Grotesk |
| `--font-sans` | Geist，接著是系統 sans 與 Noto Sans TC |
| `--font-mono` | Geist Mono |
| `--shadow-retro` | `4px 4px 0 #23479B` |
| `--shadow-retro-sm` | `2px 2px 0 #23479B` |

外殼的共用 class 用 `@utility` 定義，例如 `retro-panel`（白底、1px 鈷藍框、2px 圓角）、`retro-btn`、`retro-btn-primary`、`retro-chip`。大面積背景一律用純色 `bg-retro-backdrop`，粉色只留給小面積強調。字型只匯入 latin 子集：Space Grotesk 600/700、Geist 400/600、Geist Mono 500。

### icon

在 `src/ui/icons.tsx` 用 24×24 的 SVG 元件實作，`stroke="currentColor"`，尺寸預設 `1em`。只做會用到的：widgets、canvas、description、code、search、add、delete、upload、copy、arrow-back、close、download、undo、redo，以及各元件類型的 icon。

### 路由與畫面結構

| hash | 畫面 |
| --- | --- |
| `#/` | 專案列表 |
| `#/p/:id` | 編輯器：畫布 |
| `#/p/:id/library` | 編輯器：元件庫 |
| `#/p/:id/library/:type` | 編輯器：元件詳細 |
| `#/library` | 導回 `#/` |

`EditorPage` 以 `projectId` 當 key，只載入專案一次。畫布、元件庫、元件詳細都是它的子畫面，共用 editor store。切換子畫面時保留畫布的 viewport 與選取。

### 全域 header（`StudioHeader`）

由左到右：

1. 品牌：方形 icon 加上「Tiny UI Design」，點擊回專案列表。
2. 專案名稱。
3. 「元件庫 / 畫布」兩段切換，目前所在的那段實心填色。
4. 右側：主題標籤（「主題：<active theme 名稱>」）、「匯出 DESIGN.md」、「匯出 HTML」（主按鈕），以及「更多」選單（匯出專案 JSON、診斷資訊）。

專案列表頁也用同一個 header 外框，但不顯示切換與匯出。

### 畫布子畫面

- 子工具列（白底，下方有鈷藍框線），左邊是頁面分頁與新增頁面，右邊依序是：選取摘要（`已選取：<名稱> (x, y)`，沒有選取時不顯示）、儲存狀態、undo/redo、縮放控制。原本的 footer 移除。
- 畫布空白處改用 `bg-retro-backdrop`，artboard 的外觀不變。
- 左欄維持「元件 / 圖層」兩個分頁。元件分頁由上到下：標題「新增元件」、搜尋框（比對元件 label 與 type，不分大小寫）、元件清單（icon、名稱、右側 `+`；點擊或拖曳的行為不變）、畫板預設按鈕、底部提示框。
- 右欄維持「屬性 / Theme」兩個分頁。屬性分頁：
  - 標題區顯示「即時設計屬性」加上節點名稱，右側是刪除鈕（呼叫既有的 `deleteSelection`）。
  - 「樣式」區新增三個快速控制，寫入的值都和既有欄位相同：
    - 背景色票：theme 的 `surface`、`background`、`secondary`、`primary`、`text`，寫入 `{ token }`。
    - 陰影預設：無（`{ raw: 'none' }`）、硬邊 2px（`{ raw: '2px 2px 0 var(--tui-color-primary)' }`）、硬邊 4px（同前，改成 4px）、柔和（`{ token: 'shadow.md' }`）。
    - 圓角滑桿：0–16，寫入 `{ raw: '<n>px' }`。拖曳滑桿的過程合併成一筆 history。
  - 既有欄位全部保留。

### 元件庫子畫面

- 左欄是「風格解析」視窗面板：
  - 標題列 `theme_extractor`，加上「更換參考圖」按鈕，打開 `ThemeFromImageDialog`。
  - 色票：顯示每個 theme 的 primary 色塊與名稱，點擊後切換 active theme（`setActiveTheme`）。
  - 風格摘要：active theme 的圓角 md、邊框色、陰影 md、標題字型。
- 左欄下方是分類目錄：全部、基礎互動、表單控制、視窗容器、導覽、狀態回饋、資料顯示，每類旁邊標示數量。分類寫在 `ComponentDef.category` 欄位：

  | category | 元件 |
  | --- | --- |
  | `actions` | Button |
  | `forms` | Input、Textarea、Select、Checkbox、Radio、Switch |
  | `containment` | Card |
  | `navigation` | Tabs（SPEC-008 加入 Navbar） |
  | `feedback` | Alert（SPEC-008 加入 Progress） |
  | `display` | Badge、Avatar |

- 主區域：
  - 標題「元件庫（已套用 <theme 名稱>）」與說明文字，右側是搜尋框。
  - 元件卡片網格（2 欄）。卡片標題列顯示 `<type>` 檔名風格的名稱與分類 chip，右側是「加入畫布」。卡片內容區套用 active theme 的 CSS variables，列出該元件 `variant` 的每個選項（沒有 `variant` 時只顯示預設），預覽尺寸固定為 `defaultSize`。點擊卡片標題會進入詳細頁。
  - 分類與搜尋可以同時套用；沒有符合的元件時顯示空狀態。
- 「加入畫布」會呼叫 `addComponent(type)`（放在目前畫板可見區域的中央），然後切到畫布並選取新節點。專案沒有任何畫板時，先新增一個 Desktop 畫板。

### 元件詳細子畫面

- 頂部區塊：返回元件庫、分類 chip、標題（`<label> <type>`）、一句說明、關鍵屬性（變體數、預設尺寸、theme 圓角 md、邊框寬）、「複製 HTML 程式碼」、「加入畫布」。
- 左側 2/3 是即時預覽舞台：標題列有變體分頁（`variant` 的每個選項）、右側顯示狀態。舞台背景是 `retro-backdrop`，元件放大到 1.5 倍尺寸渲染。
- 右側 1/3 是即時樣式微調：背景色票、陰影預設、圓角滑桿（同畫布右欄），以及狀態切換（元件有 `state` prop 時顯示它的選項）。這些調整只存在這個畫面，不會寫進文件。「加入畫布」會連同目前的變體、狀態與微調一起加入。
- 下方左側是 Token 規格表：列出目前變體主要 token 群組（與 DESIGN.md 元件 token 同一份對照，例如 `card-window`）實際用到的底色、文字色、圓角、內距、字級、尺寸，另加 theme 字型。每列顯示 token 路徑與 active theme 解析出來的值；值由混色或固定數值而來時路徑顯示「—」。有微調時，改顯示微調的值並標示「已覆寫」；微調到元件沒有對應 token 的屬性（例如陰影）時，另列一列。
- 下方右側是 HTML 程式碼：用 `renderToStaticMarkup` 渲染目前的預覽，顯示在 `<pre>`，附上「複製」。
- 最下方是可展開的「所有組合」，沿用現有元件庫頁的 `ComponentMatrix`。

### 匯出

- 「匯出 HTML」打開既有的 `ExportDialog`，行為不變。
- 「匯出 DESIGN.md」打開新的預覽對話框，內容與 zip 裡的 DESIGN.md 相同（專案所有畫板、active theme，與「匯出 HTML」的預設選取相同），提供「複製內容」與「下載 DESIGN.md」。下載走 `platform.download`。

### 對話框

`DialogHost`、`ExportDialog`、`DiagnosticsDialog`、`ThemeFromImageDialog` 和 DESIGN.md 預覽共用 `RetroDialog` 外框：鈷藍標題列（白字 mono 標題、右側 `×`）、白底內容、硬邊陰影、深藍半透明遮罩。

### 邊界條件

- 剪貼簿不可用時（artifact sandbox 可能拒絕），按鈕文字改成「複製失敗」，並保持 `<pre>` 可以選取。
- 元件詳細頁的 `:type` 不在 `COMPONENT_TYPES` 中時，導回元件庫。
- 專案載入中或找不到時，沿用既有的訊息。

## Acceptance Criteria

- [x] `npm run typecheck` 與 `npm test` 通過。
- [x] 本機瀏覽器開啟 `#/`、`#/p/:id`、`#/p/:id/library`、`#/p/:id/library/Card`，四個畫面都套用 Space Grotesk、Geist 字型與鈷藍框線（用 computed style 檢查 `font-family`）。
- [x] Network 面板沒有對 `fonts.googleapis.com` 或其他外部字型、icon 來源的請求。
- [x] 在 header 點「元件庫」與「畫布」可以來回切換，網址跟著變；畫布的 zoom 與選取在切換後維持不變。
- [x] 開啟 `#/library` 會導回 `#/`。
- [x] 畫布左欄搜尋「in」時只列出 label 或 type 含「in」的元件；清空搜尋後全部顯示。
- [x] 選取一個元件後：點背景色票 primary，節點的 `overrides.background` 變成 `{ token: 'colors.primary' }`；點「硬邊 4px」，`shadow` 變成 `{ raw: '4px 4px 0 var(--tui-color-primary)' }`；把圓角滑桿從 0 拖到 16，history 只增加一筆；按 undo 可以還原。
- [x] 右欄刪除鈕可以刪除選取的節點，undo 可以還原。
- [x] 子工具列會顯示選取節點的名稱與座標，拖曳時座標即時更新。
- [x] 元件庫的分類「表單控制」只顯示 6 個表單元件；在這個分類下搜尋「switch」只剩 Switch。
- [x] 元件庫點色票會切換 active theme，卡片預覽與 header 的主題標籤跟著改變；undo 可以還原。
- [x] 元件庫的 Button 卡片按「加入畫布」後回到畫布，目前畫板多一個被選取的 Button。
- [x] 元件詳細頁切換變體、調整陰影後按「加入畫布」，新節點的 `props.variant` 與 `overrides.shadow` 和預覽相同。
- [x] 元件詳細頁按「複製 HTML 程式碼」，剪貼簿內容含 `tui-` class，而且和 `<pre>` 顯示的內容相同。
- [x] 「匯出 DESIGN.md」預覽的內容和 zip 裡的 `DESIGN.md` 完全相同。
- [x] 既有的頁內對話框、匯出、診斷、圖片轉 theme 流程都能照常完成，外觀是 `RetroDialog`。
- [x] `npm run build:artifact` 成功，產出的單一 HTML 比改版前（696,928 bytes）增加不超過 250 KB。
