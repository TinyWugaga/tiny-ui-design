---
id: T-026
type: task
title: 外殼基礎：字型、復古 token、icon、全域 header 與路由
status: done
priority: high
assignee: claude
milestone: MS-02
implements: [SPEC-007]
---

## Description

建立外殼的視覺基礎與骨架，依 SPEC-007 的「視覺 token」「icon」「路由與畫面結構」「全域 header」「對話框」各節實作：

- 安裝 `@fontsource/space-grotesk`、`@fontsource/geist`、`@fontsource/geist-mono`，只匯入 latin 子集與用到的字重。
- `src/index.css` 加入 `@theme` token 與 `@utility`（`retro-panel`、`retro-btn`、`retro-btn-primary`、`retro-chip`、`retro-grid-bg`）。
- `src/ui/icons.tsx` 內嵌 SVG icon。
- 路由：`#/p/:id/library`、`#/p/:id/library/:type` 由 `EditorPage` 處理；`#/library` 導回 `#/`。元件庫與詳細頁在這張卡先放占位畫面。
- `StudioHeader`（品牌、專案名稱、「元件庫 / 畫布」切換、主題標籤、匯出按鈕、更多選單），也套用到專案列表頁。
- `RetroDialog` 外框，並套用到 `DialogHost`、`ExportDialog`、`DiagnosticsDialog`、`ThemeFromImageDialog`。

完成條件：SPEC-007 中關於字型、外部請求、header 切換、`#/library` 導回、對話框外觀的驗收條件通過。

## Log

- 2026-12-21 17:52 完成。字型改成自己寫 woff2-only 的 `@font-face`，不用 `@fontsource` 的 CSS：它的 CSS 同時列出 woff2 和 woff，singlefile 打包時兩種都會被內嵌（artifact 增加 202 KB），改寫後只增加 95 KB（696,928 → 792,140 bytes）。「匯出 DESIGN.md」按鈕留給 T-030 再加。
- 2026-12-21 17:52 驗證：`tsc --noEmit` 通過，415 項測試通過（新增 `parseRoute` 3 項）；本機瀏覽器上 header 切換元件庫／畫布時網址跟著變，zoom 維持 23%；`#/library` 導回 `#/`；computed font-family 是 Space Grotesk、Geist、Geist Mono，`document.fonts` 已載入；沒有對外部來源的 resource request；新增專案 prompt、匯出、診斷、圖片轉 theme 四種對話框都以 RetroDialog 外框開啟並能關閉。
