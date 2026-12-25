---
id: T-042
type: task
title: 修正圖片轉畫面的圓角、邊框與陰影
status: done
implements: [SPEC-009]
---

## Description

版面分析原本不問外框樣式，元件一律套用預設的 1 px 邊框、無陰影，圓角又直接用了 2x 截圖的像素值。改為由分析回傳 `looks` 與 `colors`，本機換算成畫板尺寸並對齊新 theme（SPEC-009）。
