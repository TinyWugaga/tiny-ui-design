---
id: T-024
type: task
title: 診斷資訊：錯誤記錄、複製與送出
status: done
priority: medium
assignee: claude
milestone: MS-01
implements: [ADR-003, SPEC-006]
depends: [T-020, T-021, T-022]
---

## Description

讓使用者在 artifact 版（也適用本機版）遇到問題時，能把足夠判斷的錯誤資訊交給 Claude。依 ADR-004，專案存在連擁有者都讀不到的私有路徑，所以診斷資訊要由使用者主動提供。

範圍：

- **錯誤記錄**：在 platform 層包一個記錄器，三個 port 的失敗（`DbError`、`AiError`、`DownloadsError` 的 code、message、哪個 port、哪個操作、時間）寫進 ring buffer（最近 50 筆），並存進 `localStorage`（失敗時只留在記憶體），重新整理後仍然保留。不記錄專案內容、圖片或 prompt。
- **診斷內容**：錯誤記錄；執行環境（local／artifact、build 時間、各 capability 是否可用、`sample.limits()`）；目前專案的統計（頁數、artboard 數、每個 artboard 的元件數與 JSON 大小、theme 數），不含專案名稱與任何設計內容。資料形狀見 SPEC-006 的「診斷資訊」。
- **複製診斷資訊**：設定選單裡一個按鈕，在 click handler 裡用 `navigator.clipboard.writeText` 複製 JSON；被拒時改成顯示在可全選的文字框裡。不需要任何 capability，`db` 不可用時也能用。
- **送給 Claude 檢查**（只有 artifact 版）：使用者按下後先顯示即將送出的內容，確認才寫到 `diagnostics/<uid>`（`set` 覆寫，只留最新一份）。db rules 加上 `{ path: "diagnostics", read: "owner", write: "owner" }` 與 `{ path: "diagnostics/{self}", read: "interact", write: "interact" }`，讓擁有者能讀所有人的診斷、其他人只能讀寫自己的。畫面上註明「artifact 擁有者看得到這份資訊」。
- 不開放 `data/users` 給擁有者讀取（見 ADR-004 的討論）。

完成條件：

- 單元測試：三個 port 失敗時都會留下記錄；超過 50 筆時丟掉最舊的；診斷 JSON 不含節點的 props、文字或 theme 色值。
- artifact 實測：觸發一個錯誤（例如在分析時取消），按「送給 Claude 檢查」之後，Claude 用 `db_list`（collection `diagnostics`）讀得到那筆錯誤；以 `asLevel: "interact"` 讀不到別人的診斷。

## 實作紀錄

- 程式在 b2fb516：`src/diagnostics/`（errorLog、diagnostics、DiagnosticsDialog）、`EnvPort`、`platform/index.ts` 用 `withErrorLog` 包住實作。
- 與描述的差異：入口放在專案列表的標題列與編輯器左下角（專案沒有設定選單）；`sample.limits()` 只記錄 `sampleImages`（能不能送圖）；`CANCELLED`、`DECLINED`、`AbortError` 不記錄，所以「在分析時取消」不會留下錯誤。
- 驗證（2026-12-20）：
  - src 209 項測試、`tsc`、兩種 build 通過；本機版產物不含送出診斷的程式。
  - 本機瀏覽器：故意觸發 AI 的 `BAD_REQUEST`，錯誤記錄與 `localStorage` 各 1 筆，對話框 JSON 不含專案名稱。
  - artifact 實測：使用者送出後，`db_list diagnostics` 讀到 `diagnostics/u_Rjf8…`，`target: artifact`、四個 capability 都是 true、專案統計正確。這份的 `errors` 是空的（artifact 裡沒有方便觸發、又會被記錄的錯誤），錯誤寫入路徑由單元測試與本機實測涵蓋。
  - 以 `asLevel: "interact"` 列出時，只看到 `db_whoami` 回報的自己那份；沒有第二個帳號，無法實際驗證讀不到別人的診斷，這點依賴 `db_rules_get` 確認過的 rules（`diagnostics` 為 owner、`diagnostics/{self}` 為 interact）。
