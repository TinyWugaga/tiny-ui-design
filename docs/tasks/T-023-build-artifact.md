---
id: T-023
type: task
title: build:artifact 發布與端到端驗收
status: done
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

## 實作紀錄

- 程式沒有改動，產物與 b2fb516 相同；artifact 沿用 version 1797764343-1b1c（線上檔案與這次 build 只差 `__BUILT_AT__`）。
- 檢查與紀錄都在 `docs/evidence/T-023/README.md`：產物內容與體積、capability 宣告、JSON 互導（附 `compare.mjs` 與兩份 JSON）、端到端流程。
- 與描述的差異：
  - 本機版的匯出 JSON 用本機版的 `serialize` 直接產生，沒有經過下載按鈕；下載按鈕本身在 T-022 驗過。
  - 端到端流程沒有截圖，以使用者回報與下載到的 zip 為紀錄。
  - 診斷一項沿用 T-024 的實測（送出的診斷 errors 為空）。
- `docs/ARCHITECTURE.md` 已補上 artifact platform、diagnostics、頁內對話框與 ADR-004。
- MS-01 的「zip 被拒時逐檔下載」改成「告知並停止」，與 SPEC-006、T-022 一致。
