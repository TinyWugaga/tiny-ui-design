---
id: T-017
type: task
title: 產生 DESIGN.md
status: todo
priority: medium
assignee: claude
implements: [SPEC-005]
depends: [T-016]
---

## Description

實作 `src/export/designMd.ts`：先重讀 google-labs-code/design.md 的規格確認欄位與章節名稱，再產生 YAML 前置（colors、typography、rounded、spacing、components 只列用到的元件與 variant、omitted）與本文章節（Overview、Colors、Typography、Layout、Elevation & Depth、Shapes、Components、自訂 Screens），放進 zip。

完成條件：YAML 可被 parser 解析且欄位符合規格 schema（有官方 linter 時通過 lint）；章節順序正確；Layout 列出每個 group 的方向、間距與窄螢幕行為；hidden node 不出現在 Screens。
