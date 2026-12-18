---
id: SPEC-005
type: spec
title: 匯出：artboard HTML、DESIGN.md 與 zip
status: implemented
date: 2026-12-14
implements: [ADR-001, ADR-003]
adr_rev:
  ADR-001: 031275c258f5b368752618df470a62afd642ee28
  ADR-003: 458548cb3c990b8451d4ec9485a6aa2428654433
---

## Scope

涵蓋：

- 每個 artboard 匯出一個獨立 HTML（內嵌 CSS、theme 寫成 CSS variables、不帶 JS）。
- 一份 DESIGN.md：token 對齊 Google DESIGN.md 規格（alpha），加上佈局與畫面清單，讓 AI 能據此做 responsive 實作。
- 打包成 zip 並透過 `DownloadPort` 下載。

不涵蓋：

- responsive HTML（匯出的 HTML 是絕對定位的視覺參考；responsive 由 AI 依 DESIGN.md 實作）。
- 匯出 React／Vue 程式碼、Figma 格式。

## Design

### 匯出對話框

選擇要匯出的頁面與 artboard（預設全選）、檔名（預設專案名），按「匯出」產生 zip。

### zip 結構

```
<project-slug>/
  DESIGN.md
  <page-slug>/
    <artboard-slug>-<width>.html
```

slug 規則：轉小寫、非英數轉 `-`、合併連續 `-`；中文名稱轉換後為空時改用 `page-1`、`artboard-1` 這類序號；同名衝突時加 `-2`。使用 fflate 0.8.4 的 `zipSync` 打包。

### HTML

```html
<!doctype html>
<html lang="zh-Hant">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{page} / {artboard}</title>
  <!-- Absolute-positioned visual reference. See DESIGN.md › Layout for responsive intent. -->
  <style>
    :root { /* themeToCssVars(activeTheme) */ }
    /* reset + 用到的元件 CSS（與畫布同一份 ?raw 字串） */
  </style>
</head>
<body>
  <div class="tui-artboard" data-breakpoint="desktop" style="position:relative;width:1440px;height:1024px;...">
    <div class="tui-group" data-name="Header" data-layout-direction="row" data-layout-gap="16" data-layout-narrow="stack"
         style="position:absolute;left:0;top:0;width:1440px;height:72px">
      <div data-node="Logo" style="position:absolute;left:24px;top:16px;width:120px;height:40px">
        <!-- 元件 Render 的 renderToStaticMarkup 結果 -->
      </div>
    </div>
  </div>
</body>
</html>
```

- 以 `react-dom/server` 的 `renderToStaticMarkup` 渲染同一套 NodeView 的靜態版本與元件 `Render`。
- `hidden` 的 node 不輸出。
- group 與 node 帶 `data-name`／`data-node` 與 LayoutHint 的 `data-layout-*`，讓讀 HTML 的 AI 能對應到 DESIGN.md。
- 只內嵌實際用到的元件 CSS。

### DESIGN.md

前置 YAML（依規格的 schema）：

```yaml
version: alpha
name: <theme name>
description: <專案名稱與用途一句話>
omitted: [motion, voice]
colors: { primary: "#...", primary-foreground: "#...", ... }
typography:
  body: { fontFamily, fontSize, fontWeight, lineHeight }
  h1: ... # 由 baseSize × scaleRatio 推出 h1–h3、small
rounded: { sm: 4px, md: 8px, lg: 16px, full: 9999px }
spacing: { xs, sm, md, lg, xl }
components:
  button-primary: { backgroundColor: "{colors.primary}", textColor: "{colors.primary-foreground}", rounded: "{rounded.md}", padding: 12px }
  # 只列出專案中用到的元件與 variant
```

本文章節依規格順序：

1. `## Overview`：專案名稱、theme 來源（預設／圖片分析＋rationale）、整體風格描述。
2. `## Colors`：每個色彩角色的用途說明。
3. `## Typography`：字型組合與字級階層。
4. `## Layout`：斷點清單（各 artboard 寬度）、間距系統，以及每個頁面的 group 樹：每個 group 的方向、間距、對齊與窄螢幕行為；並說明「HTML 為絕對定位參考，實作時依此段改為 flex／grid 與 responsive」。
5. `## Elevation & Depth`：三級陰影的 CSS 值與使用時機（規格的 YAML 沒有陰影 token，寫在本文）。
6. `## Shapes`：圓角階層與使用時機。
7. `## Components`：每個用到的元件 → 對應的 HTML 檔與 `data-node` 名稱、使用的 variant。
8. `## Screens`（自訂章節，放最後）：每個頁面 × artboard 的元素清單：名稱、元件、props、非預設的 override。

產生器在 `src/export/designMd.ts`；實作前重讀規格 `docs/spec.md`（google-labs-code/design.md），確認欄位名稱與章節名稱沒有變動。

### 下載

`platform.download.save('<project-slug>.zip', blob)`；local 實作用 `URL.createObjectURL` + `<a download>`。

## Acceptance Criteria

- [x] 匯出的 zip 解壓後結構符合上述目錄規則，包含所選的每個 artboard HTML 與一份 DESIGN.md。
- [x] 每個 HTML 在瀏覽器直接開啟（離線、不需要伺服器）時，畫面與畫布在 100% zoom 下一致：以 Playwright 對畫布 artboard 與匯出 HTML 各截圖，像素差異比例 < 1%。
- [x] 匯出 HTML 不含 `<script>`、不含外部資源連結。
- [x] hidden node 不出現在 HTML 與 DESIGN.md 的 Screens 中。
- [x] DESIGN.md 的 YAML 前置可被 YAML parser 解析，且 colors、typography、rounded、spacing、components 欄位符合規格 schema；若官方 linter 可用則通過 lint。
- [x] DESIGN.md 章節順序符合規格；Layout 段落列出每個 group 的方向、間距與窄螢幕行為。
- [x] 驗證 Layout 資訊可用：把一組 desktop＋mobile artboard 的匯出結果交給 Claude Code，要求做成 responsive 頁面，產出在兩個寬度下的區塊排列與 artboard 設計一致（人工核對，記錄結果）。
