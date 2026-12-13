---
id: T-007
type: task
title: 畫布基礎：artboard、平移縮放、新增選取與拖曳元件
status: todo
priority: high
assignee: claude
implements: [SPEC-003]
depends: [T-003, T-006]
---

## Description

實作 `coords.ts`（screen／world／local 換算與測試）、CanvasViewport／World／ArtboardView／NodeView／SelectionOverlay 結構。可新增三種預設尺寸與自訂 artboard、拖曳 artboard 標題移動；空白鍵／中鍵／觸控板平移，Cmd/Ctrl＋滾輪與 pinch 以游標為中心縮放（10%～400%、Cmd+0、Shift+1）。元件庫面板可點擊或拖曳新增 Button；點擊選取、Esc 取消、拖曳移動且一次拖曳為一筆 history。

完成條件：在 50%／100%／200% zoom 下拖曳元件不偏移、放開後位置正確；coords 測試涵蓋巢狀座標與非 100% zoom；移動可 undo。
