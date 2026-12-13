---
id: T-016
type: task
title: 匯出 artboard HTML 與 zip 下載
status: todo
priority: medium
assignee: claude
implements: [SPEC-005]
depends: [T-004, T-005, T-010]
---

## Description

實作匯出對話框（選頁面與 artboard、檔名）、slug 規則、`renderToStaticMarkup` 產生每個 artboard 的 HTML（:root theme 變數、reset、只內嵌用到的元件 CSS、group 的 data-layout-* 屬性、略過 hidden）、fflate 打包、local DownloadPort 下載。加上 Playwright 截圖比對畫布與匯出 HTML。

完成條件：zip 結構正確；HTML 離線開啟無 script 與外部資源；Playwright 比對像素差異 < 1%；hidden node 未輸出。
