---
id: T-010
type: task
title: 多選、group 與圖層面板
status: done
priority: medium
assignee: claude
implements: [SPEC-003]
depends: [T-007]
---

## Description

Shift＋點擊多選（畫布與圖層面板）、多選一起拖曳、Cmd+G 建立 group（bounds 由 children 聯集重算）、Cmd+Shift+G 解散且子元件位置不變、雙擊進入 group。圖層面板顯示 artboard → node 樹，可改名、同層拖曳排序、切換 hidden，與畫布選取同步。

完成條件：建立、移動、進入、解散 group 的行為正確並可 undo；圖層面板操作與畫布同步。

## 實作紀錄

- Group 純函式在 `src/model/groups.ts`（`groupSiblings`、`ungroupAt`、`normalizeGroups`、`pruneEmptyGroups`），5 項單元測試。
- 自行決定：store 在每次 `commit` 與 transaction `end()` 時呼叫 `normalizeTree()`，把 group bounds 重算成 children 聯集並移除空 group。正規化的 patch 併入同一筆 history，所以 undo 會一起還原。這樣移動或刪除子元件後 group 外框永遠正確，不必在每個指令各自處理。
- 只有同一父層的 node 能建立 group；group 放在被選 node 中最上層的位置。
- 「進入 group」用 `ui.enteredGroupId` 表示：雙擊 group 進入並選取游標下的子元件；Esc 退出並選回 group；點到 group 外的 node 或背景自動退出。在圖層面板點子元件也會進入它的 group。
- 圖層面板與元件面板放在左側分頁；圖層由上到下是前到後。拖曳排序只允許同層，拖到某列就移到那列的位置；跨父層拖曳不動作。改名用雙擊，Enter 或失焦確認、Esc 取消。
- 驗證（瀏覽器派送事件）：Shift＋點擊選 3 個並一起拖曳；Cmd+G 後 3 個元件 world 座標不變、group 外框 469×181；拖曳 group 後子元件一起位移 30；雙擊進入並拖曳 Card，group 高度重算成 241、Card world 座標正確；Esc 退回 group；Cmd+Shift+G 後子元件 world 座標不變且 3 個被選取；undo 依序還原解散、子元件移動、group 移動、建立。圖層面板：點子元件同步畫布選取框、Shift 多選、畫布選取同步高亮、改名（輸入框內 Backspace 不刪元件）、隱藏後畫布移除、同層拖曳排序、跨父層拖曳被拒絕。
