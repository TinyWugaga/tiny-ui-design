---
id: T-017
type: task
title: 產生 DESIGN.md
status: done
priority: medium
assignee: claude
implements: [SPEC-005]
depends: [T-016]
---

## Description

實作 `src/export/designMd.ts`：先重讀 google-labs-code/design.md 的規格確認欄位與章節名稱，再產生 YAML 前置（colors、typography、rounded、spacing、components 只列用到的元件與 variant、omitted）與本文章節（Overview、Colors、Typography、Layout、Elevation & Depth、Shapes、Components、自訂 Screens），放進 zip。

完成條件：YAML 可被 parser 解析且欄位符合規格 schema（有官方 linter 時通過 lint）；章節順序正確；Layout 列出每個 group 的方向、間距與窄螢幕行為；hidden node 不出現在 Screens。

## 實作紀錄

- 先讀官方規格：`@google/design.md` 0.5.0 套件隨附的 `spec.md`（version alpha，查閱日期 2026-12-18，來源 github.com/google-labs-code/design.md）。章節順序與 YAML schema 都依該規格。官方 linter 裝成 devDependency（`@google/design.md@0.5.0`，沒有 install script），測試直接呼叫 `lint()`。
- 產生器：`src/export/designMd.ts`。
  - YAML 前置包含 `version`、`name`（theme 名稱）、`description`、`omitted: [motion]`、`colors`（kebab-case）、`typography`（h1、h2、h3、body、small、label、label-lg，由 baseSize × scaleRatio 推出）、`rounded`、`spacing`（xs～xl 對應 space 1／2／4／6／8），以及 `components`。
  - `components` 只列實際用到、而且沒有 hidden 的元件與 variant，key 用 `<元件>-<variant>`。對應的 token 與 `src/components/library/*.css` 一致。CSS 中用 `color-mix(in oklab, …)` 算出的顏色（Badge、Alert 的狀態色）改用 `mixOklab()` 換算成實際 hex。
  - 本文章節依序為 Overview、Colors、Typography、Layout、Elevation & Depth、Shapes、Components，以及自訂的 Screens。
  - Layout 段落：說明 HTML 只是絕對定位參考；列出斷點、間距系統，以及每個畫板的群組樹（方向、間距、對齊、窄螢幕行為、備註、座標）。
  - Components、Screens 用規格的外部參照語法 `@page/xxx.html` 指向 HTML 檔。
- 自行決定（需要確認）：
  - Theme 加上選填欄位 `rationale`，讓圖片分析的依據能保留到 DESIGN.md 的 Overview（原本 `draftToTheme` 會丟掉）。欄位是選填，舊專案與 JSON 匯入不受影響。
  - `omitted` 只列 motion。SPEC 寫的 `voice` 在規格裡不是 YAML token 區段，列出來沒有作用。
  - Screens 的 text 類 props 一律列出（畫面上的文字內容），其他 props 只列與預設不同的值。SPEC 原本只要求列「非預設」的 props。
  - 元素依閱讀順序列出（由上而下、由左而右），不依圖層順序。
  - 官方 linter 對沒被元件引用的顏色 token 會發出 `orphaned-tokens` warning。這是只列「用到的元件」造成的預期結果，不改。
- 驗證：
  - 單元測試 6 項：YAML 用 `yaml` 解析後欄位與值正確；官方 `lint()` 沒有 error，章節順序正確；Layout 有群組的方向、間距、窄螢幕行為與備註；hidden 元件不出現；Screens 列出 props 與 override；color-mix 換算；rationale 帶入 Overview。
  - 用官方 CLI `design.md lint` 檢查解壓後的實際目錄：0 error。只有 8 個 orphaned-tokens warning，外部參照全部解析成功（單獨檢查 DESIGN.md 時，因為找不到 HTML 檔，會多出 broken-ref warning）。
  - 瀏覽器實測：建立「咖啡店官網」（圖片 theme、兩個群組、desktop＋mobile、1 個 hidden 元件），用匯出對話框下載 zip 後解壓。得到 `project/DESIGN.md`；中文專案名稱依 slug 規則改為 `project`。Overview 有分析依據，群組樹與 Screens 正確，hidden 元件不出現。
