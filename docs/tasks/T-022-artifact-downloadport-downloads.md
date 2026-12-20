---
id: T-022
type: task
title: Artifact DownloadPort：downloads 存檔與分檔退路
status: todo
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
- T-019 實測 2 MB 的 `.zip` 可以存檔，一般下載沒有大小上限。只有收到 `rejected_extension` 或 `extension_not_enabled` 時，才改成逐檔下載 `.html` 與 `.md`（ADR-003 風險表的退路）。`declined` 不算錯誤，也不自動重試；`rate_limited` 提示稍後再試。

完成條件：單元測試涵蓋成功、被拒與 `null`；在真的 artifact 下載 zip（或退路的分檔）並確認內容與本機版匯出一致。
