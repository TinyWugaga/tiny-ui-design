---
id: T-033
type: task
title: Navbar 複合元件
status: done
priority: high
assignee: claude
milestone: MS-02
implements: [SPEC-008]
depends: [T-026]
---

## Description

依 SPEC-008「Navbar」：複合元件，包含品牌、連結列、active 連結與 CTA，有 `default` / `filled` 兩種變體；另外完成 schema、registry、CSS、icon、分類、匯出與 DESIGN.md、snapshot 測試。

完成條件：SPEC-008 中關於 Navbar 的驗收條件通過。

## Log

- 2026-12-21 18:39 新增 `Navbar`（`COMPONENT_TYPES` 尾端、registry、`NavbarIcon`、`DESCRIPTIONS`、`CSS_FILE_OF` → display.css）。結構為 `<nav class="tui-navbar">` 內依序放 `.tui-navbar__brand`（heading 字型、粗體）、`.tui-navbar__links`（`<a>`，active 加 `aria-current="page"` 與 2px 底線）、`cta` 去空白後非空時的 `tui-button--sm`（default 用 primary，filled 用 secondary）。`default` 底色 surface 加下框線，`filled` 底色 primary、文字 primaryForeground、無框線。連結列 `overflow: hidden` + `nowrap`，並 `align-self: stretch`，避免底線被截掉。`activeIndex` 越界時不標記任何連結。
- 2026-12-21 18:39 `NESTED_TYPES` 註冊 Navbar：`cta` 非空時帶出 Button CSS。DESIGN.md：`navbar-<variant>`、`navbar-brand`，有 cta 時加上對應的 `button-*` token；primary／surface 色票用途補上導覽列。屬性面板 `activeIndex` 宣告 `min: 0`。ARCHITECTURE.md 元件數改為 14。
- 2026-12-21 18:39 元件庫詳細頁：預覽區原本用 `justify-center` 置中，Navbar（640 寬 × 預覽倍率）比預覽區寬時左側被切掉、無法捲回；改成子元素 `m-auto`，窄元件仍置中，寬元件可從左邊開始捲動。
- 2026-12-21 18:39 測試先紅後綠：Navbar snapshot（default、filled、無 cta、activeIndex 越界）、`aria-current` 位置、cta 按鈕樣式與空白 cta、連結分割、PropDef（min 0、category、640×56）；io 測試涵蓋 Navbar + Progress + Card window 存檔重載；html 測試確認有 cta 才帶 button.css；designMd 測試確認列出 Navbar 且 lint 無 error；catalog 與 quickStyle 的數量 13 → 14、navigation → 2。`npm run typecheck`、`npm test`（47 檔、485 測試）全過。
- 2026-12-21 18:39 瀏覽器驗證（暫時專案「T033 暫時驗證」，驗完已刪除，未動既有專案）：Navbar 的 activeIndex 改 2 → 只有 About 有 `aria-current="page"`；cta 清空 → `.tui-navbar .tui-button` 數量 0；filled 計算底色 `rgb(23,23,23)` 等於 theme primary `#171717`。同專案含 Card window（actions「略過, 套用」）、Progress、Navbar，重新整理後 props 都在。匯出 zip（攔截下載後頁內解壓）只含 HTML 與 DESIGN.md；HTML 的 CSS 含 base/display/button，不含 field/choice；HTML 單獨開啟後三個元件與子元素（連結列、CTA、active 連結、標題列、填滿條）的位置尺寸與畫布逐一相同，截圖外觀一致。DESIGN.md 列出 navbar/card-window/progress token 與三個節點。把 Navbar 寬度縮到 320 時連結列截斷不換行。元件庫「導覽」顯示 Tabs、Navbar（2），「狀態回饋」含 Progress，Navbar 詳細頁兩個變體與 HTML 片段正常，console 無錯誤。SPEC-008 剩餘驗收條件全部勾選。
