---
id: T-014
type: task
title: 圖片轉 theme（無 AI）：上傳、取色、只取色分配與預覽頁
status: done
priority: medium
assignee: claude
implements: [SPEC-004]
depends: [T-004, T-005, T-012]
---

## Description

實作上傳（png/jpeg/webp、≤10MB、最多 3 張）、`OffscreenCanvas` 縮圖、OKLab k-means 取色（固定種子、合併相近色、輸出 8～12 色）、規則分配的只取色降級、ThemeDraft zod schema、預覽頁（參考圖、元件樣本、token 編輯、對比警告、套用／取消）。這張先讓整條流程在沒有 AI 的情況下可用。

完成條件：取色同圖重跑結果相同，合成純色圖片的單元測試通過；預覽頁可微調 token 並套用為新 theme（source: image）且成為目前 theme；對比不足顯示警告。

## 實作紀錄

- 模組：`src/theme-gen/color.ts`（sRGB↔OKLab、WCAG 對比）、`palette.ts`（取樣、k-means++ 固定種子 42、合併 ΔE < 0.04）、`image.ts`（檔案驗證、`createImageBitmap` + `OffscreenCanvas` 縮到長邊 1568）、`draft.ts`（`ThemeDraftSchema`、只取色分配、對比警告、轉成 Theme）、`analyze.ts`（AI／只取色流程與錯誤碼對應）、`ThemeFromImageDialog.tsx`（上傳、分析、預覽、套用）。單元測試 12 項，包含以合成純色色塊圖驗證抽到對應顏色與佔比、同圖重跑結果相同。
- 入口：Theme 面板的「從圖片產生…」。預覽的 token 編輯器重用 Theme 面板的 `TokenEditor`，改成接受 `onEdit` callback，所以預覽中的修改只存在對話框的本地狀態，套用時才進 history。
- 自行決定（需要確認）：
  - 色票數量：SPEC 寫「8～12 個」，但 k=10 加上合併後最多 10 色；圖中可區分的顏色少於 8 時（例如只有 4 色的截圖）就輸出較少，不硬補顏色。
  - 背景規則：SPEC 寫「明度最高且佔比 ≥ 15% 的色」，實作成「佔比 ≥ 15% 的顏色中明度最高的」，所以深色介面截圖會得到深色背景；沒有任何顏色達 15% 時用 `#FFFFFF`。
  - 只取色分配會忽略佔比低於 1% 的顏色（多半是色塊邊緣的抗鋸齒雜色），避免雜色被選成 primary。這些顏色仍保留在色票裡交給 AI 參考。
  - `primaryForeground`／`secondaryForeground` 在只取色時改成白或黑中對比較高的那個；SPEC 原本沿用 Neutral，但 Neutral 的白色前景放在淺色 primary 上會不可讀。
- 驗證（瀏覽器，用 OffscreenCanvas 產生合成圖片並經由 file input 上傳）：AI 尚未接上時顯示「AI 不可用」並停用 AI 按鈕；GIF 被拒、第 4 張被拒並顯示原因；2000×1000 圖縮成 1568×784；只取色得到 `#F8FAFC 59.9%`、`#0F172A 20%`、`#7C3AED 11.9%`、`#F43F5E 8%` 與 3 個 0.1% 的邊緣雜色；12 個元件樣本以預覽 theme 渲染；改 primary、rounded.md 立即反映在樣本；text 改淺色時顯示對比警告；套用後新增 1 個 theme，`source: image`，成為目前 theme，畫布 primary 同步變更，`rationale` 不寫進 theme。
