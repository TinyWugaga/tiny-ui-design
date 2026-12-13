---
id: T-007
type: task
title: 畫布基礎：artboard、平移縮放、新增選取與拖曳元件
status: done
priority: high
assignee: claude
implements: [SPEC-003]
depends: [T-003, T-006]
---

## Description

實作 `coords.ts`（screen／world／local 換算與測試）、CanvasViewport／World／ArtboardView／NodeView／SelectionOverlay 結構。可新增三種預設尺寸與自訂 artboard、拖曳 artboard 標題移動；空白鍵／中鍵／觸控板平移，Cmd/Ctrl＋滾輪與 pinch 以游標為中心縮放（10%～400%、Cmd+0、Shift+1）。元件庫面板可點擊或拖曳新增 Button；點擊選取、Esc 取消、拖曳移動且一次拖曳為一筆 history。

完成條件：在 50%／100%／200% zoom 下拖曳元件不偏移、放開後位置正確；coords 測試涵蓋巢狀座標與非 100% zoom；移動可 undo。

## 實作紀錄

- 結構：`CanvasViewport`（平移、縮放、背景點擊、拖放）→ `World`（`translate(pan) scale(zoom)`）→ `ArtboardView`（theme CSS variables）→ `NodeView`（memo，元件內部 `pointer-events: none`）；`SelectionOverlay` 在 transform 外以 screen 座標繪製。
- 拖曳共用 `trackDrag()`：移動超過 3px 才 `begin()`，所以單純點擊不會產生 history；移動量以 `screen delta / zoom` 換算。
- 點擊新增：放在「選取項目所在的 artboard」，沒有選取時放在可見區中心所在或最近的 artboard，位置夾在 artboard 範圍內。
- 觸控板雙指捲動平移、Cmd/Ctrl＋滾輪與 pinch（瀏覽器送出帶 ctrlKey 的 wheel）縮放。
- 驗證（瀏覽器實際滑鼠拖曳，螢幕位移 128×76.8 CSS px）：50% → 位移 256×154、100% → 128×77、200% → 64×39，皆符合 `delta / zoom`；每次拖曳 history 只增加 1 筆，undo 回到拖曳前；選取框與元件的 screen rect 完全重合。拖放新增 Card 的中心點落在放開位置；自訂尺寸 artboard 排在最右側 +80px；Cmd+0、Shift+1、Esc、以游標為中心的滾輪縮放（錨點漂移 0）、拖曳 artboard 標題皆正常。
