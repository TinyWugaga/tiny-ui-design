---
id: T-030
type: task
title: DESIGN.md 預覽與複製
status: done
priority: medium
assignee: claude
milestone: MS-02
implements: [SPEC-007]
depends: [T-026]
---

## Description

依 SPEC-007「匯出」一節：header 的「匯出 DESIGN.md」打開預覽對話框，內容與 zip 裡的 DESIGN.md 相同，提供複製與下載（`platform.download`）。剪貼簿被拒時要顯示「複製失敗」。

完成條件：預覽內容與 zip 裡的 `DESIGN.md` 逐字相同（用單元測試比對同一個產生函式的輸出），並在瀏覽器實際操作過。

## Log

- 2026-12-21 18:23 從 `buildExport` 抽出 `planExport`（畫板路徑與 theme），新增 `exportDesignMd(project)` 與 `allArtboardIds`；zip 與預覽共用同一份 `designMd` 輸入。先寫的 2 個測試（一般專案、沒有畫板的專案）在實作前失敗、實作後通過。
- 2026-12-21 18:23 與 Spec 的差異：Spec「匯出」一節寫「目前頁面所有畫板」，但驗收條件要求與 zip 的 DESIGN.md 完全相同，因此預覽採 `ExportDialog` 的預設範圍（專案所有畫板、檔名為專案名稱）。Spec 內容未改。
- 2026-12-21 18:23 新增 `DesignMdDialog`（`<pre>` 全文、複製內容、下載 DESIGN.md）與 header 的「匯出 DESIGN.md」按鈕；`useCopy`／`copyLabel` 從 `ComponentDetail` 移到 `src/ui/useCopy.ts` 共用，並在 `navigator.clipboard` 不存在時也顯示「複製失敗」。下載被拒（`DECLINED`）不顯示錯誤，其他錯誤顯示「下載失敗」。
- 2026-12-21 18:23 驗證：`npx tsc --noEmit` 通過，`npx vitest run` 45 檔 437 測試通過。dev server 上建暫時專案操作：預覽 `<pre>` 可選取（user-select: text）；複製後寫入 `navigator.clipboard.writeText`（瀏覽器 pane 內以 stub 攔截）的內容與 `<pre>` 相同、顯示「已複製」；剪貼簿 stub 成拒絕時顯示「複製失敗」；下載呼叫 `platform.download.save('DESIGN.md', …)`，blob 與 `<pre>` 相同；再從「匯出 HTML」匯出 zip，解壓後的 `t030-tmp/DESIGN.md` 與預覽逐字相同；刪除所有畫板後預覽照常開啟並顯示產生器輸出。暫時專案已刪除。
