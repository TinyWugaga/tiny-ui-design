---
id: T-009
type: task
title: 鍵盤快捷鍵、複製貼上與疊放順序
status: done
priority: medium
assignee: claude
implements: [SPEC-003]
depends: [T-007]
---

## Description

實作 SPEC-003 互動表中的鍵盤操作：方向鍵微調（500ms 內合併 history）、刪除、Cmd+D、Cmd+C／V（app 內剪貼簿）、Cmd+] / [、Cmd+Z／Shift+Z。文字輸入框聚焦時不觸發。

完成條件：逐一手動驗證每個快捷鍵；在屬性面板輸入框打字時快捷鍵不作用。

## 實作紀錄

- 指令集中在 `src/editor/commands.ts`，鍵盤處理 `handleEditorKey()` 由 `Workspace` 掛上；焦點在 input、textarea、select、contentEditable 時一律略過（`isTypingTarget`）。
- 方向鍵微調以「選取內容」當 `mergeKey`，500ms 內連按合併成一筆 history；選取 artboard 時方向鍵移動 artboard。
- 刪除含元件的 artboard 會先確認；Cmd+D 插在原 node 之後並偏移 16px；Cmd+V 貼到目前目標 artboard，每次再貼多偏移 16px。
- Cmd+] / Cmd+[ 在同層內上下移一層。
- 修正：Cmd+D 一開始對 immer draft 做 `structuredClone` 會丟例外，改成從原始文件複製；已補 `commands.test.ts`（5 項）防止回歸。
- 驗證（瀏覽器派送鍵盤事件）：→→ 與 Shift+↓ 合併成 1 筆；停 600ms 後再按算新的一筆；Cmd+] / [、Cmd+C／V／V、Backspace、Cmd+Z 結果正確；焦點在 input 時 →、Backspace、Cmd+Z、Cmd+D 都不影響文件。
