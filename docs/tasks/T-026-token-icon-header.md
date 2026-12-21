---
id: T-026
type: task
title: 外殼基礎：字型、復古 token、icon、全域 header 與路由
status: doing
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
