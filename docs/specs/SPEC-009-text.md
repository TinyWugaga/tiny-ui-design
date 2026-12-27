---
id: SPEC-009
type: spec
title: 圖片轉畫面：Text 元件、版面分析與預覽
status: approved
date: 2026-12-25
implements: [ADR-007, ADR-002]
adr_rev:
  ADR-007: 752d949b1895ff66d133b9d9214d98fb5b76fb92
  ADR-002: 1e027d4c58bdc0345714bc0de717018d6b0975df
---

## Scope

涵蓋：

- 新增元件類型 `Text`。
- `AiPort.analyzeScreen`，本機版走 `/api/analyze-screen`，artifact 版走 `sample`。
- 把 Claude 回傳的元件清單整理成一個 artboard。
- 對話框：上傳、分析、原圖與結果並排預覽、加入畫布。

不涵蓋：

- 圖片、圖表、圖示的還原（以留空的 Card 佔位）。
- 一次處理多張圖。
- 沒有 AI 時的降級。

## Design

### Text 元件

| prop | kind | 選項 |
| --- | --- | --- |
| `text` | text | 支援換行 |
| `variant` | select | `h1` / `h2` / `h3` / `body` / `small` / `label` |
| `tone` | select | `default` / `muted` / `primary`，都對應 theme token |
| `align` | select | `left` / `center` / `right` |

DESIGN.md 以 `text-<variant>[-tone]` 輸出，引用對應的 typography 層級。

### 分析

1. `visionSize` 把圖縮到長邊 ≤ 1,568 px 且 `⌈寬/28⌉×⌈高/28⌉ ≤ 1,568`，讓回傳座標對應到實際送出的圖。
2. prompt 帶圖片尺寸與 `flatColors`（圖中大面積的實際色碼，最多 32 色）；`screenJsonSchema()` 由元件 registry 產生，每個元素含 `component`、`box: [x1,y1,x2,y2]`、`group`、`props`、色彩 token、`fontSize` 與 `look`。
3. 最外層另有 `colors`（色彩角色在圖中的實際色碼）與 `looks`（外框樣式表：`radius`、`borderWidth`、`borderColor`、`shadow`、`paddingX`，單位是圖片像素）。外框相同的元件共用一個 `look`。
4. `parseScreen` 逐一驗證，不合格的元素丟掉並計數；最多 120 個。全部不合格時回 `INVALID_OUTPUT`。

### 組裝（`buildScreen`，純函式）

| 步驟 | 規則 |
| --- | --- |
| 縮放 | 依 breakpoint 的預設寬度等比縮放，高度跟著原圖比例 |
| 對齊 | 四個邊各自把圖片上 4 px 內的值吸附到同一條線，容差跟著縮放 |
| 外框 | Button、Input、Textarea、Select、Card、Badge 的圓角、邊框、陰影依 `look` 換算成畫板尺寸；與 theme 或元件預設相同時不寫覆寫 |
| 文字 | 量測文字寬度，加寬到行數與原圖相同；字級與 theme 差超過 15% 才覆寫，Card、Avatar、Alert、Progress、Navbar 不覆寫 |
| 放不下的文字 | Button、Badge 縮 `paddingX`；Input、Textarea、Select 縮 `paddingY`；Checkbox、Radio、Switch 加寬；有標籤的欄位高度不足時往上長，控制項底邊留在原圖位置 |
| 圖層 | 包住別人的元件排在後面；只包住部分群組成員的 Card 併入該群組 |
| 群組 | 成員少於 2 個不建群組；`gap` 取相鄰間距的中位數 |

### 與新 theme 對齊（`matchTheme`）

theme 與版面是兩次獨立的分析，色彩角色可能分配得不同。勾選產生新 theme 時，用 `colors` 覆蓋 theme 的對應角色，並吸附到 `flatColors` 的實際色碼。`rounded.md` 取按鈕與輸入框最常見的圓角、`rounded.lg` 取 Card 最常見的圓角、`shadow.md` 取最常見的陰影，都先換算成畫板尺寸。

### 對話框

- 入口在「新增畫板」的「從圖片產生畫面…」。
- 「同時從圖片產生新 theme」只在目前 theme 是 Neutral 時預設勾選。
- 高寬比超過 2.6 時提示分段截圖。
- 「加入畫布」把 artboard 與 theme 合成一步 undo。

## Acceptance Criteria

- [x] 上傳一張 UI 圖片後，預覽顯示原圖與由現有元件組成的畫面（本機版 `claude -p` 實跑：後台 32 個元件、登入頁 9 個、Nodit 截圖 120 個）。
- [x] 加入畫布後每個元件都是可編輯節點；undo 一次會同時移除 artboard 與新 theme，重新整理後內容仍在（瀏覽器實測）。
- [x] 沒有勾選產生 theme 時，套用後 theme 不變（瀏覽器實測）。
- [x] 取消分析後回到可再次分析的狀態；AI 不可用、逾時、檔案格式錯誤、長圖都有對應訊息（瀏覽器實測，回應為模擬）。
- [x] 按鈕與輸入框的圓角、邊框粗細、陰影與底色和原圖一致，2x 截圖也會換算（本機版以 Tiny 回報的提醒表單截圖實跑，另有單元測試）。
- [x] 單一元素格式錯誤時只丟掉該元素（單元測試）。
- [x] 含 Text 的 DESIGN.md 通過 lint，沒有 error（單元測試）。
- [x] artifact 版以 `sample` 送出一張圖片與同一份 schema（單元測試）。
- [x] 在正式 artifact 環境用 `sample` 實跑一張圖片（Tiny 於 2026-12-27 確認）。
