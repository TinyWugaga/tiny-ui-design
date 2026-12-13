---
id: T-006
type: task
title: Editor store、undo/redo 與 IndexedDB 自動存檔
status: todo
priority: high
assignee: claude
implements: [SPEC-001]
depends: [T-002]
---

## Description

實作 zustand store（`doc` 與 `ui` 分離）、`commit(label, recipe)` 以 immer patches 記錄 history、`begin/update/end` 交易合併、上限 200 筆。local `StoragePort` 用 idb，debounce 800ms 自動存檔，失敗顯示在狀態列。做一個最小專案清單頁：新增、開啟、刪除專案，並能新增頁面（驗證持久化與 undo 的垂直切片）。

完成條件：新增專案與頁面後重新整理內容仍在；新增頁面可 undo／redo；store 有單元測試涵蓋交易合併與 history 上限。
