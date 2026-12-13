---
id: T-009
type: task
title: 鍵盤快捷鍵、複製貼上與疊放順序
status: todo
priority: medium
assignee: claude
implements: [SPEC-003]
depends: [T-007]
---

## Description

實作 SPEC-003 互動表中的鍵盤操作：方向鍵微調（500ms 內合併 history）、刪除、Cmd+D、Cmd+C／V（app 內剪貼簿）、Cmd+] / [、Cmd+Z／Shift+Z。文字輸入框聚焦時不觸發。

完成條件：逐一手動驗證每個快捷鍵；在屬性面板輸入框打字時快捷鍵不作用。
