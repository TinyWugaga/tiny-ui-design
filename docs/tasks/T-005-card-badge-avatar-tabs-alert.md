---
id: T-005
type: task
title: 展示類元件：Card、Badge、Avatar、Tabs、Alert
status: done
priority: medium
assignee: claude
implements: [SPEC-002]
depends: [T-003]
---

## Description

依 T-003 的模式實作 5 個展示類元件；Tabs 的 items 用逗號分隔字串，Avatar 只顯示縮寫。加入 library 頁。

完成條件：library 頁顯示 5 個元件的全部 variant；每個元件有 snapshot 測試；縮小到預設尺寸一半時內容不溢出框外。

## 實作紀錄

- Badge 的 success／warning／danger 與 Alert 的四種 variant 用 `color-mix()` 由狀態色與背景色推導淡底與文字色，不寫死顏色。
- Tabs 的 underline 用 border（不用 box-shadow），避免違反「陰影不寫死 px」的掃描規則。
- Avatar 縮寫最多取前 3 個字元。
- Card、Alert 的內文最多顯示 4 行，超過以 `-webkit-line-clamp` 截斷。
