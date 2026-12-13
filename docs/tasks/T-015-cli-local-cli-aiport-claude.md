---
id: T-015
type: task
title: CLI 橋接與 local-cli AiPort：接上 Claude 分析
status: done
priority: high
assignee: claude
implements: [SPEC-004]
depends: [T-001, T-014]
---

## Description

依 T-001 的實測結果實作 `bridge/vitePlugin.ts`：`GET /api/bridge/status`、`POST /api/analyze-theme`，loopback 與 Origin 檢查、body 驗證、伺服器產生暫存檔名、spawn 不經 shell、只允許 Read、180 秒逾時、client 中斷時 kill、finally 刪暫存。實作 `src/theme-gen/prompt.ts` 與 local-cli AiPort，預覽頁加入分析中狀態、秒數與取消，失敗依錯誤碼提示並可改用只取色。

完成條件：真實截圖分析成功並進入預覽；跨 origin 呼叫得 403；前端傳入路徑無法影響寫檔位置；取消後 2 秒內子程序結束且暫存資料夾被刪；找不到 claude 時顯示安裝提示；以 build:local 靜態產物開啟時顯示「橋接未啟動」並可只取色。

## 實作紀錄

- 橋接：`bridge/handler.ts`（核心邏輯，可單獨測試）＋ `bridge/vitePlugin.ts`（`apply: 'serve'`，只掛在 dev server；`build:artifact` 不載入）。前端：`src/platform/local/cliAi.ts`（local-cli AiPort）、`src/theme-gen/prompt.ts`（prompt、給 CLI 的 JSON Schema、輸出後處理）。`AiError` 與錯誤碼移到 `src/platform/ports.ts`，讓 platform 不必依賴 theme-gen 的 UI 邏輯。
- 測試：`bridge/handler.test.ts` 8 項，用 `bridge/fixtures/fake-claude.mjs` 當假的 `claude` 指令（真的 spawn 子程序），涵蓋版本查詢、找不到指令、伺服器自訂檔名、旗標、403、body 驗證、CLI 錯誤、逾時、client 中斷。`bridge/fixtures/claude-success.json` 是 T-001 實際回傳的 stdout（只保留必要欄位），用來測試輸出解析與 zod 驗證。
- 自行決定（需要確認）：
  - 來源檢查比 SPEC 多一層：除了 loopback 位址與 Origin，也要求 `Host` 是 127.0.0.1／localhost／[::1]，防 DNS rebinding。`GET /api/bridge/status` 是同源 GET，瀏覽器不會帶 Origin，所以允許沒有 Origin，但有帶就必須相符；`POST` 一律要求 Origin。
  - client 中斷改用 `res.on('close')` 搭配 `!res.writableEnded` 判斷。SPEC 寫 `req.on('close')`，但 Node 在 request body 讀完時就會觸發 `req` 的 close，會誤判成取消。
  - 送給 CLI 的 JSON Schema 不直接用 `ThemeDraftSchema`，改用比較嚴格的 `ThemeDraftAiSchema`：色碼限定 `#RRGGBB`、圓角 0～64、字重與間距單位用列舉，而且不含常數 `rounded.full`。回來後先補上 `full: 9999`，再用 `ThemeDraftSchema` 驗證。這套規則沿用 T-001 spike 驗證過的 schema 形狀。
  - 橋接只檢查 `structured_output` 是不是物件，ThemeDraft 的 zod 驗證放在前端 `analyzeImages()`，讓橋接保持「只轉送」。驗證失敗時前端顯示 `INVALID_OUTPUT` 並改用只取色。
  - 暫存資料夾刪除後才送出回應。
- 真實 `claude -p` 呼叫 2 次（上限 3 次）：
  1. 以元件庫 Sunset theme 的截圖分析成功，22.4 秒。回傳 primary `#C2421F`（取自按鈕 `#DB502E` 並加深，讓白字對比達 5.1:1）、background `#FEF6EF`、rounded 6／10／16、shadow none、字型 grotesque，rationale 為繁體中文。套用後新增「Sunset Cream」（`source: image`）並成為目前 theme。
  2. 分析 4 秒後按取消：UI 立即回到未分析狀態且不顯示錯誤；3.5 秒後 `ps` 找不到 `claude` 子程序，`$TMPDIR` 裡沒有殘留的 `tui-*` 資料夾。「2 秒內結束」由單元測試以真實子程序驗證。
- 其他驗證：curl 以 `Origin: http://evil.example` 呼叫得 403；`build:local` 以 `vite preview` 開啟時顯示「橋接未啟動，請用 npm run dev 開啟」，只取色可用；模擬 status 回 `CLAUDE_NOT_FOUND` 時顯示安裝提示；模擬 CLI_ERROR 時改用只取色並顯示 stderr 摘要。`build:artifact` 產物不含 `api/analyze-theme`，`build:local` 產物不含 `child_process`。
