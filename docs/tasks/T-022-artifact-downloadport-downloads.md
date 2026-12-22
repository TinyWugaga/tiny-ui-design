---
id: T-022
type: task
title: Artifact DownloadPort：downloads 存檔
status: done
priority: medium
assignee: claude
milestone: MS-01
implements: [ADR-003, SPEC-006]
depends: [T-019]
---

## Description

依 SPEC-006 的「DownloadPort（downloads）」，用 artifact 的 `downloads` capability 實作 `DownloadPort`，取代目前直接用 `anchorDownload` 的做法（artifact 的 iframe 裡用 `<a download>` 不一定有效）。

預定做法：

- `claude.use("downloads")` 為 `null` 時隱藏匯出按鈕或顯示原因。
- 使用者拒絕或 `save` 被拒時丟出可辨識的錯誤，匯出對話框顯示訊息，不當成成功。
- T-019 實測 2 MB 的 `.zip` 可以存檔，一般下載沒有大小上限。收到 `rejected_extension` 或 `extension_not_enabled` 時告知使用者並停止，不做逐檔退路（runtime contract 要求，見 SPEC-006）。`declined` 不算錯誤，也不自動重試；`rate_limited` 提示稍後再試。

完成條件：單元測試涵蓋成功、被拒與 `null`；在真的 artifact 下載 zip 並確認內容與本機版匯出一致。

## 實作紀錄

- 模組：`src/platform/artifact/downloads.ts` 的 `createDownloads(getDownloads)`，可注入 fake；`src/platform/artifact/index.ts` 用 `claude.use("downloads")` 連線並記住結果。`ports.ts` 新增 `DownloadError` 與 `DownloadErrorCode`。
- 錯誤對應照 SPEC-006：`declined`→`DECLINED`、`rejected_extension`／`extension_not_enabled`→`UNSUPPORTED_TYPE`、`rate_limited`→`RATE_LIMITED`、lifecycle 類與不認得的錯誤碼→`UNAVAILABLE`、呼叫端錯誤（`too_large`、`bad_request` 等）→`UNKNOWN`。不重試。
- 不做逐檔退路：2026-12-20 查 runtime contract 0.2.111，`extension_not_enabled` 會同時關掉 `zip` 與 `html`，規格要求告知並停止。
- `claude.use("downloads")` 為 `null` 時沒有隱藏按鈕，改成按下後顯示「這個環境無法下載檔案」；`use()` 要等 viewer 回應才 resolve，先隱藏會讓按鈕晚出現。
- 呼叫端：`ExportDialog` 遇到 `DECLINED` 保持開啟、不顯示錯誤，其他錯誤顯示在對話框；`downloadText`（專案與 theme JSON）失敗時用新增的 `noticeDialog`（只有「知道了」）顯示，`DECLINED` 不顯示。
- 驗證：`src` 201 項測試、`tsc`、`build:local`、`build:artifact`（690.8 KB）通過；artifact 產物不含 anchor 下載，local 產物不含 downloads 程式。本機瀏覽器以替換的 port 走過匯出成功、拒絕、zip 被擋與 JSON 失敗通知。
- artifact 實測（2026-12-20，使用者）：驗收 artifact 宣告 `{db, user, sample: {images: true}, downloads: true}`，下載匯出 zip 與專案 JSON 都正常。
