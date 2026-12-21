---
id: T-028
type: task
title: 專案內元件庫：風格解析面板、分類、搜尋、加入畫布
status: todo
priority: high
milestone: MS-02
implements: [SPEC-007]
depends: [T-026]
---

## Description

依 SPEC-007「元件庫子畫面」實作：`ComponentDef.category`；風格解析面板（色票切換 theme、風格摘要、更換參考圖）；分類目錄與數量；搜尋；元件卡片網格（套用 active theme，列出 variant）；「加入畫布」（必要時先新增 Desktop 畫板，切回畫布並選取）。舊的 `LibraryPage` 只保留 `ComponentMatrix`，給 T-029 使用。

完成條件：SPEC-007 中關於分類、搜尋、色票切換、加入畫布的驗收條件通過。
