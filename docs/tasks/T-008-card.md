---
id: T-008
type: task
title: 縮放把手與對齊吸附參考線
status: done
priority: medium
assignee: claude
implements: [SPEC-003]
depends: [T-007]
---

## Description

單選時顯示 8 個縮放把手，Shift 保持比例、最小 8×8。拖曳與縮放時計算對 artboard 邊與中線、同層 node 邊與中線的吸附（門檻 6 screen px），顯示參考線；按住 Cmd/Ctrl 暫停吸附。吸附計算寫成純函式並加單元測試。

完成條件：手動操作確認縮放與吸附行為；吸附函式單元測試通過。

## 實作紀錄

- 純函式在 `src/editor/snap.ts`：`snapMove`、`snapLines`、`resizeRect`、`movingLines`，10 項單元測試，涵蓋邊、中線、同層元件、門檻隨 zoom 換算、保持比例與 8×8 下限。
- 吸附在 world 座標計算，目標是所在 artboard 與同一父層中未被移動的 node；門檻 `6 / zoom`。
- Shift 保持比例時不做吸附，避免吸附把比例拉歪。
- 驗證（瀏覽器派送 pointer 事件，100% zoom）：拖到 x=3 吸附到 0 並顯示 1 條參考線；按住 Cmd 拖到 x=3 不吸附、沒有參考線；吸附 artboard 中線（x=660）；同時吸附另一元件的左邊與上邊（兩條參考線）。把手 se +40/+20 → 160×60；nw＋Shift 保持 8:3 比例；e 往左拖到底停在寬 8；e 把手右緣吸附到相鄰元件左緣 400。
