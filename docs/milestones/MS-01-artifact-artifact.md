---
id: MS-01
type: milestone
title: Artifact 版：單檔打包與 artifact 平台實作
status: done
implements: [ADR-003]
---

## Goal

把工具打包成單一 HTML，在 Claude artifact 裡執行，功能與本機版對齊：專案存檔、圖片轉 theme（含 Claude 判讀）、匯出 zip。依 ADR-003，只替換 `src/platform/artifact/` 的三個 port，app 其他程式碼不動。

完成條件：

- `npm run build:artifact` 產出單一 HTML，不含 bridge 等本機專用程式碼。
- 發布成 artifact 後，重新開啟仍能看到先前的專案。
- 在 artifact 內上傳參考圖，能拿到 Claude 判讀的 theme；不可用時降級成只取色。
- 能下載 zip；被拒或不支援時告知使用者並停止，不準備替代格式（runtime contract 的要求，見 SPEC-006 的 DownloadPort）。

能力依據：artifact runtime contract 0.2.111 的 `db`、`user`、`sample`、`downloads` capability（2026-12-19 以 `describe_capabilities` 查閱）。

## 完成紀錄

2026-12-21 完成，T-019～T-025 全部 done，SPEC-006 的驗收條件全部勾選。

- 單一 HTML、不含本機程式碼：T-023（`docs/evidence/T-023/`）。
- 重新開啟仍看得到專案：T-020 使用者實測。
- 參考圖取得 Claude 判讀的 theme、不可用時降級：T-021 使用者實測與單元測試。
- 下載 zip、被拒或不支援時告知：T-022 使用者實測與單元測試。
