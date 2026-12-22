---
id: T-019
type: task
title: Spike：驗證 artifact 能力上限並定案儲存方式
status: done
priority: high
assignee: claude
milestone: MS-01
implements: [ADR-003]
---

## Description

在動手實作三個 port 之前，用最小的測試 artifact 確認 ADR-003 風險表裡的未知數，並把儲存方式寫成 ADR-004。

要確認的事：

- `db` 單一 document 的大小上限，以及一個 200 元件的專案 JSON 有多大，決定一個專案存成一份 document 還是拆成多份（例如每頁一份）。
- 寫入頻率限制：自動存檔的 debounce 要多長。
- 參考圖：`db` 不能放 base64 圖片，要改用 `assets` 上傳後存 id，還是只存縮圖或不存原圖。
- `sample` 的 `images` 是否可用（`sample.limits()`）、圖片大小上限、`sample.json` 能不能直接回傳符合 ThemeDraft schema 的結果。
- `downloads.save` 能不能存 `.zip`，大小上限多少。
- 目前 `build:artifact` 產物的體積。

候選方案比較：`db`（`data/users/<id>/` 私有路徑，需要 `user` capability）與 `artifact.publish`（把狀態嵌進 HTML 重新發布）。後者每次存檔都會讓所有開啟中的視窗重新載入，也會產生大量版本，預計不採用，要在 ADR 裡寫明理由。

完成條件：上面每一項都有實測數字或明確結論，記錄在本卡的實作紀錄；ADR-004 寫好儲存方式與參考圖的處理方式；T-020～T-022 依結論調整描述。

## 實作紀錄

- 方法：先讀 runtime contract 0.2.111 的型別定義（2026-12-19 以 `describe_capabilities` 查閱），再建一個只有擁有者看得到的實測 artifact「Artifact 能力實測」（slug `fa81a952-4b29-408d-9bf9-facaeefa055e`），由使用者按按鈕執行，結果存在該 artifact 的 `spike/*`。專案 JSON 大小與 build 產物在本機量測。
- `db`：
  - 單一 document 255 KiB 寫入成功，300 KiB 回 `invalid_argument`；型別定義寫明上限 256 KiB、32 層。整個 db 上限 25,000 份 document、100 MB，每個 view 最多 64 個訂閱。
  - 50 KiB 寫同一份 document，連續 40 次：總共 15.2 s、中位數 325 ms、最慢 1,581 ms，沒有出現 `resource_exhausted`。8 份 document 平行寫入共 3.2 s，全部成功。
  - `user.id()` 有值，可以用 `data/users/<id>/` 私有路徑。
- 專案大小：每個元件約 254 B；1 個 artboard 200 個元件 51 KB；3 頁 × 2 artboard × 200 元件、3 套 theme 共 305 KB，超過單一 document 上限。結論寫在 ADR-004：依 artboard 拆分。
- 參考圖：`Project` 不存圖片，所以不需要 `assets`。
- `sample`：`limits()` 回傳最多 4 張圖、每張 20 MB、jpeg／png／webp／gif，prompt 上限 262,144 bytes，支援 `quick`／`default`／`complex`／`inherit`。用本機版同一份 prompt，加上附在後面的 JSON Schema 呼叫 `sample.json`，204 KB 的 jpeg 花 5.6 s 回傳，結果通過 `ThemeDraftAiSchema` 與 `ThemeDraftSchema` 驗證。
- `downloads`：2,040,294 bytes 的 `.zip` 經使用者確認後回傳 `saved`，含確認時間共 9.0 s。`.zip` 在允許清單裡，一般下載沒有大小上限。
- `build:artifact`：單一 HTML 673,531 bytes（gzip 後 205,840 bytes），沒有 `@font-face`，也沒有 bridge、`analyze-theme`、`indexedDB` 字串。
- 對後續 Task 的調整：T-020 依 ADR-004 拆分；T-021 確認 `sample.json` 可用，但 schema 要寫在 prompt 裡；T-022 的分檔退路縮小到 `rejected_extension`／`extension_not_enabled`。
