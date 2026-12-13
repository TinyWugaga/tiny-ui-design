---
id: ADR-001
type: adr
title: 前端技術棧：React + 自製 DOM 畫布 + 純 CSS 元件
status: accepted
date: 2026-12-14
---

## Summary

- 要做什麼：決定設計工具的框架、畫布拖曳／縮放的實作方式、元件庫的樣式方案。
- 用什麼做：React 19 + TypeScript + Vite；畫布用 DOM 渲染、拖曳縮放與吸附自己用 pointer events 寫；12 個元件用純 CSS + CSS variables，編輯器外框用 Tailwind v4。
- 主要風險：自寫拖曳／吸附的工作量被低估，畫布縮放下的座標換算容易出錯。

## Context

需求見 `docs/REQUIREMENTS.md`。兩個硬條件決定了大半選擇：

1. 匯出的 HTML 必須和畫布上看到的一樣（WYSIWYG）。元件如果在畫布上是一種實作、匯出時是另一種，兩邊一定會漂移。
2. 畫布要支援縮放、對齊吸附參考線、group、undo/redo 交易，v2 還要多選與 auto-layout。

套件現況（2026-12-14 以 `npm view` 查詢）：react 19.3.1、vite 8.4.2、typescript 7.0.2、tailwindcss 4.3.5、zustand 5.1.0；react-moveable 0.56.0 最後發布於 2023-12（已三年沒更新）；react-rnd 10.5.6（2026-12 仍有發布）；konva 10.14.0。

## Options

畫布實作（主要取捨）：

| 選項 | 怎麼做 | 代價 | 適合的情況 |
| --- | --- | --- | --- |
| A. DOM 畫布 + 自寫 pointer events | 元件直接以 React 元件渲染在 artboard 裡，外層一個 selection overlay 處理拖曳、8 點縮放、吸附線 | 要自己寫約數百行的拖曳／縮放／吸附邏輯，並處理 zoom 下的座標換算 | 需要完全掌控互動、要接 undo 交易與未來多選 |
| B. DOM 畫布 + react-rnd | 每個元件包一層 `<Rnd>`，由套件處理拖曳縮放 | 吸附到其他元件、參考線仍要自己算；套件以單一元件為單位，v2 多選要繞路 | 只要基本拖曳縮放、不需要吸附 |
| C. DOM 畫布 + react-moveable | 套件內建吸附、參考線、群組拖曳 | 套件三年沒更新，React 19 相容性要自己扛；出問題只能 fork | 想最快拿到完整互動，接受維護風險 |
| D. Canvas 渲染（Konva） | 元件畫在 `<canvas>` 上，像 Figma | 元件要實作兩次：canvas 版給畫布、HTML 版給匯出，WYSIWYG 無法保證 | 物件數上萬、需要高效能繪圖的工具 |

元件樣式：

| 選項 | 怎麼做 | 代價 | 適合的情況 |
| --- | --- | --- | --- |
| 純 CSS + CSS variables | 每個元件一份 CSS，用 `.tui-button` 這類 class，值全部讀 `var(--tui-*)` | 沒有 utility class 的便利 | 樣式要原封不動匯出 |
| Tailwind | 元件用 utility class | 匯出時要把用到的 class 編譯成 CSS 一起帶出去，runtime 做這件事很麻煩 | 元件只在 app 內使用 |

## Decision

採用 React 19 + TypeScript + Vite，畫布用選項 A，元件用純 CSS + CSS variables。

- 框架選 React：你的主力，且元件同時是畫布渲染與匯出的來源（匯出時用 `renderToStaticMarkup` 產生 HTML），React 在這點上最直接。
- 畫布選 A：D 會讓元件寫兩次，違反 WYSIWYG；C 的維護風險放在核心互動上不划算；B 只省下拖曳縮放這最簡單的部分，吸附與參考線還是要自己寫。自寫的好處是座標、吸附、undo 交易都在同一個 store 裡，v2 加多選時不用拆套件。
- 元件選純 CSS：同一份 CSS 在畫布上用、匯出時原樣內嵌，畫面一致由結構保證，不靠測試追。theme 就是一組 `:root` 上的 CSS variables；單一實例的 override 寫成該元素的 inline style。
- 編輯器自己的外框（側欄、面板）用 Tailwind v4，和元件 CSS 分開命名空間，使用者的 theme 不會汙染編輯器 UI。
- 狀態管理用 zustand；undo/redo 以「指令（patch）堆疊」實作，細節寫在 Spec。

## Risks

| 風險 | 發生時的影響 | 怎麼降低 |
| --- | --- | --- |
| 自寫拖曳／吸附低估工作量 | 畫布里程碑延期 | 第一個 Task 先做只有拖曳＋縮放＋zoom 的最小畫布，驗證座標模型後再加吸附 |
| zoom 下的座標換算錯誤 | 拖曳位置偏移、吸附線對不準 | 所有座標存 artboard 座標系，只在 overlay 做一次 screen↔artboard 換算，並寫單元測試 |
| 元件 CSS 和編輯器 CSS 互相影響 | 畫布上的元件長得跟匯出不一樣 | 元件 class 一律 `tui-` 前綴；artboard 容器重設繼承樣式；匯出後用瀏覽器截圖比對 |
| TypeScript 7（原生編譯器）工具鏈相容性 | 某些 Vite 或 lint 外掛不支援 | 初始化專案時先驗證；不相容就鎖 5.x |

## Consequences

- 變容易：匯出 HTML 幾乎免費（同一份元件與 CSS）；之後新增元件只要寫一個 React 元件 + 一份 CSS + 屬性定義。
- 變難：畫布互動全部自己負責，包括 v2 的多選與 auto-layout。
- 之後要注意：元件不能依賴 JS 狀態才呈現外觀（匯出不帶 JS），variant 與 state 一律用 class 或 data 屬性表達。
