---
id: T-031
type: task
title: Card window 變體
status: done
priority: high
assignee: claude
milestone: MS-02
implements: [SPEC-008]
depends: [T-026]
---

## Description

依 SPEC-008「Card（擴充）」：新增 `window` 變體、`showControls`、`actions`，以及對應的 CSS、snapshot 測試、DESIGN.md 描述。

完成條件：SPEC-008 中關於 Card window 的驗收條件通過。

## Log

- 2026-12-21 18:28 Card 加上 `window` 變體、`showControls`、`actions`：`.tui-card__chrome` 標題列（secondary/surface 50% 混色、mono 標題、`_ ×` 16px 方框）、`.tui-card__body`、`.tui-card__actions`（沿用 `tui-button--outline/primary` + `sm`）。base.css 讓巢狀 `.tui-c` 重設 `--tui-c-*`，Card 的 override 不會漏到按鈕上。
- 2026-12-21 18:28 匯出：`usedComponentTypes` 依 `NESTED_TYPES` 把 Card 的按鈕列算成用到 Button，`componentCss` 因此帶上 button.css；沒有 actions 時不帶。DESIGN.md 新增 `card-window`、`card-window-chrome` token，有 actions 時加上 `button-primary`／`button-outline`／`button-sm`。`DESCRIPTIONS.Card` 補上 window 說明。
- 2026-12-21 18:28 測試：先寫失敗測試再實作；snapshot 涵蓋 window 有無 controls、有無 actions、outlined + actions；io 測試涵蓋舊 Card JSON 通過 `parseProjectJson`、window props 存檔重載保留；html 測試涵蓋 CSS 只含用到的檔。`npm run typecheck`、`npx vitest run`（46 檔、450 測試）全過。
- 2026-12-21 18:28 瀏覽器驗證（暫時專案 tmp-T031，驗完已刪除）：Card 改 window、actions 設「略過, 套用」，標題列有 `_ ×`、下方兩顆按鈕，後者 primary；陰影 4px 4px 0 border 色；override 背景／padding／陰影只作用在卡片本身；重新整理後 props 保留；元件庫預覽與詳細頁變體分頁出現 window。以 `buildExport` + `zipBundle` 解壓出的 HTML 在瀏覽器開啟，外觀與畫布一致，CSS 含 base/display/button、不含 field/choice。
- 2026-12-21 18:28 SPEC-008 只勾「Card 改成 window」這一條；「舊 JSON」「存檔重載」「匯出一致」「DESIGN.md」與 typecheck/snapshot 條件等 Progress、Navbar 完成後再勾，Card 部分已如上驗證。
