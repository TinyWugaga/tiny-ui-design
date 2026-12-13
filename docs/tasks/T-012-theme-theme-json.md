---
id: T-012
type: task
title: Theme 面板與專案／theme JSON 匯入匯出
status: done
priority: medium
assignee: claude
implements: [SPEC-003, SPEC-001]
depends: [T-007]
---

## Description

Theme 面板：清單、切換、複製、刪除（Neutral 不可刪）、token 編輯器（色彩、圓角、陰影、字型組合、字級、密度），修改即時反映並進 history。實作專案 `.tui.json` 與 theme `.theme.json` 的匯出與匯入：zod 驗證、schemaVersion 檢查、錯誤欄位路徑提示、匯入時重新產生 id。

完成條件：修改 token 畫布即時更新且可 undo；專案匯出再匯入內容一致；格式錯誤檔案顯示欄位路徑且不改動現有資料；theme JSON 匯入後出現在清單。

## 實作紀錄

- 匯入匯出邏輯在 `src/model/io.ts`（`parseProjectJson`、`parseThemeJson`、`regenerateIds`、`serialize`、檔名處理），6 項單元測試；theme 指令在 `src/editor/themeCommands.ts`，3 項單元測試。
- 錯誤訊息格式：「欄位 <路徑>：<zod 訊息>」，只列第一個錯誤；`schemaVersion` 比目前新時，先於 schema 驗證就拒絕。
- 匯入專案會重新產生所有 id（專案、theme、頁面、artboard、node），並把 `activeThemeId` 對應到新的 theme id；`updatedAt` 設為匯入時間。
- 自行決定：
  - 匯入或複製 theme 後直接設為目前 theme；複製 preset 得到的副本 `source` 記為 `import`。
  - 「不可刪除」以 id 判斷（`preset-neutral`），而且專案至少保留一個 theme；刪除目前使用中的 theme 時改用 Neutral。
  - 專案匯入入口放在專案列表頁，匯出按鈕放在編輯器頂列。
  - 「從圖片產生」入口留到 T-014 一起做。
- 驗證（瀏覽器；以攔截 `input[type=file]` 與下載連結的方式代替真實檔案對話框）：改 primary、rounded.md、字型、密度後畫布即時更新，每項一筆 history，undo／redo 正確。複製、改名、匯出 theme JSON；改內容後匯入，出現在清單並套用；`rounded.md` 型別錯誤的 theme 顯示欄位路徑且 theme 清單不變；刪除使用中的 theme 後回到 Neutral，Neutral 的刪除鈕停用。匯出專案 JSON 後在列表頁匯入：寬度為負的檔案顯示 `pages.0.artboards.0.nodes.0.width` 且專案數不變；schemaVersion 9 被拒；正確檔案匯入後多一個專案，排序 key 後內容與原專案相同（id 除外），開啟後 theme 與 5 個 node 正確。
