---
id: SPEC-001
type: spec
title: 資料模型、theme token 與平台層
status: implemented
date: 2026-12-14
implements: [ADR-001, ADR-003]
adr_rev:
  ADR-001: 031275c258f5b368752618df470a62afd642ee28
  ADR-003: 30c5bc7156f60b4c58680799452991f1cae07d95
---

## Scope

涵蓋：

- 專案文件模型（Project → Page → Artboard → Node）與 Theme token 模型，以 zod 定義並作為全專案唯一的型別來源。
- Theme token → CSS variables 的對應規則。
- `Platform` 三個 port 的介面，以及 local 版 `StoragePort`、`DownloadPort` 實作。
- 編輯器 store、undo/redo、自動存檔、專案與 theme 的 JSON 匯入匯出。
- 專案骨架：Vite + React + TS、`build:local`／`build:artifact` 兩個 script 與 alias 切換。

不涵蓋：

- `AiPort` 的實作（SPEC-004）、artifact 版各 port 的實作（後續里程碑）。
- 元件外觀（SPEC-002）、畫布互動（SPEC-003）、匯出內容（SPEC-005）。
- dark mode token。

## Design

### 專案結構

```
src/
  model/        zod schema、型別、預設值、migration
  theme/        token → CSS variables、預設 theme
  platform/     ports.ts（介面）、local/、artifact/（v1 只放 stub）
  store/        zustand editor store、history
  components/   元件庫（SPEC-002）
  editor/       畫布與面板（SPEC-003）
  export/       匯出（SPEC-005）
  theme-gen/    圖片轉 theme（SPEC-004）
bridge/         Vite middleware：CLI 橋接（SPEC-004）
```

### 文件模型

```ts
type Id = string // nanoid

interface Project {
  schemaVersion: 1
  id: Id
  name: string
  themes: Theme[]
  activeThemeId: Id
  pages: Page[]
  createdAt: string // ISO
  updatedAt: string
}

interface Page { id: Id; name: string; artboards: Artboard[] }

interface Artboard {
  id: Id
  name: string
  breakpoint: 'desktop' | 'tablet' | 'mobile' | 'custom'
  width: number
  height: number
  canvasX: number // 在無限畫布上的位置（world 座標）
  canvasY: number
  background?: StyleValue
  nodes: Node[] // 陣列順序 = 疊放順序，後者在上
}

type Node = ComponentNode | GroupNode

interface BaseNode {
  id: Id
  name: string
  x: number // 相對於父層（artboard 或 group）的左上角
  y: number
  width: number
  height: number
  hidden?: boolean
}

interface ComponentNode extends BaseNode {
  kind: 'component'
  component: ComponentType // SPEC-002 的 12 種
  props: Record<string, string | number | boolean>
  overrides: StyleOverrides
}

interface GroupNode extends BaseNode {
  kind: 'group'
  children: Node[]
  layout: LayoutHint
}

interface LayoutHint {
  direction: 'row' | 'column' | 'free'
  gap?: number
  align?: 'start' | 'center' | 'end' | 'stretch'
  narrow?: 'stack' | 'wrap' | 'hide' | 'same' // 窄螢幕行為，寫進 DESIGN.md
  note?: string
}

type StyleValue = { token: TokenPath } | { raw: string } // TokenPath 例：'colors.primary'

interface StyleOverrides {
  background?: StyleValue
  textColor?: StyleValue
  borderColor?: StyleValue
  borderWidth?: number
  borderStyle?: 'solid' | 'dashed' | 'none'
  radius?: StyleValue
  shadow?: StyleValue
  paddingX?: number
  paddingY?: number
  fontSize?: number
}
```

- group 的 x/y/width/height 由 children 的聯集重算，不單獨編輯尺寸；移動 group 只改 group 的 x/y。
- 不在 overrides 裡的屬性一律沿用 theme，這就是「全域 token + 實例 override」兩層。

### Theme 模型

```ts
interface Theme {
  id: Id
  name: string
  source: 'preset' | 'image' | 'import'
  colors: {
    primary, primaryForeground, secondary, secondaryForeground,
    background, surface, text, textMuted, border,
    success, warning, danger, info: string // CSS color，建議 #RRGGBB
  }
  rounded: { sm: number; md: number; lg: number; full: 9999 } // px
  shadow: { sm: string; md: string; lg: string } // CSS box-shadow
  typography: {
    fontFamily: FontStackId // FONT_STACKS 的 key，themeToCssVars 轉成實際 font stack
    headingFontFamily: FontStackId
    baseSize: number // px
    scaleRatio: number // 例 1.25
    weightRegular: number
    weightBold: number
  }
  spacing: { unit: number; density: 'compact' | 'comfortable' | 'spacious' }
}
```

- `FONT_STACKS`：v1 只用系統字型組合（system sans、humanist、geometric、serif、mono、rounded 等約 8 組），不載入 web font，匯出的 HTML 因此不依賴外部網路。
- 內建一套 `Neutral` 預設 theme（`source: 'preset'`），不可刪，可複製後修改。

### Token → CSS variables

`themeToCssVars(theme): Record<string, string>`，規則：

| token | CSS variable |
| --- | --- |
| `colors.primaryForeground` | `--tui-color-primary-foreground`（camelCase 轉 kebab） |
| `rounded.md` | `--tui-radius-md` |
| `shadow.md` | `--tui-shadow-md` |
| `typography.fontFamily` | `--tui-font-family` |
| 字級 | `--tui-text-sm/base/lg/xl/2xl`，由 `baseSize × scaleRatio^n` 算出並取整 |
| 間距 | `--tui-space-1..8`，`unit × 密度係數(0.75 / 1 / 1.25) × n` |

畫布與匯出共用這個函式；畫布把結果設在 artboard 容器上，匯出寫進 `:root`。

### Platform ports

```ts
interface StoragePort {
  listProjects(): Promise<ProjectMeta[]>
  loadProject(id: Id): Promise<Project | null>
  saveProject(p: Project): Promise<void>
  deleteProject(id: Id): Promise<void>
}
interface AiPort {
  status(): Promise<{ ok: true } | { ok: false; reason: string }>
  analyzeTheme(input: { images: Blob[]; palette: PaletteEntry[] }, signal: AbortSignal): Promise<unknown>
}
interface DownloadPort { save(filename: string, blob: Blob): Promise<void> }
interface Platform { storage: StoragePort; ai: AiPort; download: DownloadPort }
```

- `src/platform/index.ts` 從 `#platform-impl` 匯入；`vite.config.ts` 依 `mode` 把 alias 指到 `platform/local`（預設 mode）或 `platform/artifact`（`--mode artifact`）。Vite 不允許 mode 名稱為 `local`（與 `.env.local` 衝突），所以本機版用預設 mode。
- `AiPort.analyzeTheme` 回傳 `unknown`，由呼叫端用 zod 驗證，port 不負責解析。
- local `StoragePort` 用 idb：資料庫 `tiny-ui-design`，object store `projects`（key = id）。

### Store 與 undo/redo

- zustand store 分兩塊：`doc: Project`（會存檔、進 history）與 `ui`（選取、zoom、目前頁面，不進 history）。
- 所有對 `doc` 的修改都經過 `commit(label, recipe)`，用 immer `produceWithPatches` 產生 patches 與 inverse patches，推入 history。
- 連續操作（拖曳、縮放、鍵盤微調）用 `begin()` / `update()` / `end()` 合併成一筆 history；鍵盤微調 500ms 內連按合併。
- history 上限 200 筆；切換專案時清空。
- 自動存檔：`doc` 變更後 debounce 800ms 呼叫 `storage.saveProject`；存檔失敗在狀態列顯示錯誤，不阻擋編輯。

### JSON 匯入匯出

- 專案：`<name>.tui.json`，內容即 `Project`。
- theme：`<name>.theme.json`，內容為單一 `Theme`。
- 匯入時用 zod 驗證；`schemaVersion` 高於目前版本時拒絕並提示；驗證失敗列出第一個錯誤欄位路徑。匯入的 id 重新產生，避免與現有資料衝突。

## Acceptance Criteria

- [x] `npm run dev` 啟動編輯器；`npm run build:local` 與 `npm run build:artifact` 都能成功打包，且 artifact 產物是單一 HTML 檔（2026-12-22 起改為多檔，見 ADR-003）。
- [x] `build:artifact` 產物中搜尋不到 `platform/local` 的程式碼（例如 idb 的匯入）。
- [x] model 的 zod schema 有單元測試：合法範例通過；缺欄位、錯型別、未知 `component` 皆被拒絕。
- [x] `themeToCssVars(Neutral)` 的輸出有 snapshot 測試，並涵蓋字級與間距的計算規則。
- [x] 建立專案、改內容、重新整理頁面後，內容完整還原（IndexedDB 持久化）。
- [x] 執行任一修改後 undo 回到修改前、redo 回到修改後；一次拖曳只產生一筆 history。
- [x] 匯出專案 JSON 再匯入，得到內容相同（id 除外）的專案；匯入格式錯誤的檔案顯示錯誤欄位路徑，且不改動現有資料。
- [x] theme JSON 可單獨匯出與匯入，匯入後出現在 theme 清單。
