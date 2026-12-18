---
id: MS-01
type: milestone
title: Artifact 版：單檔打包與 artifact 平台實作
status: planned
implements: [ADR-003]
---

## Goal

把工具打包成單一 HTML，在 Claude artifact 裡執行，功能與本機版對齊：專案存檔、圖片轉 theme（含 Claude 判讀）、匯出 zip。依 ADR-003，只替換 `src/platform/artifact/` 的三個 port，app 其他程式碼不動。

完成條件：

- `npm run build:artifact` 產出單一 HTML，不含 bridge 等本機專用程式碼。
- 發布成 artifact 後，重新開啟仍能看到先前的專案。
- 在 artifact 內上傳參考圖，能拿到 Claude 判讀的 theme；不可用時降級成只取色。
- 能下載 zip；zip 被拒或不支援時，能逐檔下載 HTML 與 DESIGN.md。

能力依據：artifact runtime contract 0.2.111 的 `db`、`user`、`sample`、`downloads` capability（2026-12-19 以 `describe_capabilities` 查閱）。
