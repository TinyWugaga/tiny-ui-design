# Architecture

這份文件描述系統的整體架構。Nodit 的 Architecture 頁會渲染它，並把文中的 ADR-001、MS-01、T-001 這類代號連到對應卡片。

## 概觀

Tiny UI Design 是單人使用的前端 SPA，用 React + Vite 打造（ADR-001）。Theme 是一組 token（顏色、圓角、陰影、字型、間距），`themeToCssVars` 把它轉成 `--tui-*` CSS variables，畫布與匯出共用同一份轉換結果。專案文件（Project → Page → Artboard → Node）與 Theme 都以 zod schema 定義，存檔與匯入時以 schema 驗證（SPEC-001）。

平台相關能力（儲存、AI、下載）藏在 `Platform` 介面後面，打包時依 Vite mode 選擇實作：預設 mode 打包本機版，用 IndexedDB 儲存；`artifact` mode 打包成單一 HTML，不含 IndexedDB 程式碼（ADR-003）。AI 分析圖片的路線是本機以 `claude -p` 讀圖並回傳 structured output，已由 T-001 實測可行（ADR-002、SPEC-004）。

目前狀態：T-002 已完成，模型、theme 轉換與 platform 骨架已實作，首頁只顯示 Neutral theme 的 CSS variables 色票。元件庫、編輯器、圖片轉 theme 與匯出尚未實作。

## 主要元件

```mermaid
flowchart LR
  App[App 首頁] --> Theme[theme：themeToCssVars／Neutral]
  App --> Platform[platform：Platform ports]
  Theme --> Model[model：zod schema]
  Platform --> Model
  Platform -->|預設 mode| Local[platform/local：idb]
  Platform -->|artifact mode| Artifact[platform/artifact：記憶體 stub]
```

| 元件 | 職責 | 相關卡片 |
| --- | --- | --- |
| `src/model` | Project、Page、Artboard、Node、Theme、StyleValue、LayoutHint 的 zod schema 與型別，`FONT_STACKS` | SPEC-001、T-002 |
| `src/theme` | Neutral 預設 theme、`themeToCssVars`（色彩、圓角、陰影、字型、字級、間距） | SPEC-001、T-002 |
| `src/platform` | `StoragePort`／`AiPort`／`DownloadPort` 介面；`#platform-impl` alias 在打包時指到 local 或 artifact | ADR-003、T-002 |
| `src/platform/local` | IndexedDB 儲存（資料庫 `tiny-ui-design`）；AI 為 stub，待 T-015 接 CLI 橋接 | ADR-003、T-015 |
| `src/platform/artifact` | 記憶體儲存與 AI stub，供單一 HTML 版打包 | ADR-003 |

## 專案結構

```nodit-tree
src/                  瀏覽器端程式
  main.tsx            進入點
  App.tsx             暫時的首頁：Neutral theme 色票與 platform 狀態
  model/              zod schema、型別、FONT_STACKS，SPEC-001
  theme/              Neutral theme、themeToCssVars 與 snapshot 測試
  platform/           Platform ports 與兩套實作，ADR-003
    local/            本機版：IndexedDB
    artifact/         artifact 版：stub
scripts/              一次性腳本
  spike-cli.mjs       T-001 的 claude -p 讀圖 spike
vite.config.ts        依 mode 切換 #platform-impl，artifact mode 加 singlefile
docs/                 需求、ADR、Spec、Task 卡片與本文件
```

## 相關決策

- ADR-001：React + DOM 渲染畫布，元件用純 CSS + `--tui-*` CSS variables，Tailwind 只用在編輯器外框。
- ADR-002：圖片轉 theme 採本機取色 + Claude 判斷色彩角色與風格，本機走 Claude Code CLI。
- ADR-003：以 `Platform` 介面與 Vite build mode 切換本機版與 artifact 版實作。
