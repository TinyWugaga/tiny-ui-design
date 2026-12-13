---
id: T-011
type: task
title: 屬性面板：位置尺寸、元件 props、樣式 override、LayoutHint
status: todo
priority: medium
assignee: claude
implements: [SPEC-003, SPEC-002]
depends: [T-007]
---

## Description

依選取類型顯示屬性面板：component（x/y/w/h、依 PropDef 產生欄位、override 欄位與「回到 theme」、顏色可選 token 或自訂色碼）、group（名稱、位置、LayoutHint）、artboard（名稱、斷點、尺寸、背景）、多選（數量與建立 group）。

完成條件：修改每類欄位後畫布即時反映且可 undo；「回到 theme」清除對應 override。
