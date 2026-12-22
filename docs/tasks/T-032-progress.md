---
id: T-032
type: task
title: Progress 元件
status: done
priority: high
assignee: claude
milestone: MS-02
implements: [SPEC-008]
depends: [T-026]
---

## Description

依 SPEC-008「Progress」：schema、registry、CSS、icon、分類、匯出與 DESIGN.md、snapshot 測試。

完成條件：SPEC-008 中關於 Progress 的驗收條件通過。

## Log

- 2026-12-21 18:33 新增 `Progress`（`COMPONENT_TYPES` 尾端、registry、`ProgressIcon`、`DESCRIPTIONS`、`CSS_FILE_OF` → display.css）。結構為 `.tui-progress__header`（label + `value%`）、`.tui-progress__track`（secondary 底、border 框、radius full）、`.tui-progress__fill`（inline `width`，顏色依 variant 取 primary/success/warning/danger）。value 夾到 0–100，非數值視為 0；百分比文字四捨五入成整數，填滿寬度用夾值後的原值。
- 2026-12-21 18:33 屬性面板：`value` 宣告 `min: 0, max: 100`。`NumberField` 原本會丟棄超出範圍的輸入，打 150 時畫面停在舊值；抽出 `acceptNumber`，超過 max 改成提交 max，低於 min 仍忽略（可能是打到一半的數字）。這也影響 ThemePanel 的數字欄位。
- 2026-12-21 18:33 DESIGN.md：`progress-track` 與 `progress-<variant>` token；success/warning 色票用途與 `rounded.full` 用途補上 Progress。ARCHITECTURE.md 元件數改為 13。
- 2026-12-21 18:33 測試先紅後綠：Progress snapshot（4 種 variant、無百分比、無 label）、夾值（150→100%、-20→0%）、PropDef min/max；io 測試涵蓋只含原 12 種元件的舊專案與 Progress props 存檔重載；html 測試確認只帶 display CSS；designMd 測試確認列出 Progress 且 lint 無 error；`acceptNumber` 單元測試；catalog 與 quickStyle 的數量 12 → 13。`npm run typecheck`、`npm test`（47 檔、470 測試）全過。
- 2026-12-21 18:33 瀏覽器驗證（暫時專案，驗完已刪除）：從左欄加入 Progress，value 輸入 150 → 欄位變 100、顯示 100%、fill width 100%；variant 切換 default/success/warning/danger，fill 計算色分別等於 theme 的 primary/success/warning/danger。匯出 zip（攔截下載後在頁內解壓）只含 HTML 與 DESIGN.md，HTML 的 CSS 含 display、不含 button/field/choice；HTML 單獨開啟後 Progress 各子元素的位置、尺寸、字級與畫布逐一相同，截圖外觀一致。元件庫「狀態回饋」顯示 Alert、Progress（2），詳細頁四個變體分頁與 HTML 片段正常，console 無錯誤。
- 2026-12-21 18:33 SPEC-008 只勾「value 150／variant」一條。「狀態回饋含 Progress」已驗證，但同一條也要求「導覽」含 Navbar，留給 T-033 一起勾；typecheck/snapshot、舊 JSON、存檔重載、匯出一致、DESIGN.md 等共用條件的 Progress 部分如上已驗證。
