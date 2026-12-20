---
id: T-020
type: task
title: Artifact StoragePort：db 私有路徑存檔
status: done
priority: high
assignee: claude
milestone: MS-01
implements: [ADR-003, ADR-004, SPEC-006]
depends: [T-019, T-025]
---

## Description

用 artifact 的 `db` capability 實作 `StoragePort`，取代 `src/platform/artifact/index.ts` 目前存在記憶體 `Map` 的暫時實作。路徑、拆分方式與寫入順序依 ADR-004。

預定做法：

- meta 存在 `data/users/<uid>/<projectId>`，每個 artboard 存在 `.../<projectId>/artboards/<artboardId>`；`listProjects` 只讀 meta。
- 先寫有變動的 artboard（用 reference 比對），最後寫 meta；單一 artboard 超過 240 KiB 時回報錯誤。
- `claude.use("db")` 回傳 `null`（未登入、沒有權限）時，UI 顯示「無法存檔」，並提示改用匯出專案 JSON。
- 自動存檔沿用 editor 既有的 debounce，同一份 document 一次只寫一次。
- 讀取逾時或 `fromCache` 時不得把空清單當成「沒有專案」，也不得覆寫。

完成條件：單元測試用 fake db 涵蓋 list／load／save／delete、只寫變動的 artboard、寫到一半失敗時仍讀得到上一版，以及 `null` 降級；在真的 artifact 裡建專案、重新整理後專案還在。

## 實作紀錄

- 模組：`src/platform/artifact/dbStorage.ts`（`createDbStorage(connect, opts)`）、`dbTypes.ts`（runtime contract 0.2.111 `db` 的最小型別子集）、`fakeDb.ts`（測試用的記憶體 db，可注入失敗、延遲與 `fromCache`，並記錄寫入順序與重疊寫入）。`src/platform/artifact/index.ts` 透過 `claude.use("db")`、`claude.use("user")` 取得連線，只建立一次。
- `ports.ts` 新增 `StorageError`（`UNAVAILABLE`、`NOT_CONFIRMED`、`TIMEOUT`、`TOO_LARGE`、`QUOTA`、`RATE_LIMITED`、`CORRUPT`、`INVALID`、`UNKNOWN`），訊息直接顯示給使用者；`DbError` 是 plain object，原本 autosave 會顯示成 `[object Object]`。
- 依 ADR-004 實作：只寫 reference 變動過的 artboard（平行寫），最後寫 meta，再刪除被移除的 artboard（刪除失敗時留到下次存檔重試）；`unavailable` 隨機延遲後重試一次；讀取 10 秒逾時、寫入 30 秒逾時；同一個專案的存檔排隊執行，排隊中的舊狀態直接併入最新一次，被併入的呼叫會拿到那次寫入的結果（失敗也會一起收到）。
- 載入時以 `ProjectSchema` 驗證組回的專案；meta 引用的 artboard 不存在時回報 `CORRUPT`（`fromCache` 時回報 `NOT_CONFIRMED`）。
- UI：`ProjectListPage` 的建立、匯入、刪除加上錯誤處理並顯示 `StorageError` 訊息；`EditorPage` 載入失敗時顯示錯誤，不再一直停在「讀取中…」。
- 驗證：
  - 單元測試 15 項（`dbStorage.test.ts`）：存讀一致、路徑與 meta 形狀、list 只讀 meta、只寫變動的 artboard 且 meta 最後、中途失敗仍讀得到上一版、暫時錯誤重試一次、刪除 artboard 的順序、超過 240 KiB 拒絕且不寫任何東西、重疊存檔不重疊寫入且以最新狀態收尾、刪除專案、db 不可用、`fromCache` 空結果、逾時、缺少 artboard、quota 訊息。全部 163 項測試通過，`tsc --noEmit` 通過。
  - `build:artifact` 產物 678.5 KB（gzip 210.6 KB），含 db storage；`build:local` 不含。本機 dev 開啟專案列表與編輯器正常，console 無錯誤。
- artifact 驗收（2026-12-19）：把 `build:artifact` 的產物建成只有擁有者看得到的 artifact（宣告 `db`、`user`），由使用者新增專案、加入元件並修改、重新整理整個頁面，專案列表與專案內的元件和修改都還在。私有路徑 Claude 讀不到，所以結果由使用者回報。原本的阻擋（artifact 擋掉 `window.prompt`／`confirm`）已由 T-025 解決。
