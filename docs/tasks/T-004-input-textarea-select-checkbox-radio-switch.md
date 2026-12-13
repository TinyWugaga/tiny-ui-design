---
id: T-004
type: task
title: 表單類元件：Input、Textarea、Select、Checkbox、Radio、Switch
status: done
priority: medium
assignee: claude
implements: [SPEC-002]
depends: [T-003]
---

## Description

依 T-003 建立的模式實作 6 個表單類元件，含各自的 props、variant、state；原生 input／textarea 加 readonly 與 tabindex=-1，Select 用 div 畫收合狀態。加入 library 頁。

完成條件：library 頁顯示 6 個元件的全部 variant × state；每個元件有 snapshot 測試；縮小到預設尺寸一半時內容不溢出框外。

## 實作紀錄

- 把 T-003 的 `.tui-c` 拆成兩層：`.tui-c` 管尺寸、字型、文字色；`.tui-surface` 管底色、邊框、圓角、陰影、padding。表單類元件的 override 作用在輸入框本體（`.tui-field__control`、勾選框、開關軌道），標籤不吃底色與邊框。
- Input 的 `helperText` 是新增的 prop（Spec 只寫「error 時顯示 helperText」，沒列在 props）。
- Checkbox／Radio／Switch 預設 `checked: true`，library 頁以 `checked=true/false` 兩列呈現。
- 縮小到一半時優先保留輸入框本體（`min-height: min(2.25em, 100%)`），標籤被擠掉；所有元件根元素 `overflow: hidden`，不會溢出框外。
- 驗證：library 頁 12 個元件的 override 全開後外觀改變、清除後完全還原（瀏覽器 computed style 比對）；沒變化的欄位都是原本就相同的值，例如 Avatar 本來就是全圓角。
