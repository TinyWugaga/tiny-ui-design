---
id: T-002
type: task
title: 專案骨架、文件與 Theme 模型、token 轉 CSS variables
status: todo
priority: high
assignee: claude
implements: [SPEC-001]
---

## Description

建立 Vite + React + TS 專案、Tailwind v4（只給編輯器外框）、Vitest。實作 `src/model/` 的 zod schema（Project、Page、Artboard、Node、Theme、StyleValue、LayoutHint）、`FONT_STACKS`、Neutral 預設 theme、`themeToCssVars`。建立 `src/platform/ports.ts` 與 `local/`、`artifact/`（stub）兩套實作，`vite.config.ts` 依 mode 切換 `#platform-impl` alias，加上 `build:local`、`build:artifact`（vite-plugin-singlefile）。首頁暫時顯示 Neutral 的 CSS variables 色票，證明管線打通。先確認 TypeScript 7 與工具鏈相容，不相容就鎖 5.x 並記錄。

完成條件：`npm run dev`、`npm run build:local`、`npm run build:artifact` 皆成功，artifact 產物為單一 HTML 且搜尋不到 idb；`npm test` 通過 schema 正反例測試與 `themeToCssVars` snapshot。
