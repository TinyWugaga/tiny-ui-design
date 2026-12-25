# Architecture

這份文件描述系統的整體架構。Nodit 的 Architecture 頁會渲染它，並把文中的 ADR-001、MS-01、T-001 這類代號連到對應卡片。

## 概觀

Tiny UI Design 是單人使用的前端 SPA，用 React + Vite 打造（ADR-001）。流程分成三段，另外可以從既有的 UI 圖片直接產生一個可編輯的 artboard（ADR-007、SPEC-009）：

1. 從參考圖片產生 theme：本機取色後交給 Claude Code CLI 判斷色彩角色與風格（ADR-002、SPEC-004）。
2. 在畫布上用 15 個預設元件排版：元件樣式全部由 theme token 決定（SPEC-002、SPEC-003）。
3. 匯出：每個 artboard 輸出一個 HTML，加上一份 DESIGN.md，打包成 zip（SPEC-005）。

Theme 是一組 token（顏色、圓角、陰影、字型、間距），`themeToCssVars` 把它轉成 `--tui-*` CSS variables。畫布、元件庫頁與匯出 HTML 共用同一份轉換與同一份元件 CSS，所以畫面一致。專案文件（Project → Page → Artboard → Node）與 Theme 都以 zod schema 定義，存檔、匯入時用 schema 驗證（SPEC-001）。

平台相關能力（儲存、AI、下載）藏在 `Platform` 介面後面，打包時依 Vite mode 選擇實作（ADR-003）：

- 本機版：IndexedDB 儲存。AI 透過 dev server 上的 CLI 橋接（`bridge/`）呼叫 `claude -p`。
- artifact 版：多檔靜態產物（`app`、`react`、`vendor` 與 CSS，每檔不超過 500,000 bytes），不含 IndexedDB 與橋接程式碼。儲存用 artifact 的 `db`（每個 artboard 一份文件，ADR-004），AI 用 `sample`，下載用 `downloads`；宣告的 capability 為 `db`（含 diagnostics rules）、`user`、`sample`（`images: true`）、`downloads`（SPEC-006）。

兩版都會把 port 的失敗記進錯誤記錄（`localStorage`，最近 50 筆）。使用者可從「診斷資訊」複製環境、專案統計與錯誤記錄；artifact 版還能寫到 `diagnostics/<uid>` 讓擁有者讀取（SPEC-006、T-024）。

## 主要元件

```mermaid
flowchart LR
  Pages[pages：專案列表／編輯器（畫布、元件庫）] --> Editor[editor：畫布、面板、指令]
  Pages --> Export[export：HTML、DESIGN.md、zip]
  Editor --> Store[store：zustand、undo／redo、autosave]
  Editor --> Components[components：15 個元件與 CSS]
  Editor --> ThemeGen[theme-gen：取色、AI 分析、預覽]
  Export --> Components
  Components --> Theme[theme：themeToCssVars]
  Store --> Model[model：zod schema]
  Theme --> Model
  Editor --> ScreenGen[screen-gen：圖片轉畫面]
  ThemeGen --> Platform[platform：Platform ports]
  ScreenGen --> ThemeGen
  ScreenGen --> Components
  ScreenGen --> Platform
  Store --> Platform
  Export --> Platform
  Platform -->|本機版| Local[platform/local：IndexedDB、cliAi]
  Platform -->|artifact 版| Artifact[platform/artifact：db、sample、downloads]
  Platform --> Diag[diagnostics：錯誤記錄、診斷資訊]
  Artifact -->|window.claude.use| Runtime[artifact runtime]
  Local -->|HTTP| Bridge[bridge：Vite 中介層]
  Bridge -->|spawn| Claude[claude -p]
```

| 元件 | 職責 | 相關卡片 |
| --- | --- | --- |
| `src/model` | Project、Page、Artboard、Node、Theme、LayoutHint 的 zod schema；群組正規化；專案與 theme 的 JSON 匯入匯出 | SPEC-001、T-002、T-010、T-012 |
| `src/theme` | Neutral 預設 theme、`themeToCssVars` | SPEC-001、T-002 |
| `src/components` | 15 個元件的 `Render`、props 定義與 CSS（`.tui-c`、`--tui-c-*` 覆寫） | SPEC-002、T-003～T-005 |
| `src/store` | zustand 編輯器狀態、合併式 undo／redo、autosave | SPEC-003、T-006 |
| `src/editor` | 畫布（平移縮放、拖放、吸附、縮放把手）、圖層與屬性面板、快捷鍵與指令、theme 編輯 | SPEC-003、T-007～T-013 |
| `src/theme-gen` | 圖片前處理、OKLab k-means 取色、只取色 fallback、AI prompt 與 schema、預覽對話框 | SPEC-004、T-014、T-015 |
| `src/screen-gen` | 圖片縮放、由元件 registry 產生的 prompt 與 schema、逐元素驗證、組裝 artboard（對齊、文字量測、圖層、群組）、預覽對話框 | SPEC-009、T-039、T-040 |
| `bridge/` | dev server 中介層：來源檢查、暫存圖片、spawn `claude -p`、逾時與取消 | SPEC-004、T-015 |
| `src/export` | 靜態 HTML（`renderToStaticMarkup`）、DESIGN.md 產生器、slug 與 zip 打包、匯出對話框 | SPEC-005、T-016、T-017 |
| `src/platform` | `StoragePort`、`AiPort`、`DownloadPort`、`EnvPort`；`#platform-impl` alias 在打包時指到 local 或 artifact；`platform/index.ts` 用錯誤記錄包住實作 | ADR-003、ADR-004、SPEC-006、T-020～T-022 |
| `src/library` | 編輯器的元件庫子畫面：風格解析面板（色票切換 theme、風格摘要）、分類目錄、搜尋、元件卡片、加入畫布；`ComponentMatrix`（所有組合） | SPEC-007、T-028 |
| `src/diagnostics` | port 錯誤的 ring buffer、診斷 JSON（不含設計內容）、診斷對話框 | SPEC-006、T-024 |
| `src/ui` | 頁內對話框（取代 `window.prompt`／`confirm`／`alert`，artifact sandbox 不支援）；外殼共用的 `RetroDialog`、`StudioHeader`、內嵌 SVG icon | SPEC-006、T-025、SPEC-007、T-026 |

圖片轉 theme 的資料流：

```mermaid
sequenceDiagram
  participant UI as ThemeFromImageDialog
  participant TG as theme-gen
  participant AI as cliAi（AiPort）
  participant BR as bridge
  participant CLI as claude -p
  UI->>TG: 上傳圖片
  TG->>TG: 縮圖、取色（palette）
  TG->>AI: analyzeTheme（圖片、palette、AbortSignal）
  AI->>BR: POST /api/analyze-theme
  BR->>CLI: 暫存圖片 + prompt + JSON Schema
  CLI-->>BR: structured_output
  BR-->>AI: output（或錯誤碼）
  AI-->>TG: ThemeDraft 原始資料
  TG->>TG: zod 驗證；失敗時改用只取色
  TG-->>UI: 預覽、對比警告、套用
```

圖片轉畫面走同一條 AI 管線（`analyzeScreen` → `/api/analyze-screen` 或 `sample`），差別在後段：`parseScreen` 逐元素驗證，`buildScreen` 在本機把像素座標整理成 artboard。它沒有不靠 AI 的 fallback。勾選「同時從圖片產生新 theme」時，會與 `analyzeTheme` 一起執行。

## 專案結構

```nodit-tree
src/                  瀏覽器端程式
  main.tsx            進入點
  useHashRoute.ts     hash 路由與 parseRoute
  pages/              專案列表、編輯器（畫布／元件庫／元件詳細三個子畫面），ADR-005
  model/              zod schema、群組、JSON 匯入匯出，SPEC-001
  theme/              Neutral theme、themeToCssVars
  components/         15 個元件與 CSS、分類定義，SPEC-002
    library/          各元件的 Render 與 CSS
  store/              編輯器狀態、undo／redo、autosave，SPEC-003
  editor/             畫布、面板、吸附、指令，SPEC-003
    canvas/           畫布、選取框、拖曳
    panels/           元件、圖層、屬性、Theme 面板
  library/            元件庫子畫面、分類過濾、加入畫布、ComponentMatrix，T-028
  theme-gen/          圖片轉 theme，SPEC-004
  screen-gen/         圖片轉畫面，SPEC-009
  export/             HTML、DESIGN.md、zip，SPEC-005
  platform/           Platform ports 與兩套實作，ADR-003
    local/            IndexedDB、cliAi
    artifact/         db 儲存、sample AI、downloads、EnvPort，SPEC-006
  diagnostics/        錯誤記錄與診斷資訊，T-024
  ui/                 頁內對話框、RetroDialog、StudioHeader、icon，T-025、T-026
bridge/               dev server 的 claude -p 橋接，T-015
  fixtures/           假 claude 指令與 stdout 樣本
scripts/              spike 與驗證用腳本
  spike-cli.mjs       T-001 的 claude -p 讀圖 spike
  t018-sample.ts      T-018 的 desktop＋mobile 範例專案
vite.config.ts        依 mode 切換實作；本機版掛 bridge，artifact 版拆檔並檢查單檔大小
docs/                 需求、ADR、Spec、Task、證據與本文件
  evidence/           驗證留存（T-018 的 AI 產出與截圖、T-023 的端到端紀錄）
```

## 相關決策

- ADR-001：React + DOM 渲染畫布，元件用純 CSS + `--tui-*` CSS variables，Tailwind 只用在編輯器外框。
- ADR-002：圖片轉 theme 採本機取色 + Claude 判斷色彩角色與風格，本機走 Claude Code CLI。
- ADR-003：以 `Platform` 介面與 Vite build mode 切換本機版與 artifact 版實作。
- ADR-004：artifact 版把專案 meta 與每個 artboard 分成不同的 db 文件，路徑在 `data/users/<uid>/` 底下。
- ADR-007（proposed）：圖片轉畫面由 Claude 判讀元件與像素座標，本機程式負責對齊、分組與驗證。
