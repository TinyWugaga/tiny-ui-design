---
id: SPEC-006
type: spec
title: Artifact 平台實作：儲存、AI、下載與診斷
status: implemented
date: 2026-12-20
implements: [ADR-003, ADR-004]
adr_rev:
  ADR-003: 458548cb3c990b8451d4ec9485a6aa2428654433
  ADR-004: c8aff5b3616cfd5f35d728faff5eb091dd6aa8f5
---

## Scope

涵蓋：artifact 版（`npm run build:artifact` 產出的單一 HTML）的三個 port 實作、在 artifact sandbox 裡能用的頁內對話框、診斷資訊，以及 artifact 要宣告的 capability。能力上限依 runtime contract 0.2.111（2026-12-19 以 `describe_capabilities` 查閱，T-019 實測）。

不涵蓋：

- 本機版的行為（SPEC-001～005 不變；本機版只會多用到頁內對話框與錯誤記錄）。
- 多人共同編輯、同一個專案在多個分頁同時編輯的衝突處理（last-writer-wins，與本機版相同）。
- 參考圖的保存（`Project` 不存圖片，見 ADR-004）。
- 把專案資料開放給 artifact 擁有者讀取。

## Design

### 模組

| port | artifact 實作 | 連線 | 錯誤型別 |
| --- | --- | --- | --- |
| `StoragePort` | `src/platform/artifact/dbStorage.ts` 的 `createDbStorage(connect)` | `claude.use("db")`、`claude.use("user")`，`user.id()` 為 null 視為不可用 | `StorageError` |
| `AiPort` | `src/platform/artifact/sampleAi.ts` 的 `createSampleAi(getSample)` | `claude.use("sample")` | `AiError`（`forUser: true`） |
| `DownloadPort` | `src/platform/artifact/downloads.ts` 的 `createDownloads(getDownloads)` | `claude.use("downloads")` | `DownloadError` |

每個實作都以函式注入連線，測試用 fake 取代；連線結果在 `src/platform/artifact/index.ts` 只取一次並記住。`build:local` 不得包含這些模組。

### StoragePort（db）

路徑、meta 形狀、寫入順序與上限照 ADR-004。補充 ADR 沒寫到的細節：

- 同一個專案的 `saveProject` 排隊執行；排隊中的舊狀態併入最新一次，被併入的呼叫拿到那次寫入的結果（成功或失敗）。
- 有變動的 artboard 平行寫入，全部成功才寫 meta；被移除的 artboard 刪除失敗時留到下次存檔重試。
- `unavailable` 隨機延遲 300～600 ms 後重試一次；讀取 10 秒、寫入 30 秒逾時。
- 載入時用 `ProjectSchema` 驗證組回的專案。

`StorageError` 錯誤碼：

| code | 來源 | 給使用者的訊息重點 |
| --- | --- | --- |
| `UNAVAILABLE` | db 或 uid 為 null、`unavailable` 重試後仍失敗、`revoked` 等 | 無法使用儲存空間，改用匯出 JSON |
| `NOT_CONFIRMED` | `fromCache` 時查無資料 | 還在等候回應，稍後重新整理 |
| `TIMEOUT` | 逾時 | 沒有回應，確認網路 |
| `TOO_LARGE` | 單一 artboard 超過 240 KiB | 指出頁面與 artboard 名稱，請拆開 |
| `QUOTA` | `quota_exceeded` | 空間已滿 |
| `RATE_LIMITED` | `resource_exhausted` | 寫入太頻繁，下次變更會再存 |
| `CORRUPT` | meta 引用的 artboard 不存在、schema 驗證失敗 | 資料損毀，匯出並回報 |
| `INVALID` | `invalid_argument` | 格式或大小不符 |
| `UNKNOWN` | 其他 | 原始訊息 |

`ProjectListPage` 與 `EditorPage` 顯示 `StorageError.message`；autosave 失敗沿用 `ui.save` 的 error 狀態。

### AiPort（sample）

- `status()`：`sample` 為 null、`limits()` 失敗或沒有 `images` 時回 `{ ok: false }`，UI 依 SPEC-004 降級成只取色。
- `analyzeTheme()`：prompt 為 `buildPrompt(palette, images.length)` 加上 `aiJsonSchema()` 與「只輸出 JSON」的指示；呼叫 `sample.json(prompt, { images, signal, cache: false })`；回傳原始值，由 `analyze.ts` 做 `fromAiOutput` 與 zod 驗證（與本機版相同）。
- 只在使用者按「分析」時呼叫，不自行重試、不自行設逾時。
- 錯誤轉成 `AiError(code, message, forUser = true)`，`analyze.ts` 對 `forUser` 的錯誤直接顯示 `message`：

| sample 錯誤碼 | `AiErrorCode` |
| --- | --- |
| `cancelled` | `CANCELLED` |
| `not_granted`、`sampling_disabled`、`not_declared`、`capability_disabled`、`capability_removed`、`images_unavailable`、`session_expired` | `FORBIDDEN` |
| `rate_limited` | `RATE_LIMITED`（本 Spec 新增） |
| `image_rejected`、`prompt_too_large`、`invalid_request`、`transform_error` | `BAD_REQUEST` |
| `invalid_json`、`empty_completion` | `INVALID_OUTPUT` |
| `refused` 與其他 | `UNKNOWN` |

### DownloadPort（downloads）

介面維持 `save(filename, blob): Promise<void>`，失敗時丟出 `DownloadError`：

```ts
type DownloadErrorCode = 'DECLINED' | 'UNSUPPORTED_TYPE' | 'RATE_LIMITED' | 'UNAVAILABLE' | 'UNKNOWN'
class DownloadError extends Error { constructor(readonly code: DownloadErrorCode, message: string) }
```

| downloads 錯誤碼 | `DownloadErrorCode` | 呼叫端行為 |
| --- | --- | --- |
| `declined` | `DECLINED` | 不算失敗，不顯示錯誤，不重試；匯出對話框保持開啟 |
| `rejected_extension`、`extension_not_enabled` | `UNSUPPORTED_TYPE` | 顯示這個檢視不允許下載 zip，不重試、不改用其他格式 |
| `rate_limited` | `RATE_LIMITED` | 顯示稍後再試 |
| `use()` 為 null、`unavailable`、`host_unavailable`、`not_granted`、`capability_*` | `UNAVAILABLE` | 顯示「這個環境無法下載」，提示改用其他檢視 |
| `too_large`、`bad_request`、`transform_error`、`request_unknown`、`not_signed` | `UNKNOWN` | 顯示原始訊息 |
| 不認得的錯誤碼 | `UNAVAILABLE` | 依 runtime contract，未知錯誤碼視為 `unavailable` |

- `save` 只在使用者點擊後呼叫，傳 `Blob`（不讀進記憶體、不轉移）。
- 本機版 `anchorDownload` 不丟錯，行為不變。
- 不做逐檔退路：`.zip` 在 downloads 的允許清單裡；`extension_not_enabled` 會同時關掉 `zip` 與 `html`，runtime contract 也要求這時告知使用者並停止，不準備替代格式（2026-12-20 以 `describe_capabilities` 查閱 0.2.111）。
- `src/editor/files.ts` 的 JSON 下載失敗時用頁內通知對話框顯示訊息（`noticeDialog`，沒有取消鈕），`DECLINED` 不顯示。

### 頁內對話框

artifact sandbox 會擋掉 `alert`、`confirm`、`prompt`。`src/ui/dialogs.ts` 提供 `confirmDialog()`、`promptDialog()`（回傳 promise、排隊顯示、prompt 支援 `validate`），`DialogHost` 掛在 `App` 最外層；對話框開啟時編輯器快捷鍵不作用。`src` 內不得使用原生對話框。

### 診斷資訊

錯誤記錄：在 `src/platform/index.ts` 包裝三個 port，失敗時記一筆後照原樣丟出。

```ts
interface ErrorRecord { at: string; port: 'storage' | 'ai' | 'download'; op: string; code: string; message: string }
```

- ring buffer 最多 50 筆，存在 `localStorage` 的 `tui:diagnostics:errors`（失敗時只留在記憶體）。`DECLINED`、`CANCELLED` 不記錄。
- 不記錄專案內容、圖片、prompt。

診斷內容（`buildDiagnostics()`）：

```ts
interface Diagnostics {
  schema: 1
  at: string
  env: { target: 'local' | 'artifact'; builtAt: string; capabilities: Record<'db' | 'user' | 'sample' | 'downloads', boolean>; sampleImages: boolean }
  project: { pages: number; themes: number; artboards: { nodes: number; bytes: number }[] } | null
  errors: ErrorRecord[]
}
```

- `builtAt` 由 Vite `define` 注入建置時間。`project` 只有統計數字，沒有名稱以外的內容；連專案名稱也不放。
- 「複製診斷資訊」：在 click handler 裡 `navigator.clipboard.writeText(JSON)`；被拒時改顯示可全選的文字框。本機與 artifact 都有。
- 「送給 Claude 檢查」（只有 artifact）：先在對話框顯示即將送出的 JSON，確認後 `set` 到 `diagnostics/<uid>`，只保留最新一份；畫面註明 artifact 擁有者看得到。db 不可用時隱藏這個按鈕。

### capability 宣告

```json
{
  "db": { "rules": [
    { "path": "diagnostics", "read": "owner", "write": "owner" },
    { "path": "diagnostics/{self}", "read": "interact", "write": "interact" }
  ] },
  "user": {},
  "sample": { "images": true },
  "downloads": true
}
```

- `data/users/{self}` 維持平台預設（只有本人讀寫），不另外宣告 rule。
- 不宣告 `ui`、`assets`：工具不需要隱藏平台列，也不上傳檔案。
- 新增 capability 時先 declare 再發布用到它的程式碼；移除時順序相反。

## Acceptance Criteria

- [x] artifact 版 `StoragePort` 的單元測試涵蓋：存讀一致、只寫變動的 artboard 且 meta 最後、中途失敗仍讀得到上一版、重疊存檔不重疊寫入、240 KiB 上限、db 不可用、`fromCache`、逾時、缺少 artboard、quota（T-020）。
- [x] 在 artifact 建立專案、加入並修改元件，重新整理後專案與修改都還在（T-020，2026-12-19 使用者實測）。
- [x] `src` 內沒有 `window.prompt`／`confirm`／`alert`；新增專案、刪除專案、刪除 theme、自訂畫板尺寸、刪除含元件的畫板都改用頁內對話框，本機瀏覽器走過一次（T-025）。
- [x] artifact 版 `AiPort` 的單元測試涵蓋成功、各錯誤碼對應、取消、不重試、status 降級（T-021）。
- [x] 在 artifact 用參考圖執行「從圖片產生 theme」，得到附 rationale 的 Claude 判讀結果（T-021，使用者實測）。
- [x] artifact 版 `DownloadPort` 的單元測試涵蓋成功、`DECLINED`、`UNSUPPORTED_TYPE`、`RATE_LIMITED`、`UNAVAILABLE`、未知錯誤碼、不重試（T-022）。
- [x] 在 artifact 下載匯出 zip，解壓後的檔案與本機版匯出相同；匯出專案 JSON 也能下載（T-022）。
- [x] 錯誤記錄的單元測試：三個 port 失敗都會記錄、超過 50 筆丟掉最舊、`DECLINED`／`CANCELLED` 不記錄；診斷 JSON 不含 props、文字、theme 色值與專案名稱（T-024）。
- [x] 在 artifact 觸發一個錯誤後按「送給 Claude 檢查」，Claude 用 `db_list`（collection `diagnostics`）讀得到；以 `asLevel: "interact"` 讀不到別人的診斷（T-024）。實測讀得到使用者送出的診斷（errors 為空）；跨帳號隔離沒有第二個帳號可驗，依 rules 判斷。
- [x] `build:artifact` 產物不含 bridge 與 local platform 的程式碼，`build:local` 不含 artifact platform 的程式碼；記錄 artifact 產物體積（T-023）。696,928 bytes，見 `docs/evidence/T-023/`。
- [x] 本機版與 artifact 版互相匯入匯出專案 JSON，內容一致（T-023）。忽略 id 與時間戳記後兩個方向都相同。
- [x] capability 宣告與上方「capability 宣告」一致（T-023）。
