---
id: T-027
type: task
title: 畫布改版：子工具列、左欄搜尋與 icon、右欄快速樣式
status: done
priority: high
assignee: claude
milestone: MS-02
implements: [SPEC-007]
depends: [T-026]
---

## Description

依 SPEC-007「畫布子畫面」實作：子工具列（頁面分頁、選取摘要、儲存狀態、undo/redo、縮放），移除 footer；畫布空白處改為 `retro-grid-bg`；左欄加入搜尋、icon 與提示框；右欄加入標題與刪除鈕，以及背景色票、陰影預設、圓角滑桿三個快速控制（滑桿拖曳合併成一筆 history）。

完成條件：SPEC-007 中關於左欄搜尋、快速樣式、刪除鈕、選取座標的驗收條件通過。

## Log

- 2026-12-21 18:09 新增 `src/editor/quickStyle.ts`（元件搜尋、背景色票、陰影預設、圓角滑桿、選取摘要），先寫 `quickStyle.test.ts` 看到失敗再實作，6 個測試通過；圓角滑桿以 store 的 `begin`/`end` transaction 包住整次拖曳，不依賴 500ms mergeKey 視窗
- 2026-12-21 18:09 子工具列加入選取摘要；畫布背景改 `retro-grid-bg`；Workspace、左右欄、元件／圖層／屬性／Theme 面板、fields、ZoomControls 改 retro 樣式；右欄加「即時設計屬性」標題與刪除鈕；ShadowField 對自訂 raw 陰影顯示「自訂」
- 2026-12-21 18:09 驗證：`npx tsc --noEmit` 通過、`npx vitest run` 43 檔 / 421 測試通過；dev server 實際操作：搜尋「in」只剩 Input、清空回 12 個；點 primary 色票與「硬邊 4px」寫入正確值；滑桿從 0 拖到 16 只增加一筆「修改圓角」history，undo 還原；刪除鈕刪除後 undo 還原；拖曳節點時子工具列座標逐步更新（560,422 → 632,458 → 720,512 → 776,512）；console 無錯誤
