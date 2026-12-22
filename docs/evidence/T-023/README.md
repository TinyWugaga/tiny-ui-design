# T-023 端到端驗收紀錄

日期：2026-12-20，程式版本 b2fb516（之後只改文件）。

## 產物檢查

指令：`npx vitest run --dir src`、`npm run build:local`、`npm run build:artifact`。

- 測試：21 個檔案、209 項全部通過；兩種 build 都通過（含 `tsc --noEmit`）。
- `dist/artifact/` 只有 `index.html`：696,928 bytes（gzip 約 214 KB）。
- 不內嵌字體：artifact 產物沒有 `@font-face`、`data:font`、`font/woff`。

產物內特徵字串（`grep -c -F`）：

| 字串 | 來源 | artifact | local |
| --- | --- | --- | --- |
| `/api/analyze-theme` | local 的 cliAi（bridge） | 0 | 1 |
| `indexedDB` | local 的儲存 | 0 | 1 |
| `rejected_extension` | artifact 的 downloads | 1 | 0 |
| `not_declared`、`session_expired` | artifact 的 sample | 1 | 0 |
| `diagnostics/` | artifact 的送出診斷 | 1 | 0 |

## capability 宣告

`read_declaration`（artifact `34d2c433-…`，version 1797764343-1b1c，contract 0.2.111）：

```json
{"db":{"rules":[{"path":"diagnostics","read":"owner","write":"owner"},{"path":"diagnostics/{self}","read":"interact","write":"interact"}]},"downloads":{},"sample":{"images":true},"user":{}}
```

與 SPEC-006 的「capability 宣告」一致（`downloads: true` 在宣告裡存成 `{}`），沒有 `ui`、`assets`。線上的 `index.html` 也是 696,928 bytes，與這次 build 只差在 `__BUILT_AT__`。

## 專案 JSON 互導

- `local-export.tui.json`：用本機版的 `serialize` 產生（T-018 範例專案改名「T023 互導」、加第二個 theme），2 個 artboard、6 個 group、19 個元件。
- `artifact-export.tui.json`：使用者把上面的檔案匯入 artifact、打開後再匯出（`updatedAt` 2026-12-20T15:55:50Z，早於本機匯入的 16:00:33Z，所以是 artifact 匯出的檔案）。
- 比對用 `compare.mjs`：忽略 `createdAt`、`updatedAt`，把 `id` 依出現順序換成代號、物件鍵排序後比較（匯入時會重新產生 id，artifact 的 db 會改變鍵的順序）。

| 比對 | 結果 |
| --- | --- |
| `local-export` vs `artifact-export`（本機 → artifact → 匯出） | 相同 |
| `local-export` vs 本機 IndexedDB 裡匯入 `artifact-export` 後的專案（artifact → 本機） | 相同（在 dev server 頁面內用同一個正規化比對） |

## 端到端流程（artifact，使用者實測，2026-12-20）

新增專案 → 上傳參考圖產生 theme → 拖元件 → 重新整理確認存檔 → 匯出 zip，使用者回報全部正常。匯出的 `project.zip` 含 `project/page-1/desktop-1440.html` 與 `project/DESIGN.md`；`T023 互導` 匯出的 `t023.zip` 含 `landing/desktop-1440.html`、`landing/mobile-390.html` 與 `DESIGN.md`。這一步沒有截圖，以使用者回報與下載的檔案為紀錄。

## 診斷

T-024 已驗證：使用者送出後 `db_list diagnostics` 讀得到（errors 為空），細節見 T-024 的實作紀錄。
