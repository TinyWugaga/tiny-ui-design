---
id: SPEC-003
type: spec
title: 畫布編輯器：拖曳、縮放、吸附、圖層與屬性面板
status: implemented
date: 2026-12-14
implements: [ADR-001]
adr_rev:
  ADR-001: 031275c258f5b368752618df470a62afd642ee28
---

## Scope

涵蓋：

- 編輯器版面：頂列、左側（元件庫、圖層）、中央無限畫布、右側（屬性、theme）。
- 頁面與 artboard 管理、無限畫布的平移與縮放。
- 元件的新增、選取、拖曳移動、8 點縮放、對齊吸附參考線、鍵盤微調、複製貼上刪除。
- group（建立、解散、進入）與 group 的佈局提示（LayoutHint）編輯。
- 圖層面板、屬性面板、theme 面板。

不涵蓋（v2）：

- 多選後的對齊與分散工具、框選（marquee）、元件鎖定、註解、auto-layout 容器、跨 artboard 拖曳。

說明：建立 group 需要先選多個元件，所以 v1 包含「Shift＋點擊多選」與多選後一起拖曳；對齊／分散工具才是 v2。

## Design

### 座標系

- world 座標：無限畫布上的座標，artboard 以 `canvasX/canvasY` 放在 world 中。
- local 座標：node 相對於父層（artboard 或 group）的座標，存進文件模型。
- viewport：`{ zoom, panX, panY }`，`screen = world × zoom + pan`。
- 換算集中在 `src/editor/coords.ts`，只有 selection overlay 與事件處理會用到；文件模型只存 local 座標。

### 渲染結構

```
<CanvasViewport>            處理平移、縮放、背景點擊
  <World transform=...>     CSS transform: translate(pan) scale(zoom)
    <ArtboardView>          設定 theme CSS variables、overflow: visible
      <NodeView>            position:absolute；group 遞迴渲染 children
  <SelectionOverlay>        不在 transform 內，以 screen 座標畫選取框、把手、吸附線
```

元件本身不接收滑鼠事件（`pointer-events: none` 於元件內部），事件由 NodeView 外層處理，避免表單元素搶焦點。

### 互動

| 操作 | 行為 |
| --- | --- |
| 新增 | 點擊元件庫項目 → 放在目前 artboard 可見區域中央；拖曳元件庫項目到 artboard → 放在放開的位置 |
| 選取 | 點擊選取；Shift＋點擊加選／取消；點空白或 Esc 取消；點 group 內元件先選到 group，雙擊進入 group 選子元件 |
| 移動 | 拖曳選取中的 node；用 pointer capture；整次拖曳為一筆 history |
| 縮放 | 單選時顯示 8 個把手；Shift 保持比例；最小 8×8；group 不提供縮放 |
| 吸附 | 拖曳與縮放時，選取框的左／中／右、上／中／下對齊 artboard 邊與中線、同層其他 node 的邊與中線；門檻 6 個 screen px；顯示參考線；按住 Cmd/Ctrl 暫停吸附 |
| 平移 | 空白鍵＋拖曳、滑鼠中鍵拖曳、觸控板雙指捲動 |
| 縮放畫布 | Cmd/Ctrl＋滾輪或觸控板 pinch，以游標為中心；範圍 10%～400%；Cmd+0 回 100%；Shift+1 縮放到全部 artboard |
| 鍵盤 | 方向鍵移 1px、Shift＋方向鍵 10px；Delete/Backspace 刪除；Cmd+D 複製並偏移 16px；Cmd+C／Cmd+V 使用 app 內部剪貼簿；Cmd+G 建立 group、Cmd+Shift+G 解散；Cmd+] / Cmd+[ 調整疊放順序；Cmd+Z／Cmd+Shift+Z |

文字輸入框聚焦時，上述快捷鍵不作用。

### 頁面與 artboard

- 頂列顯示頁面分頁，可新增、改名、刪除（刪除前確認）。
- 新增 artboard：預設尺寸 Desktop 1440×1024、Tablet 768×1024、Mobile 390×844，或自訂；新 artboard 排在同頁最右側 artboard 右方 80px。
- artboard 標題可拖曳移動 artboard 位置；高度可在屬性面板修改。

### 圖層面板

- 顯示目前頁面的 artboard → node 樹；順序與疊放一致（上方 = 最上層）。
- 雙擊改名；拖曳排序（同一父層內）；眼睛圖示切換 `hidden`；點擊與畫布選取同步。

### 屬性面板

- 單選 component：位置與尺寸（x、y、w、h 數字欄位）；元件 props（依 `PropDef` 產生欄位）；樣式 override（background、textColor、border 寬度／樣式／顏色、radius、shadow、paddingX／Y、fontSize）。每個 override 欄位旁有「回到 theme」按鈕；顏色欄位可選 theme 色票或輸入自訂色碼。
- 單選 group：名稱、位置、LayoutHint（direction、gap、align、窄螢幕行為、備註）。
- 選取 artboard：名稱、斷點、尺寸、背景。
- 多選：只顯示數量與「建立 group」按鈕。

### Theme 面板

- theme 清單：切換目前 theme、複製、刪除（預設 theme 不可刪）、匯入／匯出 JSON。
- token 編輯：色彩、圓角、陰影、字型組合、字級、間距密度；修改即時反映在畫布上，每次修改一筆 history。
- 「從圖片產生」入口連到 SPEC-004 流程。

### 效能目標

單一 artboard 200 個 node 時，拖曳與縮放沒有肉眼可見的延遲；拖曳中只更新被拖曳的 node 與 overlay，不重新渲染整個畫布（store selector 精確訂閱）。

## Acceptance Criteria

- [x] 可新增頁面與三種預設尺寸及自訂尺寸的 artboard。
- [x] 從元件庫點擊與拖曳都能新增元件到 artboard。
- [x] 在 50%、100%、200% zoom 下拖曳元件，元件跟隨游標不偏移，放開後位置數值正確。
- [x] 8 點縮放可用，Shift 保持比例，最小 8×8。
- [x] 拖曳靠近 artboard 邊、中線或其他元件邊緣 6px 內時吸附並顯示參考線；按住 Cmd/Ctrl 時不吸附。
- [x] 表格中所有鍵盤快捷鍵可用，且在文字欄位聚焦時不觸發。
- [x] Shift＋點擊多選後 Cmd+G 建立 group；group 可整體移動、雙擊進入選取子元件、Cmd+Shift+G 解散後子元件位置不變。
- [x] 圖層面板可改名、排序、隱藏，且與畫布選取同步。
- [x] 屬性面板修改 props、override 與 LayoutHint 後即時反映；「回到 theme」清除該 override。
- [x] theme 面板修改 token 後畫布即時更新，並可 undo。
- [x] 一個 artboard 放 200 個元件時，拖曳單一元件流暢（以 React Profiler 確認拖曳中只重新渲染被拖曳的 node 與 overlay）。
- [x] `coords.ts` 的 screen／world／local 換算有單元測試，涵蓋巢狀 group 與非 100% zoom。
