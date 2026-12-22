---
id: T-021
type: task
title: Artifact AiPort：用 sample 分析參考圖
status: done
priority: high
assignee: claude
milestone: MS-01
implements: [ADR-003, SPEC-006]
depends: [T-019]
---

## Description

用 artifact 的 `sample` capability（`{sample:{images:true}}`）實作 `AiPort`，讓 artifact 版也能用 Claude 判讀參考圖產生 theme。

預定做法：

- `status()`：`claude.use("sample")` 為 `null`，或 `sample.limits()` 沒有 images 時，回傳 `{ ok: false }`，UI 依 SPEC-004 的既有流程降級成只取色。
- `analyzeTheme()`：送出與本機版相同的 `buildPrompt()`，後面附上 `aiJsonSchema()` 並要求只輸出 JSON（`sample` 不會依 schema 驗證）。圖片最多 4 張，正好涵蓋需求的 1～3 張。用 `sample.json` 取得結果，交給既有的 `fromAiOutput` 與 ThemeDraft 驗證；`cache: false`。T-019 實測這個做法可以通過驗證。`signal` 接到 `sample` 的 `signal`。
- 錯誤對應到 `AiError`：`not_granted` 對到 `FORBIDDEN`、`rate_limited` 對到新的或既有錯誤碼（不自動重試）、驗證失敗對到 `INVALID_OUTPUT`、取消對到 `CANCELLED`。
- 只在使用者點擊「分析」時呼叫（第一次呼叫會跳出同意視窗）。

完成條件：單元測試涵蓋成功、各錯誤碼與取消；在真的 artifact 用 T-001 的參考圖跑一次，得到可套用的 theme。

## 實作紀錄

- 模組：`src/platform/artifact/sampleAi.ts` 的 `createSampleAi(getSample)`，可注入 fake sample；`src/platform/artifact/index.ts` 用 `claude.use("sample")` 連線並記住結果，寫法比照 db。
- `status()`：`sample` 為 `null`、`limits()` 沒有 `images` 或 `limits()` 失敗時回 `{ ok: false }`，UI 依原流程降級成只取色。
- `analyzeTheme()`：prompt 是 `buildPrompt()` 後面接上 `aiJsonSchema()`，並要求只輸出 JSON；呼叫 `sample.json(prompt, { images, signal, cache: false })`，回傳原始值。`fromAiOutput` 與 `ThemeDraftSchema` 驗證留在 `analyze.ts`，與本機版一致。不自行做逾時。
- 錯誤對應：`cancelled` → `CANCELLED`；`not_granted`、`sampling_disabled`、`not_declared`、`capability_disabled`、`capability_removed`、`images_unavailable`、`session_expired` → `FORBIDDEN`；`invalid_json`、`empty_completion` → `INVALID_OUTPUT`；`rate_limited` → 新增的 `RATE_LIMITED`（不重試，請使用者稍後再試）；`image_rejected`、`prompt_too_large`、`invalid_request`、`transform_error` → `BAD_REQUEST`；其他 → `UNKNOWN`。
- 決定：`AiError` 新增 `forUser` 參數。`analyze.ts` 原本一律用固定訊息表，例如 `FORBIDDEN` 會顯示「橋接拒絕了這個請求」，不適用 artifact。現在 `forUser` 的錯誤直接顯示中文訊息，本機 bridge 的錯誤維持原樣。
- 驗證：`npx vitest run` 195 個測試通過，`sampleAi.test.ts` 先確認失敗才實作；`npx tsc --noEmit` 沒有錯誤；`build:artifact`（689,382 bytes）與 `build:local` 都通過，local build 不含 sample 相關字串。
- artifact 實測（2026-12-19）：驗收 artifact `34d2c433-21b5-4ef8-b243-db331c4513f4` 先宣告 `{ db: {}, user: {}, sample: { images: true } }`，再更新成新 build（版本 `1797620371-5f1d`）。使用者用參考圖跑「從圖片產生 theme」，同意後拿到 Claude 判讀的 theme，可以套用。
