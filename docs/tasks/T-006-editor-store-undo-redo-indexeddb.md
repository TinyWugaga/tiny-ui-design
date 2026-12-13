---
id: T-006
type: task
title: Editor store、undo/redo 與 IndexedDB 自動存檔
status: done
priority: high
assignee: claude
implements: [SPEC-001]
depends: [T-002]
---

## Description

實作 zustand store（`doc` 與 `ui` 分離）、`commit(label, recipe)` 以 immer patches 記錄 history、`begin/update/end` 交易合併、上限 200 筆。local `StoragePort` 用 idb，debounce 800ms 自動存檔，失敗顯示在狀態列。做一個最小專案清單頁：新增、開啟、刪除專案，並能新增頁面（驗證持久化與 undo 的垂直切片）。

完成條件：新增專案與頁面後重新整理內容仍在；新增頁面可 undo／redo；store 有單元測試涵蓋交易合併與 history 上限。

## 實作紀錄

- `commit(label, recipe, { mergeKey })`：同一個 `mergeKey` 在 500ms 內的連續 commit 會合併成一筆，給 T-009 的方向鍵微調用。
- 交易中呼叫 `commit` 會併入目前交易；另有 `cancel()` 可在拖曳中按 Esc 時還原，不留 history。
- 自動存檔只在同一份專案的 `doc` 變動時觸發，載入專案本身不觸發；存檔時才寫入 `updatedAt`，不進 history。
- 路由：`#/` 專案列表、`#/p/<id>` 編輯器、`#/library` 元件庫；T-002 的管線檢查頁已由專案列表取代。
- 驗證：store 測試 10 項，涵蓋交易合併、cancel、mergeKey、上限 200、自動存檔 debounce 與失敗狀態。瀏覽器實測：新增專案、新增兩個頁面、按鈕 undo／redo、⌘Z 之後重新整理，頁面數量正確還原，專案列表也看得到。
