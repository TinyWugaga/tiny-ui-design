---
id: ADR-005
type: adr
title: 編輯器外殼改用 Stitch 復古設計與專案內元件庫
status: accepted
date: 2026-12-21
---

## Summary

- 要做什麼：把編輯器的外殼（header、側欄、面板、元件庫頁）改成 Stitch 專案「ThemeUI Builder Studio」的復古 OS 風格（TinyKit Studio）。
- 怎麼做：外殼用固定的復古樣式，跟專案的 theme 分開；元件庫從獨立的開發頁改成專案內的分頁；字型打包進 build；icon 用內嵌 SVG。
- 主要風險：artifact 單檔變大，因為字型檔會用 base64 內嵌。

## Context

設計來源：Stitch 專案 `projects/2159129889901219861`。畫面有三個：元件庫與風格解析、App Design 畫布、元件詳細檢視。2026-12-21 透過 Stitch MCP 讀取 HTML。

設計稿只畫了兩個主畫面，用 header 的兩段切換在「元件庫」和「畫布」之間切換。設計稿沒有專案列表、頁面分頁、undo/redo、儲存狀態、診斷資訊，也沒有圖層、Theme、內容 props、佈局提示面板。這些功能都已經上線。

現在的元件庫頁（`#/library`）不屬於任何專案，只能用 `DEV_THEMES` 預覽。設計稿的元件庫則套用使用者的主題，每張卡片有「加入畫布」。

逐項取捨由使用者在 2026-12-21 的對話中確認。

## Decision

1. **外殼風格固定，不跟著 theme 變**。復古色票（鈷藍 `#23479B`、粉 `#F3C9D8`、薰衣草 `#DDE3F3`）、1.5px 鈷藍邊框、2px 圓角、硬邊陰影都寫成 Tailwind v4 `@theme` token，只用在外殼。畫布和元件庫預覽裡的元件照樣讀 `--tui-*`。這沿用 ADR-001「外殼與元件 CSS 分開命名空間」的做法。
2. **元件庫改成專案內的分頁**。路由改為 `#/p/:id`（畫布）、`#/p/:id/library`（元件庫）、`#/p/:id/library/:type`（元件詳細）。三個畫面共用同一份已載入的 editor store，所以「加入畫布」可以直接寫進目前的畫板。舊的 `#/library` 導回首頁。
3. **既有功能全部保留，只換風格**。設計稿沒畫的功能放進新的 header 或沿用原本的面板。
4. **風格解析面板只顯示色票和摘要，不存參考圖**。面板顯示 active theme 的色票與圓角、邊框、陰影、字型摘要；點色票會切換 theme。「更換參考圖」打開既有的 `ThemeFromImageDialog`。存參考圖要改 schema 和儲存流程，這次不做。
5. **字型打包進 build**，使用 `@fontsource/space-grotesk`、`@fontsource/geist`、`@fontsource/geist-mono`，只載入 latin 子集和實際用到的字重。中文退回系統字型。
6. **icon 用內嵌 SVG 元件**，不載入 Material Symbols CDN 字型。

## Options

字型來源：

| 選項 | 代價 | 結果 |
| --- | --- | --- |
| Google Fonts CDN | artifact sandbox 能不能載入外部字型沒有驗證過；離線時無法使用 | 不採用 |
| 打包 `@fontsource`（採用） | artifact 單檔會增加約 100–150 KB | 本機版和 artifact 版的行為一致 |
| 只用系統字型 | 跟設計稿差異最大 | 不採用 |

icon：Material Symbols 字型檔有好幾 MB，而且一樣依賴 CDN。內嵌 SVG 只帶用到的那幾個，所以採用內嵌 SVG。

## Consequences

- 外殼的 Tailwind class 要全面改寫，畫布、元件、匯出的邏輯都不動。
- 元件庫頁需要專案 context。原本用 `DEV_THEMES` 逐一比對 theme 的開發流程，改成在專案裡切換 theme 來做。
- 新增依賴：3 個 `@fontsource` 套件（2026-12-21 以 `npm view` 查詢，版本皆為 5.3.1）。
