---
id: T-023
type: task
title: build:artifact 發布與端到端驗收
status: todo
priority: medium
assignee: claude
milestone: MS-01
implements: [ADR-003, SPEC-006]
depends: [T-020, T-021, T-022, T-024]
---

## Description

把 `build:artifact` 的單檔產物發布成 artifact，宣告需要的 capability，從頭跑一次主要流程。

步驟：

- 確認產物不含 `bridge/` 與 local platform 的程式碼；記錄檔案體積，字體不內嵌（ADR-003 風險表）。
- 發布後宣告 capability（依 T-020～T-022、T-024 實際用到的，照 SPEC-006 的「capability 宣告」：`db`（含 diagnostics rules）、`user`、`sample`（`images: true`）、`downloads`，不宣告 `ui`）。
- 端到端流程：新增專案 → 上傳參考圖產生 theme → 拖幾個元件 → 重新整理確認存檔 → 匯出 zip。
- 本機版與 artifact 版互相匯入匯出專案 JSON，內容一致。
- 診斷：觸發一個錯誤後按「送給 Claude 檢查」，Claude 用 `db_list` 讀到該筆錯誤（T-024）。
- 更新 `docs/ARCHITECTURE.md`：artifact platform 的實作與 capability。

完成條件：上述每一步都有截圖或紀錄放在 `docs/evidence/T-023/`；MS-01 的完成條件逐條勾選。
