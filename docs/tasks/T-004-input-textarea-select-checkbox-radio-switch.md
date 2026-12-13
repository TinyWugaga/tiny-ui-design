---
id: T-004
type: task
title: 表單類元件：Input、Textarea、Select、Checkbox、Radio、Switch
status: todo
priority: medium
assignee: claude
implements: [SPEC-002]
depends: [T-003]
---

## Description

依 T-003 建立的模式實作 6 個表單類元件，含各自的 props、variant、state；原生 input／textarea 加 readonly 與 tabindex=-1，Select 用 div 畫收合狀態。加入 library 頁。

完成條件：library 頁顯示 6 個元件的全部 variant × state；每個元件有 snapshot 測試；縮小到預設尺寸一半時內容不溢出框外。
