---
id: ADR-004
type: adr
title: Artifact 版專案儲存：db 私有路徑，依 artboard 拆分 document
status: accepted
relates: [ADR-003]
date: 2026-12-19
---

## Summary

- 要做什麼：決定 artifact 版 `StoragePort` 把專案存在哪裡、怎麼切。
- 用什麼做：`db` capability，存在每位使用者私有的 `data/users/<id>/` 底下；一個專案拆成一份 meta document 加上每個 artboard 一份 document，存檔時只寫有變動的 document。
- 主要風險：拆成多份後沒有 transaction，存到一半失敗會留下新舊混雜的狀態。

## Context

ADR-003 決定 artifact 版透過 `StoragePort` 存專案，但當時還沒確認 artifact 的儲存上限。T-019 以 runtime contract 0.2.111 的型別定義（2026-12-19 以 `describe_capabilities` 查閱）加上實測 artifact 確認：

| 項目 | 數字 | 來源 |
| --- | --- | --- |
| 單一 document 上限 | 256 KiB；255 KiB 寫入成功，300 KiB 回 `invalid_argument` | 型別定義＋實測 |
| 整個 db | 25,000 份 document、100 MB | 型別定義 |
| 每個元件的 JSON | 約 254 B；一個 artboard 放 200 個元件約 51 KB | 本機量測 |
| 一般規模的專案 | 3 頁 × 2 artboard × 200 元件、3 套 theme 約 305 KB | 本機量測 |
| 寫入耗時 | 50 KiB 寫同一份 document，連續 40 次：中位數 325 ms、最慢 1.6 s，沒有被限流；8 份平行寫共 3.2 s | 實測 |

一般規模的專案就會超過單一 document 的上限，所以不能整份存成一份 document。

候選方案：

| 方案 | 做法 | 問題 |
| --- | --- | --- |
| A. `db`，依 artboard 拆分 | meta（名稱、themes、頁面與 artboard 的順序）一份，每個 artboard 一份 | 多份寫入沒有 transaction |
| B. `db`，整份專案壓縮後存一份 | gzip 後再轉 base64 | 壓縮後仍可能逼近上限；每次存檔都要整份重寫；資料不可讀，Claude 也無法用 `db_get` 檢查 |
| C. `artifact.publish` | 把狀態嵌進 HTML 重新發布 | 每次存檔都會讓所有開著的視窗重新載入，並產生一個新版本，不適合自動存檔 |

## Decision

採用方案 A。

- 路徑：`data/users/<uid>/` 是 collection（3 段）。專案 meta 存在 `data/users/<uid>/<projectId>`，artboard 存在 `data/users/<uid>/<projectId>/artboards/<artboardId>`。`<uid>` 取 `await user.id()`，所以 capability 要同時宣告 `db` 與 `user`。
- meta document 包含 `schemaVersion`、`id`、`name`、`themes`、`activeThemeId`、`pages`（每頁只存 `id`、`name`、`artboardIds` 的順序）、`createdAt`、`updatedAt`。`listProjects` 只讀 meta 的 collection。
- 寫入順序：先寫有變動的 artboard，最後才寫 meta。meta 只引用已經寫好的 artboard，所以中途失敗時，讀到的仍然是上一版 meta 指向的內容。刪除 artboard 時，先寫 meta、再刪 document。
- 變動偵測：editor 用 immer，沒變的 artboard 物件 reference 不變；`StoragePort` 記住上次存檔的 reference，只寫 reference 改變的 artboard。
- 同一份 document 一次只有一個寫入在進行；寫入中又有新的變動時，只保留最新一份，等前一個寫完再寫。
- 載入時不把 `fromCache` 的空結果當成「沒有專案」；10 秒沒有回應就顯示「無法連線」，並且不覆寫。
- 單一 artboard 超過 240 KiB（約 950 個元件）時，存檔失敗並提示使用者拆成多個 artboard；不另外做分段儲存。
- `claude.use("db")` 回傳 `null` 或 `user.id()` 為 null 時，停用存檔，UI 提示改用匯出專案 JSON。

## Consequences

- 一般規模的專案遠低於上限：一個 200 元件的 artboard 約佔單一 document 上限的 20%。
- 自動存檔只寫有變動的 artboard。實測單次寫入約 0.3～0.7 秒，editor 原本的 debounce 已經夠用。
- 參考圖目前不存在 `Project` 裡，所以不需要 `assets`。之後若要保存參考圖，改用 `assets.upload` 並在 meta 存 id，不得把 base64 放進 document。
- 本機版的 IndexedDB 仍然整份存；兩邊只共用 `StoragePort` 介面與專案 JSON 格式，搬移靠匯入／匯出（ADR-003）。
- `data/users/<uid>/` 連 artifact 擁有者都讀不到，所以 Claude 不能用 `db_get` 檢查使用者的專案；除錯時請使用者匯出 JSON。
