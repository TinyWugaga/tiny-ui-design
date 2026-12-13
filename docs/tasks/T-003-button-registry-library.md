---
id: T-003
type: task
title: Button 元件、元件 registry 與 library 預覽頁
status: todo
priority: high
assignee: claude
implements: [SPEC-002]
depends: [T-002]
---

## Description

建立 `ComponentDef`／`PropDef`、`src/components/registry.ts`，實作 Button 的所有 variant × size × state，CSS 只用 `var(--tui-*)` 與 `--tui-c-*`，並以 `?raw` 匯入。實作 StyleValue → CSS 的轉換與 override → 元件變數的 inline style。建立 `/#/library` 頁，可切換 theme（先用 Neutral 與一套手寫測試 theme）。加上掃描元件 CSS 寫死色碼／圓角／陰影的測試。這張建立的模式是後續 11 個元件的範本。

完成條件：library 頁顯示 Button 全部組合，切換 theme 即時改變；套用與清除各種 override 有效；`renderToStaticMarkup` snapshot 不含事件屬性或 script；寫死值掃描測試通過。
