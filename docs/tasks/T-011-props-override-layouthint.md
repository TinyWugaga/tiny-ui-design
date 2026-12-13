---
id: T-011
type: task
title: 屬性面板：位置尺寸、元件 props、樣式 override、LayoutHint
status: done
priority: medium
assignee: claude
implements: [SPEC-003, SPEC-002]
depends: [T-007]
---

## Description

依選取類型顯示屬性面板：component（x/y/w/h、依 PropDef 產生欄位、override 欄位與「回到 theme」、顏色可選 token 或自訂色碼）、group（名稱、位置、LayoutHint）、artboard（名稱、斷點、尺寸、背景）、多選（數量與建立 group）。

完成條件：修改每類欄位後畫布即時反映且可 undo；「回到 theme」清除對應 override。

## 實作紀錄

- `src/editor/panels/PropertiesPanel.tsx` 依選取類型切換：component、group、artboard、多選；共用欄位元件在 `panels/fields.tsx`。
- 每個欄位修改都用 `mergeKey = <id>:<欄位>` commit，500ms 內連續輸入合併成一筆 history；數字欄位清空或超出範圍時不寫入，失焦後顯示回目前值。
- 顏色欄位：色塊（原生 color picker）＋ theme 色票下拉＋「自訂…」時顯示 hex 輸入框。圓角可選 theme token 或自訂 px；陰影可選 theme token 或「無」（`{ raw: 'none' }`）。
- 自行決定：group 的寬高由子元件決定（T-010 的正規化），屬性面板只開放位置，寬高唯讀顯示。
- 「回到 theme」（↺）只在該 override 有值時出現，按下刪除該欄位並產生一筆 history；artboard 背景也有同樣的按鈕。
- 驗證（瀏覽器派送 input／change 事件並讀 computed style）：x 連續輸入 4→40 合併成 1 筆；清空寬度不寫入；文字、variant 即時反映；背景 token（danger → rgb(220,38,38)）與自訂 #ff3366、邊框寬度／樣式、自訂圓角 2px、陰影 lg、字級 20、水平內距 30 都反映在畫布；7 個 ↺ 全部按下後 overrides 為空，computed style 全部回到原值；undo 還原最後一次清除。group 的佈局提示四個欄位與位置寫入正確；artboard 高度與背景可改、背景可回到 theme；多選顯示數量與建立群組按鈕；面板輸入框聚焦時 Backspace／方向鍵不觸發畫布快捷鍵。
