---
id: T-030
type: task
title: DESIGN.md 預覽與複製
status: todo
priority: medium
milestone: MS-02
implements: [SPEC-007]
depends: [T-026]
---

## Description

依 SPEC-007「匯出」一節：header 的「匯出 DESIGN.md」打開預覽對話框，內容與 zip 裡的 DESIGN.md 相同，提供複製與下載（`platform.download`）。剪貼簿被拒時要顯示「複製失敗」。

完成條件：預覽內容與 zip 裡的 `DESIGN.md` 逐字相同（用單元測試比對同一個產生函式的輸出），並在瀏覽器實際操作過。
