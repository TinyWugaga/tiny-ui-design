---
id: T-028
type: task
title: 專案內元件庫：風格解析面板、分類、搜尋、加入畫布
status: done
priority: high
assignee: claude
milestone: MS-02
implements: [SPEC-007]
depends: [T-026]
---

## Description

依 SPEC-007「元件庫子畫面」實作：`ComponentDef.category`；風格解析面板（色票切換 theme、風格摘要、更換參考圖）；分類目錄與數量；搜尋；元件卡片網格（套用 active theme，列出 variant）；「加入畫布」（必要時先新增 Desktop 畫板，切回畫布並選取）。舊的 `LibraryPage` 只保留 `ComponentMatrix`，給 T-029 使用。

完成條件：SPEC-007 中關於分類、搜尋、色票切換、加入畫布的驗收條件通過。

## Log

- 2026-12-21 18:11 `ComponentDef.category` 與 `src/components/categories.ts`（key、中文 label）；先寫 `src/library/catalog.test.ts`（分類計數、分類加搜尋、加入畫布含無畫板）確認 5 個失敗，再實作 `catalog.ts` 轉綠
- 2026-12-21 18:12 新增 `src/library/LibraryView.tsx` 取代占位畫面；`ComponentMatrix` 搬到 `src/library/ComponentMatrix.tsx`，刪除 `src/pages/LibraryPage.tsx`（src 內無其他引用、無測試依賴）
- 2026-12-21 18:14 驗證：`npx tsc --noEmit` 通過、`npx vitest run` 44 檔 426 測試通過；dev server 用暫時專案逐條驗證「表單控制」6 個且搜尋 switch 只剩 Switch、點色票標題／卡片 primary 色／header 主題標籤跟著換且 ⌘Z 還原、Button 加入畫布後回 `#/p/:id` 並選取 Button 1、刪光畫板後加入 Card 會先建 Desktop 畫板；`#/p/:id/library` 的 font-family 為 Space Grotesk／Geist／Geist Mono、面板框線為鈷藍。暫時專案已刪除。字型驗收條件涵蓋的詳細頁仍是占位（T-029），該條未勾
