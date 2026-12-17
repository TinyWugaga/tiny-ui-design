---
id: T-016
type: task
title: 匯出 artboard HTML 與 zip 下載
status: done
priority: medium
assignee: claude
implements: [SPEC-005]
depends: [T-004, T-005, T-010]
---

## Description

實作匯出對話框（選頁面與 artboard、檔名）、slug 規則、`renderToStaticMarkup` 產生每個 artboard 的 HTML（:root theme 變數、reset、只內嵌用到的元件 CSS、group 的 data-layout-* 屬性、略過 hidden）、fflate 打包、local DownloadPort 下載。加上 Playwright 截圖比對畫布與匯出 HTML。

完成條件：zip 結構正確；HTML 離線開啟無 script 與外部資源；Playwright 比對像素差異 < 1%；hidden node 未輸出。

## 實作紀錄

- 模組：`src/export/html.tsx`（每個 artboard 的靜態 HTML）、`src/export/bundle.ts`（slug、選取、zip）、`src/export/ExportDialog.tsx`（編輯器頂列「匯出 HTML…」）。新增依賴 `fflate@0.8.4`（SPEC 指定版本）。
- HTML 內容：`:root` 寫入 theme 變數；reset 對齊編輯器繼承的 Tailwind preflight（box-sizing、按鈕與表單字型繼承等），讓匯出畫面與畫布一致；元件 CSS 依實際用到的元件只內嵌對應檔案（base 一定包含）；group 輸出 `data-name` 與 `data-layout-*`，component 輸出 `data-node`、`data-component`；hidden node 與其子層都不輸出。zip 的 mtime 固定，同樣內容會產生同樣的 zip。
- 修正測試環境：vitest 預設不處理 CSS，所以 `?raw` 匯入在測試中都是空字串（先前元件 CSS 的掃描測試直接讀檔，不受影響）。`vite.config.ts` 加上 `test: { css: true }` 後，匯出測試能驗證實際內嵌的 CSS。
- 自行決定（需要確認）：
  - 像素比對沒有用 Playwright。專案沒有安裝 Playwright，安裝瀏覽器需要下載數百 MB，所以改用內建瀏覽器截圖：畫布 100% zoom 且 artboard 對齊整數像素，與 `document.write` 開啟的匯出 HTML 各截一張，以 `sips` 轉 BMP 後逐像素比較。截圖是 JPEG，所以門檻設為通道差 > 24 才算不同。
  - artboard 檔名的重名後綴加在寬度之後（例如 `desktop-1440-2.html`）。
- 驗證：
  - 單元測試 4 項：zip 目錄結構（中文頁名改用 `page-1`）、只匯出選取的 artboard、HTML 不含 script 與外部資源（`src=`、`href=`、`url(`、`@import`、`http`）、hidden 不輸出、group 屬性、文字跳脫、只內嵌用到的 CSS。
  - 像素比對（512×384 artboard，10 個元件加 1 個 group，套用圖片產生的 theme）：差異 0.830%（門檻 24）、0.029%（門檻 48），低於 1%。
  - 對話框實際匯出，攔截下載後解壓：得到 `export-check.zip`，內含 `export-check/page-1/desktop-512.html` 與 `export-check/DESIGN.md`；hidden 元件不在 HTML 中。
  - 匯出頁面在瀏覽器中 `document.scripts` 為 0，沒有 link、img 或 iframe。
- 2026-12-18 使用者決定：先不安裝 Playwright，之後出現需要的使用情境（長期畫面回歸、多寬度比對、交給他人維護）時再提出建議。
