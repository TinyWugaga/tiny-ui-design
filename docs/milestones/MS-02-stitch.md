---
id: MS-02
type: milestone
title: Stitch 介面改版
status: done
implements: [ADR-005, ADR-006]
---

## Goal

把編輯器外殼改成 Stitch 專案「ThemeUI Builder Studio」的復古 OS 風格，元件庫改成專案內的分頁，並新增 Card window 變體、Progress、Navbar 三個元件（ADR-005、ADR-006）。

完成條件：SPEC-007 與 SPEC-008 的驗收條件全部勾選。範圍內的 Task 是 T-026～T-033；T-034～T-037 是待評估的元件，不在這個里程碑內。

## 完成紀錄

2026-12-21 完成。T-026～T-033 全部 done，SPEC-007 與 SPEC-008 的驗收條件全部勾選。

- 最終核對：`tsc --noEmit` 通過，485 項測試通過；`npm run build:artifact` 產出 833,577 bytes，比改版前增加 136,649 bytes（上限 250 KB），不含 Google Fonts 或 Material Symbols。
- 對話框流程：新增專案（prompt）、刪除專案（confirm）、匯出 zip（T-030、T-033 在頁內攔截下載驗證）、診斷資訊（T-026）、圖片轉 theme（從元件庫「更換參考圖」上傳圖片，只取色後套用，header 主題標籤由 Neutral 變成新 theme）都以 RetroDialog 完成。
