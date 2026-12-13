---
id: T-010
type: task
title: 多選、group 與圖層面板
status: todo
priority: medium
assignee: claude
implements: [SPEC-003]
depends: [T-007]
---

## Description

Shift＋點擊多選（畫布與圖層面板）、多選一起拖曳、Cmd+G 建立 group（bounds 由 children 聯集重算）、Cmd+Shift+G 解散且子元件位置不變、雙擊進入 group。圖層面板顯示 artboard → node 樹，可改名、同層拖曳排序、切換 hidden，與畫布選取同步。

完成條件：建立、移動、進入、解散 group 的行為正確並可 undo；圖層面板操作與畫布同步。
