---
id: T-021
type: task
title: Artifact AiPort：用 sample 分析參考圖
status: todo
priority: high
assignee: claude
milestone: MS-01
implements: [ADR-003]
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
