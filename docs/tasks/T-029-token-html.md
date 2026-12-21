---
id: T-029
type: task
title: 元件詳細頁：變體、即時微調、Token 表、HTML 片段
status: done
priority: medium
assignee: claude
milestone: MS-02
implements: [SPEC-007]
depends: [T-028]
---

## Description

依 SPEC-007「元件詳細子畫面」實作：頂部資訊與動作、變體分頁與預覽舞台、只在這個畫面生效的樣式微調與狀態切換、Token 規格表、`renderToStaticMarkup` 產生的 HTML 片段與複製、「加入畫布」帶入目前的變體與微調、可展開的「所有組合」。

完成條件：SPEC-007 中關於詳細頁加入畫布、複製 HTML 的驗收條件通過。

## Log

- 2026-12-21 18:16 開始；先寫失敗測試：`src/library/detail.test.ts`（微調轉 overrides、Token 表解析與「已覆寫」、HTML 含 `tui-`、未知 type 導回元件庫）與 `catalog.test.ts`（加入畫布帶 props/overrides 且只一筆 history）
- 2026-12-21 18:18 新增 `src/library/detail.tsx`、`src/library/ComponentDetail.tsx`；`addComponent` / `addToCanvas` 接受初始 props 與 overrides；畫布的快速樣式 UI 抽成 `src/editor/panels/QuickStyleControls.tsx` 與詳細頁共用；`npx tsc --noEmit`、`npx vitest run`（45 檔 435 測試）通過
- 2026-12-21 18:19 瀏覽器驗證（暫時專案，驗完已刪除）：Chrome 中切到 elevated + 硬邊 2px 後按「加入畫布」，畫布新節點的 variant 為 elevated、陰影預設為硬邊 2px；「複製 HTML 程式碼」後 `pbpaste` 內容與 `<pre>` 相同（長度 280、雜湊一致）且含 `class="tui-`；app 內瀏覽器剪貼簿被拒時按鈕顯示「複製失敗」、`<pre>` 可整段選取；`#/`、`#/p/:id`、`#/p/:id/library`、`#/p/:id/library/Card` 的 computed font-family 為 Space Grotesk / Geist、header 框線 rgb(35,71,155)；`#/p/:id/library/Nope` 導回 `#/p/:id/library`
