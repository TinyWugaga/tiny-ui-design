---
id: T-025
type: task
title: 頁內對話框：取代 window.prompt／confirm
status: done
priority: high
assignee: claude
milestone: MS-01
implements: [ADR-003, SPEC-006]
---

## Description

artifact 的 sandbox 會擋掉 `alert`、`confirm`、`prompt`（artifact pages guide，2026-12-19 查閱），目前 5 個地方用原生對話框，在 artifact 裡全部失效：新增專案取名、刪除專案確認、刪除 theme 確認、自訂畫板尺寸、刪除含元件的畫板確認。

做法：

- 新增一個 promise 介面的對話框模組：`confirmDialog({ title, message, confirmLabel, danger })` 回傳 `Promise<boolean>`，`promptDialog({ title, label, defaultValue, validate })` 回傳 `Promise<string | null>`。狀態放在 zustand vanilla store，一次只顯示一個，其他排隊。
- `DialogHost` 掛在 `App` 最外層，樣式沿用 `ExportDialog`；Esc 取消、Enter 確認、開啟時聚焦輸入框或確認鈕；`validate` 回傳錯誤訊息時顯示在欄位下方，不關閉。
- 5 個呼叫點改用新介面；`deleteSelection` 改成 async（不需要確認時行為不變）。

完成條件：對話框 store 的單元測試（確認／取消／排隊／驗證）；本機瀏覽器實際走過 5 個流程；`src` 裡不再有 `window.prompt`、`window.confirm`、`window.alert`。

## 實作紀錄

- 模組：`src/ui/dialogs.ts`（zustand vanilla store；`confirmDialog`、`promptDialog`、`answer`、`submitPrompt`）與 `src/ui/DialogHost.tsx`（掛在 `App` 最外層）。prompt 會先 trim，空字串預設回「請輸入內容」，`validate` 有錯就留在對話框顯示錯誤；點遮罩或 Esc 取消，Enter 送出；開啟時 prompt 會全選預設值，confirm 聚焦確認鈕；`danger` 用紅色確認鈕，按鈕文字預設「刪除」。
- 替換 5 處：`ProjectListPage`（新增專案、刪除專案）、`ThemePanel`（刪除 theme）、`ComponentPanel`（自訂畫板尺寸，驗證「寬×高」格式）、`commands.ts`（`deleteSelection` 改成 async；確認之後若專案已切換就不刪）。
- 自行決定：對話框開啟時，`useKeydown` 不處理編輯器快捷鍵，避免確認框開著時再按 Delete 或 ⌘Z 動到畫布。刪除畫板的確認文字改成「其中的 N 個元件會一起刪除，可以用復原找回」，因為這個動作本來就能 undo。
- 驗證：
  - 單元測試 5 項（確認／取消、prompt 回傳與取消、驗證失敗不關閉、空字串、排隊）；全部 168 項測試與 `tsc --noEmit` 通過；`src` 裡不再有 `window.prompt`／`confirm`／`alert`。
  - 本機瀏覽器走過 5 個流程：新增專案（預設名稱被全選、輸入新名稱後 Enter，進入編輯器）、自訂尺寸（輸入 `abc` 顯示格式錯誤且不關閉，改成 `800x600` 後新增 Custom 800×600）、刪除含元件的畫板（對話框開著時再按 Delete 不會疊第二個；Esc 取消後畫板還在；再刪一次按 Enter 確認後刪除）、刪除 theme 副本、刪除專案（顯示「此動作無法復原。」，確認後從列表消失）。沒有 message 的確認框，原本會多出一塊空白，已修正。
