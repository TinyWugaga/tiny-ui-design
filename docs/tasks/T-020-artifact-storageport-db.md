---
id: T-020
type: task
title: Artifact StoragePort：db 私有路徑存檔
status: todo
priority: high
assignee: claude
milestone: MS-01
implements: [ADR-003, ADR-004]
depends: [T-019]
---

## Description

用 artifact 的 `db` capability 實作 `StoragePort`，取代 `src/platform/artifact/index.ts` 目前存在記憶體 `Map` 的暫時實作。路徑、拆分方式與寫入順序依 ADR-004。

預定做法：

- meta 存在 `data/users/<uid>/<projectId>`，每個 artboard 存在 `.../<projectId>/artboards/<artboardId>`；`listProjects` 只讀 meta。
- 先寫有變動的 artboard（用 reference 比對），最後寫 meta；單一 artboard 超過 240 KiB 時回報錯誤。
- `claude.use("db")` 回傳 `null`（未登入、沒有權限）時，UI 顯示「無法存檔」，並提示改用匯出專案 JSON。
- 自動存檔沿用 editor 既有的 debounce，同一份 document 一次只寫一次。
- 讀取逾時或 `fromCache` 時不得把空清單當成「沒有專案」，也不得覆寫。

完成條件：單元測試用 fake db 涵蓋 list／load／save／delete、只寫變動的 artboard、寫到一半失敗時仍讀得到上一版，以及 `null` 降級；在真的 artifact 裡建專案、重新整理後專案還在。
