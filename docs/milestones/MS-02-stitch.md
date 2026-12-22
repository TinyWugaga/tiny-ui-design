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

### PR #1 審查前修正（2026-12-22）

- Token 規格表改用 DESIGN.md 的元件 token 對照（`componentTokens`），依元件與變體列出實際 token，例如 Card 圓角為 `rounded.lg`；SPEC-007 Design 同步修訂。
- SPEC-007「匯出」一節改寫為「專案所有畫板」，與實作和 zip 一致。
- 換頁時 `dismissAll()` 取消所有頁內對話框；瀏覽器驗證：刪除畫板確認框開著時切回列表，確認框消失、畫板未被刪除。
- 畫布選取框與控制點改鈷藍、對齊參考線改紅色、畫板標籤改 Geist Mono 鈷藍。
- 驗證：tsc 通過，488 項測試通過；暫時專案「PR1 修正驗證」已刪除。
