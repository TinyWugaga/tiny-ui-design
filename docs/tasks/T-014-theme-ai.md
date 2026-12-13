---
id: T-014
type: task
title: 圖片轉 theme（無 AI）：上傳、取色、只取色分配與預覽頁
status: todo
priority: medium
assignee: claude
implements: [SPEC-004]
depends: [T-004, T-005, T-012]
---

## Description

實作上傳（png/jpeg/webp、≤10MB、最多 3 張）、`OffscreenCanvas` 縮圖、OKLab k-means 取色（固定種子、合併相近色、輸出 8～12 色）、規則分配的只取色降級、ThemeDraft zod schema、預覽頁（參考圖、元件樣本、token 編輯、對比警告、套用／取消）。這張先讓整條流程在沒有 AI 的情況下可用。

完成條件：取色同圖重跑結果相同，合成純色圖片的單元測試通過；預覽頁可微調 token 並套用為新 theme（source: image）且成為目前 theme；對比不足顯示警告。
