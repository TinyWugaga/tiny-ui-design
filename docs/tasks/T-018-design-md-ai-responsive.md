---
id: T-018
type: task
title: 驗證 DESIGN.md 能讓 AI 做出 responsive 頁面
status: done
priority: low
assignee: claude
implements: [SPEC-005]
depends: [T-017]
---

## Description

設計一組 desktop（1440）＋ mobile（390）artboard 的範例頁面，匯出後交給 Claude Code，要求依 DESIGN.md 做成 responsive 頁面。在兩個寬度下截圖，與 artboard 設計比對區塊排列。依結果調整 Layout 段落的寫法，或記錄需要 v2 auto-layout 的理由。

完成條件：兩個寬度的區塊排列與 artboard 一致（人工核對），結果與調整記錄寫在本 Task。

## 實作紀錄

### 範例

`scripts/t018-sample.ts` 是一個咖啡訂閱 landing page，畫成 Desktop（1440×1024）與 Mobile（390×1260）兩個畫板，兩邊的元素同名：

- Header（Logo、Nav、CTA）：橫向；Mobile 沒有 Nav。
- Hero 卡片。
- Features（三張卡片）：Desktop 橫排，Mobile 直排。
- Signup（Email、Subscribe）：Desktop 橫排、底部對齊，Mobile 直排。
- Notice 提示。

證據放在 `docs/evidence/T-018/`：匯出的 DESIGN.md、兩個畫板的 HTML、兩次 AI 產出的頁面、第 1 次在兩種寬度的截圖。

### 方法

在匯出目錄執行 `claude -p`（Claude Code 2.1.341，CLI 預設模型），要求依 DESIGN.md 做成單檔 responsive 頁面，並在元素上加 `data-node`、`data-name` 方便核對。

核對方式：在 1440 與 390 兩種寬度，把畫板 HTML 與 AI 產出放進同寬的 iframe，量每個 `data-node` 的位置。對閱讀順序上每對相鄰元素，比較兩者的相對關係（右側、下方）是否相同。另外檢查 390～1920 之間是否出現橫向捲軸，並看過截圖。

### 結果

| 次數 | 輸入 | 耗時／費用估算 | 1440 排列 | 390 排列 | 橫向溢出 |
| --- | --- | --- | --- | --- | --- |
| 1 | DESIGN.md＋兩個 HTML | 77 秒／$0.78 | 9 對全部一致，座標與尺寸完全相同 | 8 對全部一致，Nav 隱藏 | 無 |
| 2 | 只有 DESIGN.md（加上斷點對應段落後） | 71 秒／$0.40 | 全部一致 | 全部一致，Nav 隱藏 | 無 |

- 兩次都用 flex／grid 加一個 767px 的 media query 實作，沒有使用絕對定位。
- 第 1 次因為我沒有開放 Edit 工具，AI 想移除表單上的 `onsubmit="return false"`（違反「不使用 JS」）但被擋，沒改成。這是我給的工具設定造成的，與 Layout 資訊無關；第 2 次開放 Edit 後沒有這個問題。
- 兩次都把卡片高度寫死成畫板上的尺寸，所以卡片內有大量留白。這符合「與畫板一致」，但實際產品通常希望高度隨內容調整。

### 依結果調整的 Layout 寫法

第 1 次中，AI 要自己比對兩個畫板，才推斷出「同名元素是同一個元素」「Mobile 隱藏 Nav」。所以在 DESIGN.md 的 Layout 段落，每個多畫板的頁面加上斷點對應說明：

- 列出各畫板的寬度。
- 說明同名元素是同一個元素，實作時只寫一份。
- 列出較窄畫板「隱藏」與「才出現」的元素。

第 2 次只給 DESIGN.md，結果仍完全一致，表示 Layout 段落本身就足夠描述兩種斷點的排列。

### 結論

這個範例不需要 v2 auto-layout，LayoutHint 加上斷點對應已足夠。可能的後續改進：讓 LayoutHint 能標示「高度依內容」，避免 AI 寫死高度。這次沒有實作。

真實 `claude -p` 共呼叫 2 次，上限是 3 次。
