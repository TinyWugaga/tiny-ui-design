---
id: ADR-003
type: adr
title: 雙執行環境：build-time adapter 與 artifact 多檔打包
status: accepted
date: 2026-12-14
---

## Summary

- 要做什麼：同一份程式碼同時跑在本機（瀏覽器 + IndexedDB + 本機 Node 橋接呼叫 Claude Code CLI）與 Claude artifact（多檔靜態產物 + artifact capability）。
- 用什麼做：定義 `Platform` 介面（儲存、AI、下載三個 port），用 Vite 的 build mode 在打包時選擇實作；本機 AI 走 Vite server middleware 執行 `claude -p`；artifact 版拆成多個檔案，每檔不超過 500,000 bytes。
- 主要風險：本機橋接會啟動本機程序，需要嚴格限制輸入與工具權限；artifact 的儲存與下載 capability 有自己的上限。

## Context

需求要求先在本機使用，之後放上 artifact。兩個環境差在三個地方：

| 能力 | 本機 | artifact |
| --- | --- | --- |
| 專案儲存 | IndexedDB（套件 idb 8.0.4） | `artifact` 或 `db` capability |
| 呼叫 Claude | 本機 Node 橋接 → `claude -p --output-format json --json-schema` | `sample` capability |
| 下載 zip | `<a download>` + Blob | `downloads` capability |

（capability 名稱於 2026-12-14 以 describe_capabilities 查證，runtime contract 0.2.110；CLI 參數以本機 Claude Code 2.1.341 `--help` 查證；套件版本以 `npm view` 查詢。）

瀏覽器不能自己啟動程序，所以本機版呼叫 CLI 一定要有一個 Node process 當橋接。本機版本來就以 Vite 啟動，橋接做成 Vite server middleware 最省事：前端打 `POST /api/analyze-theme`，middleware 把圖片寫入暫存資料夾，再以參數陣列（不經 shell）執行 `claude -p`。

artifact 可以是單一 HTML，也可以由多個檔案組成，用相對路徑載入。原本選單一 HTML，2026-12-22 改為多檔：產物長到 835,212 bytes 後，`publish_files` 一律回 `The files could not be attached`，沒有說明原因。用填充檔實測，限制看的是單檔大小，不是總量：

| 測試 | 結果 |
| --- | --- |
| 524,289 bytes 一檔 | 成功 |
| 420,000 bytes 兩檔同次送出 | 成功 |
| 600,000 bytes 一檔 | 失敗 |

工具說明寫單檔上限 32 MiB，與實測不符，確切門檻未知（2026-12-22 實測，Claude 桌面 app 19.39161.7）。

這裡的 adapter 類似前端常見的 API client 抽象：元件只呼叫 `platform.storage.save()`，不知道背後是 IndexedDB 還是 artifact。

## Options

| 選項 | 怎麼做 | 代價 | 適合的情況 |
| --- | --- | --- | --- |
| A. build-time 選擇 | `Platform` 介面 + 兩套實作；Vite alias 或 `import.meta.env.MODE` 在打包時只帶入其中一套 | 要維護兩個 build script，兩邊都要測 | 兩個環境差異大、想讓 artifact 包裡不含本機專用程式碼 |
| B. runtime 偵測 | 同一包，啟動時偵測 `window.claude` 是否存在再選實作 | 兩套實作都打包進去，artifact 版會帶著用不到的本機程式碼；偵測邏輯（`claude.use` 可能 60 秒後才回 `null`）讓啟動流程變複雜 | 只想維護一個 build |
| C. 兩個獨立 app | 本機版、artifact 版分開寫 | 功能要寫兩次，很快就會分岔 | 兩邊功能本來就不同 |

## Decision

採用選項 A。

- `src/platform/` 底下定義 `StoragePort`、`AiPort`、`DownloadPort` 三個介面，`local/` 與 `artifact/` 各一套實作；app 其他地方只依賴介面。
- 兩個 build：`build:local`（一般 Vite 產物）與 `build:artifact`（多檔產物，輸出到 `dist/artifact/`）。
- `build:artifact` 用 Vite 的 `codeSplitting` 拆成 `app`、`react`、`vendor`，檔名固定、不加 hash；字型仍內嵌在 CSS。任何一檔超過 500,000 bytes 就讓建置失敗，並列出檔名與大小。
- 發布時把 `dist/artifact/` 的所有檔案一次送出，並用 `mode: replace`，避免線上留下不再使用的檔案。
- 本機 `AiPort` 實作（`local-cli`）呼叫同源的 `/api/analyze-theme`；橋接只在 Vite server 存在，所以本機版固定以 `npm run dev`（或之後附帶同一 middleware 的 `npm start`）啟動。`build:local` 的純靜態產物直接打開時沒有 AI 分析，UI 要顯示「橋接未啟動」並降級成只取色。
- 橋接安全限制：只綁 `127.0.0.1`；檢查 `Origin` 只接受本機來源；圖片路徑由伺服器產生、不接受前端傳入；以參數陣列執行 CLI，不經 shell；只允許 Read 工具（`--allowedTools Read`），不開 Bash 或寫檔；設定逾時並在取消時結束子程序。
- v1 只實作並驗收 local；artifact 實作在後續里程碑做，但從第一天就透過介面呼叫，不讓 IndexedDB、fetch 橋接的呼叫散落在元件裡。
- 專案資料與 theme 都是可序列化的 JSON，兩個環境之間靠匯入／匯出 JSON 搬移。

## Risks

| 風險 | 發生時的影響 | 怎麼降低 |
| --- | --- | --- |
| artifact 儲存容量或寫入頻率限制 | 大專案存不進去、自動存檔被限流 | 做 artifact 版前先讀 capability 文件確認上限；存檔採 debounce；參考圖不存原圖，只存縮圖 |
| artifact 的 downloads 不支援 zip 或大小受限 | 匯出失敗 | 退路：分別下載每個 HTML 與 DESIGN.md |
| 介面設計只照 local 的形狀 | 做 artifact 版時介面要大改 | 介面全部設計成 async、以 JSON 為單位，不暴露 IndexedDB 的 transaction 概念 |
| 產物體積過大 | artifact 載入慢；單檔太大時無法發布 | artifact build 不含本機專用程式碼；建置時檢查單檔大小，超過就再拆 chunk |
| 橋接被其他網頁或程序呼叫 | 別人借你的 Claude 額度、讀取暫存檔 | 只綁 127.0.0.1、檢查 Origin、只允許 Read 工具、暫存檔用完即刪 |
| 本機沒有安裝 `claude` 或未登入 | 分析失敗 | 橋接啟動時檢查 `claude --version`；錯誤訊息直接說明要安裝或登入 |

## Consequences

- 變容易：之後加第三種環境（例如 Electron、桌面版 artifact），或加回 API key 路徑，都只要多一套 port 實作。
- 本機版不是「打開 HTML 就能用」，而是要跑 Node server；這是選 CLI 路徑的代價。
- artifact 產物不能直接用 `file://` 打開檢查，要透過 HTTP server 或發布後查看。
- 變難：每個新功能如果需要平台能力，都得先擴充介面，再實作兩邊。
- 之後要注意：在 artifact 實作完成前，artifact build 只能保證編譯通過，不代表功能可用；不能因為 `build:artifact` 能跑就宣稱 artifact 版完成。
