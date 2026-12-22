# 需求共識（v1）

2026-12-14 經 nodit-grill 訪談定案。技術選擇見 ADR-001、ADR-002、ADR-003。

## 產品形態

- 本機單人使用的前端 SPA，以 Vite server 啟動（附帶呼叫 Claude Code CLI 的本機橋接）；資料存 IndexedDB，可匯入／匯出專案 JSON。
- 之後要能打包放上 Claude artifact（打包形式見 ADR-003）；儲存層與 AI 呼叫層可替換。
- 元件庫只在工具內使用，不做 CLI／registry 發佈。

## Theme

- 一次上傳 1～3 張參考圖產生 theme：色彩（primary、secondary、background、surface、text、border、狀態色）、圓角、陰影、字體（family、字級比例）、間距密度。
- 分析後先顯示預覽，可在 theme editor 微調，確認才存。
- 一個專案可存多套 theme 並切換；內建一套中性預設 theme。
- 本機版透過本機橋接呼叫 Claude Code CLI（`claude -p`），用使用者的訂閱額度，不需 API key；artifact 版用 artifact 的 Claude。theme JSON 可匯入匯出。
- v1 只有 light mode。

## 元件（12 個，靜態外觀）

Button、Input、Textarea、Select、Checkbox、Radio、Switch、Card、Badge、Avatar、Tabs、Alert。variant 與 state 由屬性面板切換，不做真實互動。Dialog、Dropdown、Toast 延到 v2。

## 畫布與編輯

- 專案 → 頁面 → 多個斷點 artboard（例如 1440、390）；元件在 artboard 內絕對定位。
- 全域 theme token + 單一實例 override 兩層。
- 屬性面板：大小、背景、陰影、邊框、圓角、padding、文字內容、variant、state。
- v1 必做：拖曳、縮放、undo/redo、對齊吸附參考線、圖層面板（排序、group、命名）、複製刪除、鍵盤微調。
- v2：多選對齊／分散、元件鎖定、註解、auto-layout 容器。

## 匯出（zip）

- 每個 artboard 一個 HTML：CSS 內嵌、theme 寫成 CSS variables、不帶 JS。
- 一份 DESIGN.md：token 對齊 Google DESIGN.md 規格（alpha 版，YAML front matter + 固定章節順序），加上使用的元件與 Layout 段落；Layout 寫各 group 的方向、間距與窄螢幕行為，讓 AI 能改寫成 responsive。
