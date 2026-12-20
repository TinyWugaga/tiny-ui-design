---
id: SPEC-004
type: spec
title: 圖片轉 theme：取色、CLI 橋接與預覽
status: implemented
date: 2026-12-14
implements: [ADR-002, ADR-003]
adr_rev:
  ADR-002: 1e027d4c58bdc0345714bc0de717018d6b0975df
  ADR-003: 458548cb3c990b8451d4ec9485a6aa2428654433
---

## Scope

涵蓋：

- 上傳 1～3 張參考圖、縮圖、瀏覽器端取色。
- `ThemeDraft` schema 與 prompt。
- 本機 `AiPort` 實作（`local-cli`）與 `bridge/` Vite middleware（執行 `claude -p`）。
- 預覽 → 微調 → 確認流程，以及無 AI 時的「只取色」降級。
- 第一步的 spike：驗證 `claude -p` 能讀圖並回傳符合 `--json-schema` 的結果。

不涵蓋：

- artifact 版 `AiPort`（`sample` capability），見 SPEC-006。
- API key 路徑、web font、dark mode。

## Design

### 流程

```mermaid
flowchart LR
  U[上傳 1–3 張圖] --> R[縮圖：長邊 1568px]
  R --> P[取色：8–12 個候選色]
  P --> S{ai.status}
  S -- ok --> A[ai.analyzeTheme]
  S -- 不可用 --> F[規則分配：只取色]
  A --> V[zod 驗證 ThemeDraft]
  V --> PV[預覽與微調]
  F --> PV
  PV --> C[確認 → 新增 Theme（source: image）]
```

### 上傳與縮圖

- 接受 png、jpeg、webp，單檔上限 10MB，最多 3 張。
- 以 `createImageBitmap` + `OffscreenCanvas` 縮到長邊 1568px（短於此則不放大），輸出 PNG Blob。

### 取色

- 每張圖等距取樣最多 50,000 個像素，略過 alpha < 128 的像素。
- 在 OKLab 色彩空間做 k-means（k=10，固定初始種子以確保同圖同結果），合併 ΔE（OKLab 距離）< 0.04 的群。
- 輸出 `PaletteEntry { hex: string; share: number; lightness: number; chroma: number }[]`，依 share 排序，數量 8～12。

### ThemeDraft schema

`ThemeDraft` = `Theme` 去掉 `id`、`source`，加上：

```ts
{
  name: string // 建議名稱
  rationale: { colors: string; shape: string; typography: string } // 繁體中文，各 1–2 句
}
```

- 用 zod v4（4.6.7）定義，`z.toJSONSchema(ThemeDraftSchema)` 產生 JSON Schema 給 CLI。
- `typography.fontFamily`／`headingFontFamily` 為 `FONT_STACKS` 的 enum。
- 回來後的後處理（不改值，只產生警告）：`text`／`background`、`primaryForeground`／`primary` 的對比低於 4.5:1 時，在預覽頁標示。

### Prompt 要點

- 說明任務：根據參考圖的視覺風格產生 UI theme token。
- 附上候選色票（hex＋佔比），要求色彩角色優先從色票挑選；`*Foreground` 可用接近白或黑的顏色以確保對比；狀態色（success 等）若圖中沒有，選與整體色調協調的顏色。
- 要求判斷圓角（依圖中按鈕、卡片的轉角）、陰影（無／柔和／明顯）、字型氣質（從 `FONT_STACKS` 選）、間距密度。
- 要求以繁體中文填寫 `rationale`。
- prompt 模板放在 `src/theme-gen/prompt.ts`，橋接只負責轉送，不含 prompt 內容。
- 傳給 CLI 的 JSON Schema 由 `ThemeDraftAiSchema` 產生，比 `ThemeDraftSchema` 嚴格：色碼限定 `#RRGGBB`、圓角 0～64、字重與間距單位用列舉，且不含常數 `rounded.full`。回來後先補 `rounded.full = 9999`，再用 `ThemeDraftSchema` 驗證。

### 本機橋接（bridge/）

`bridge/vitePlugin.ts` 匯出 `tuiBridge()`，在 `configureServer` 註冊 middleware；`vite.config.ts` 設定 `server.host = '127.0.0.1'`。

| 端點 | 說明 |
| --- | --- |
| `GET /api/bridge/status` | 執行 `claude --version`，回 `{ ok: true, version }` 或 `{ ok: false, code: 'CLAUDE_NOT_FOUND' }` |
| `POST /api/analyze-theme` | body：`{ prompt: string; schema: object; images: { mime: string; base64: string }[] }`，上限 30MB |

處理步驟：

1. 檢查來源：`req.socket.remoteAddress` 為 loopback；`Host` 為 `127.0.0.1`／`localhost`／`[::1]`（防 DNS rebinding）；`Origin` 等於 dev server 自身的 origin。`POST` 一律要求 `Origin`；`GET /api/bridge/status` 是同源 GET，瀏覽器不帶 `Origin`，所以允許省略，有帶就必須相符。不符回 403。
2. 驗證 body（images 1～3 張、mime 白名單）。
3. `fs.mkdtemp(os.tmpdir()/tui-)` 建立暫存資料夾，圖片寫成 `ref-1.png` 等檔名（檔名由伺服器產生）。
4. 在 prompt 後附上「請用 Read 工具讀取下列檔案：./ref-1.png …」。
5. `spawn('claude', ['-p', prompt, '--output-format', 'json', '--json-schema', JSON.stringify(schema), '--allowedTools', 'Read', '--no-session-persistence', '--strict-mcp-config', '--disable-slash-commands'], { cwd: tmpDir })`，不經 shell。後三個旗標讓每次分析不留 session、不載入使用者的 MCP server 與 skill。
6. 逾時 180 秒，或 client 中斷連線時 kill 子程序（先 SIGTERM，1.5 秒後 SIGKILL）。中斷以 `res.on('close')` 且 `!res.writableEnded` 判斷；不用 `req.on('close')`，因為 Node 在 request body 讀完時就會觸發它。
7. 解析 stdout 的 JSON（單一物件）：`is_error` 為 `true` 或 `subtype` 不是 `success` 時回 `CLI_ERROR`；否則取 **`structured_output`**（已是物件，不必再 parse）；不是物件時回 `INVALID_OUTPUT`。橋接只轉送，ThemeDraft 的 zod 驗證由前端 `analyzeImages()` 負責，失敗時前端以 `INVALID_OUTPUT` 顯示並改用只取色。`result` 欄位是同一份內容的 JSON 字串，不使用。
8. 刪除暫存資料夾後才送出回應（成功或失敗都一樣）。

錯誤碼：`FORBIDDEN`、`BAD_REQUEST`、`CLAUDE_NOT_FOUND`、`TIMEOUT`、`CANCELLED`、`CLI_ERROR`（附 stderr 最後 20 行）、`INVALID_OUTPUT`。前端依錯誤碼顯示對應訊息，例如 `CLAUDE_NOT_FOUND` 提示安裝並登入 Claude Code。artifact 版另有 `RATE_LIMITED`，錯誤對應見 SPEC-006。

#### Spike 實測（T-001，2026-12-14，Claude Code 2.1.341）

| 參考圖 | 耗時 | turns | schema 驗證 | 是否反映原圖 |
| --- | --- | --- | --- | --- |
| 深色單色系（shadcn/ui 首頁） | 12.3s | 3 | 通過 | primary `#E5E5E5`、background `#0A0A0A` |
| 淺色靛紫（Stripe 首頁） | 13.0s | 3 | 通過 | primary `#533AFD`，與 CTA 實際色一致 |
| 暖白黑（Notion 首頁） | 11.7s | 3 | 通過 | primary `#000000`、surface `#F7F6F3` |

- 三次都由 Read 工具讀到圖片，`permission_denials` 為空，使用的是 CLI 預設模型。
- 實測約 12 秒，遠低於 180 秒逾時；前端進度提示以「約 10～20 秒」為準。
- stdout 另有 `total_cost_usd`（每次約 0.12～0.33）。訂閱制下這只是等價用量估算，但仍代表會消耗額度，不要在預覽時自動重跑。
- 子程序會載入使用者的全域 `CLAUDE.md` 與 hooks；目前不影響結果，若之後造成干擾再評估 `--setting-sources`。

### local-cli AiPort

- `status()` 呼叫 `/api/bridge/status`；fetch 失敗（例如開的是靜態 build）回 `{ ok:false, reason:'橋接未啟動，請用 npm run dev 開啟' }`。
- `analyzeTheme()` 把 Blob 轉 base64，連同 prompt 與 JSON Schema POST 給橋接；傳入的 `AbortSignal` 接到 fetch。

### 只取色降級

規則分配：`background` = 明度最高且佔比 ≥ 15% 的色（無則 `#FFFFFF`）；`text` = 明度最低的色；`primary` = 彩度最高的色；`secondary` = 彩度次高；`surface` = background 與 text 間明度最接近 background 的色；其餘色彩與圓角、陰影、字型、間距沿用 Neutral。`rationale` 顯示「未使用 AI，僅依色彩自動分配」。

### 預覽頁

- 左側：參考圖縮圖；中間：用 ThemeDraft 渲染的元件樣本（每種元件一個常用 variant）；右側：token 編輯器與 rationale。
- 對比不足的色彩組合顯示警告。
- 按鈕：「套用為新 theme」「重新分析」「取消」；分析中顯示進行中狀態、經過秒數與取消按鈕。

## Acceptance Criteria

- [x] spike：用 3 張不同風格的真實 UI 截圖執行 `claude -p --output-format json --json-schema … --allowedTools Read`，三次都回傳通過 zod 驗證的 ThemeDraft，並記錄回傳 JSON 的欄位結構與耗時。
- [x] 取色對同一張圖重跑得到相同結果，且輸出 8～12 個色；有單元測試（以合成的純色區塊圖片驗證抽到對應色）。
- [x] 從其他 origin 或非 loopback 位址呼叫 `/api/analyze-theme` 得到 403。
- [x] 前端傳入任意檔名或路徑都無法影響伺服器寫檔位置（伺服器忽略前端檔名）。
- [x] 分析中按取消，子程序在 2 秒內結束，暫存資料夾被刪除。
- [x] 找不到 `claude` 指令時，UI 顯示安裝提示並提供「只取色」流程。
- [x] 以 `build:local` 靜態產物開啟時，UI 顯示「橋接未啟動」並可使用只取色流程。
- [x] 預覽頁可修改任一 token 並即時反映在元件樣本上；按「套用」後新 theme 出現在 theme 清單（`source: 'image'`），並成為目前 theme。
- [x] 對比低於 4.5:1 的 text／background 或 primaryForeground／primary 組合在預覽頁顯示警告。
