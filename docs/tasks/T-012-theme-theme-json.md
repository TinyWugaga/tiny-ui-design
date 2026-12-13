---
id: T-012
type: task
title: Theme 面板與專案／theme JSON 匯入匯出
status: todo
priority: medium
assignee: claude
implements: [SPEC-003, SPEC-001]
depends: [T-007]
---

## Description

Theme 面板：清單、切換、複製、刪除（Neutral 不可刪）、token 編輯器（色彩、圓角、陰影、字型組合、字級、密度），修改即時反映並進 history。實作專案 `.tui.json` 與 theme `.theme.json` 的匯出與匯入：zod 驗證、schemaVersion 檢查、錯誤欄位路徑提示、匯入時重新產生 id。

完成條件：修改 token 畫布即時更新且可 undo；專案匯出再匯入內容一致；格式錯誤檔案顯示欄位路徑且不改動現有資料；theme JSON 匯入後出現在清單。
