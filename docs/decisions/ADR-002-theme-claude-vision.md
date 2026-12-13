---
id: ADR-002
type: adr
title: 圖片轉 theme：本機取色 + Claude vision 判讀
status: accepted
date: 2026-12-14
---

## Summary

- 要做什麼：把 1～3 張參考圖轉成一套 theme token（色彩角色、圓角、陰影、字體、間距密度）。
- 用什麼做：先在瀏覽器用演算法從圖片抽出候選色票，再把圖片和候選色票一起交給 Claude vision，用 structured output 回傳符合 schema 的 token JSON。
- 主要風險：Claude 判斷的風格（圓角、陰影、字體）是估計值，結果可能和參考圖有落差，需要靠預覽與微調補救。

## Context

需求要求 theme 不只有顏色，還要有圓角、陰影、字體、間距等「風格」。顏色可以用演算法精確取得；但「這個按鈕看起來圓角大約 12px」「這是偏柔和的長陰影」「字體像 geometric sans」這類判斷需要視覺理解，演算法做不到。

兩個執行環境能用的 AI 不同（見 ADR-003）：

- 本機版：不走 API key，改由本機 Node 橋接呼叫 Claude Code CLI 的 headless 模式（`claude -p`），用的是使用者自己的 Claude 訂閱額度。`claude -p` 支援 `--output-format json` 與 `--json-schema`（2026-12-14 以本機 Claude Code 2.1.341 的 `--help` 查證）；圖片由 CLI 的 Read 工具讀取暫存檔，這一點尚未實測，列為第一個驗證項目。
- artifact 版：artifact 的 `sample` capability 可以呼叫 Claude，宣告 `{sample:{images:true}}` 後能傳入圖片 Blob（以 `sample.limits()` 確認目前可用），並有 `sample.json` 取得 JSON 回覆（2026-12-14 以 describe_capabilities 查證，runtime contract 0.2.110）。

成本：本機版走訂閱額度，不另計費，但和平常使用 Claude Code 共用用量上限；artifact 版走 artifact 的 `sample`，不需要 key。

## Options

| 選項 | 怎麼做 | 代價 | 適合的情況 |
| --- | --- | --- | --- |
| A. 只用 Claude vision | 圖片直接交給 Claude，回傳全部 token | 色碼是模型目測，可能偏差幾個色階；每次分析都要呼叫 Claude | 重視風格判斷、不在意色碼精確 |
| B. 只用本機演算法 | 用色彩量化（例如 k-means 分群）抽主色，再用規則分配角色 | 免費、離線，但只有顏色；圓角、陰影、字體只能套預設值，「風格」出不來 | 只需要配色 |
| C. 本機取色 + Claude 判讀 | 本機先抽 8～12 個候選色（精確色碼），Claude 看圖決定每個角色用哪個色，並判斷圓角、陰影、字體、密度 | 多寫一段取色程式；仍需呼叫 Claude（本機用訂閱額度） | 色碼要精確、風格也要有 |

## Decision

採用選項 C。

- 色碼由演算法給出精確值，Claude 負責「哪個顏色當 primary、哪個當 surface」這種語意判斷，以及演算法做不到的風格判斷。分工後兩邊的弱點都被補上。
- 輸出用 structured output：theme schema 以 zod 定義一份，轉成 JSON Schema 給本機版的 `claude -p --json-schema`；artifact 版用 `sample.json`。兩邊回來後都再用同一份 zod schema 驗證。
- 回傳的 token 一律先進「預覽 → 微調 → 確認」流程，不直接覆蓋現有 theme。
- 本機版不處理任何 API key；API key 路徑不在 v1 範圍，之後需要時再加一套 `AiPort` 實作（見 ADR-003）。

## Risks

| 風險 | 發生時的影響 | 怎麼降低 |
| --- | --- | --- |
| 風格判斷不準 | 生成的 theme 和參考圖感覺不像 | 預覽頁並列參考圖與套用後的元件；所有 token 可微調；prompt 要求說明判斷依據 |
| 回傳 JSON 不符 schema | theme 存不進去 | structured output + zod 驗證；失敗時顯示錯誤並允許重試，不靜默套用 |
| CLI 在 `-p` 模式讀圖不穩定或格式不符 | 本機版分析失敗 | 第一個 Task 先做 spike：用真實參考圖跑通 `claude -p --json-schema`；不通就改回 API key 路徑並修訂本 ADR |
| CLI 分析耗時長（預估數十秒，未量測） | 使用者以為卡住 | UI 顯示進行中狀態與取消按鈕；逾時上限可設定 |
| 訂閱用量用完 | 分析暫時無法執行 | 錯誤訊息講清楚原因；降級成「只取色」 |
| artifact 的圖片額度或大小限制 | 大圖無法分析 | 上傳時先在本機縮圖（例如長邊 1568px）再送出；呼叫前讀 `sample.limits()` |
| CLI 參數或輸出格式隨版本變動 | 橋接解析失敗 | CLI 呼叫集中在橋接一處；啟動時檢查 `claude --version` 並記錄；解析失敗時顯示原始錯誤 |

## Consequences

- 變容易：之後要支援「從截圖萃取元件樣式」這類延伸功能，可以沿用同一條 vision + schema 管線。
- 變難：theme schema 一改，prompt、zod schema、DESIGN.md 匯出三處要一起改；schema 要當成穩定介面看待。
- 之後要注意：本機橋接沒在跑、找不到 `claude` 指令，或 `sample` 不可用時，功能要能降級成「只取色」（選項 B 的路徑），不能整個壞掉。
