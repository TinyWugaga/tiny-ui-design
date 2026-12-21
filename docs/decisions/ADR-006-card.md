---
id: ADR-006
type: adr
title: 元件擴充：視窗卡片、進度條、導覽列
status: accepted
date: 2026-12-21
relates: [ADR-005]
---

## Context

Stitch 設計稿（見 ADR-005）裡用到了一些現有 12 個元件做不出來的東西：帶 `_ ×` 標題列與底部按鈕列的視窗卡片、進度條、導覽列、帶 icon 的按鈕、資料表格、前置 icon 的輸入框，以及 Badge 的狀態圓點。

使用者在 2026-12-21 的取捨如下：

- 要做：視窗卡片、進度條、導覽列。導覽列是很常用的複合元件，做成元件可以省下自己組合的時間。
- 這次不做，但保留，之後可以考慮實作：icon 按鈕、資料表格、前置 icon 輸入框、Badge 狀態圓點。

## Decision

1. **視窗卡片做成 Card 的變體**，不新增元件類型。`variant` 加上 `window`，新增兩個 props：`showControls`（標題列的 `_ ×`）和 `actions`（底部按鈕列，以逗號分隔，空字串表示不顯示）。這樣既有 Card 的資料不需要遷移。
2. **新增 `Progress` 元件類型**。props：`label`、`value`（0–100）、`showValue`。
3. **新增 `Navbar` 元件類型（複合元件）**，用一個元件畫出品牌名稱、連結列與一顆動作按鈕。props：`brand`、`links`（逗號分隔）、`activeIndex`、`cta`（空字串表示不顯示）、`variant`（`default` / `filled`）。它是單一節點，不是由多個節點組成的群組，所以匯出時是一段固定結構的 HTML。
4. 延後的 4 項各開一張 `todo`、`priority: low` 的 Task 留在看板上，不排進 MS-02。

元件的結構、CSS 和匯出都照 ADR-001 的規則：純 CSS、只讀 `--tui-*`、外觀不依賴 JS 狀態。

## Consequences

- `ComponentType` enum 從 12 個變成 14 個。舊專案的 JSON 照樣通過驗證；新專案用舊版 app 開啟會驗證失敗，這可以接受，因為這是單人工具，不需要向下相容舊版 app。
- DESIGN.md 產生器、元件庫的分類、元件清單都要涵蓋新元件。
- Navbar 的連結數量只能整排調整，不能個別設定樣式。需要個別設定時，請使用者改用群組自己組合。
