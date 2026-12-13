---
id: T-003
type: task
title: Button 元件、元件 registry 與 library 預覽頁
status: done
priority: high
assignee: claude
implements: [SPEC-002]
depends: [T-002]
---

## Description

建立 `ComponentDef`／`PropDef`、`src/components/registry.ts`，實作 Button 的所有 variant × size × state，CSS 只用 `var(--tui-*)` 與 `--tui-c-*`，並以 `?raw` 匯入。實作 StyleValue → CSS 的轉換與 override → 元件變數的 inline style。建立 `/#/library` 頁，可切換 theme（先用 Neutral 與一套手寫測試 theme）。加上掃描元件 CSS 寫死色碼／圓角／陰影的測試。這張建立的模式是後續 11 個元件的範本。

完成條件：library 頁顯示 Button 全部組合，切換 theme 即時改變；套用與清除各種 override 有效；`renderToStaticMarkup` snapshot 不含事件屬性或 script；寫死值掃描測試通過。

## 實作紀錄

- 元件模式：根元素共用 `.tui-c`（`base.css`），所有外觀屬性都寫成 `var(--tui-c-*, var(--_*))`；variant／size 只改私有變數 `--_bg`、`--_fg`、`--_radius` 等。後續元件照這個寫法，override 不必知道元件內部結構。
- hover 用 `color-mix(in oklab, <實際底色> 88%, var(--tui-color-background))` 推導，不寫死顏色；focus 用 `outline`，避免在 box-shadow 寫死 px。
- `COMPONENTS` 暫時是 `Partial<Record<…>>`，等 T-004、T-005 補齊 12 個後改成完整 `Record`。
- 寫死值掃描測試：掃 `src/components/library/*.css` 的宣告，色彩字面值（hex、rgb()/hsl()/oklch() 等、常見色名）一律禁止，radius／shadow 宣告禁止長度值；已用刻意違規的 CSS 確認會失敗。
- 驗證：`npm test` 23 項通過；library 頁切換 Neutral → Sunset 後 primary 底色、圓角、字型即時改變；10 種 override 全開後 computed style 全數改變，清除後回到 theme 值；半尺寸（60×20）文字以省略號截斷、不溢出。
