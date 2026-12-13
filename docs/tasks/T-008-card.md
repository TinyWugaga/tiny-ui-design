---
id: T-008
type: task
title: 縮放把手與對齊吸附參考線
status: todo
priority: medium
assignee: claude
implements: [SPEC-003]
depends: [T-007]
---

## Description

單選時顯示 8 個縮放把手，Shift 保持比例、最小 8×8。拖曳與縮放時計算對 artboard 邊與中線、同層 node 邊與中線的吸附（門檻 6 screen px），顯示參考線；按住 Cmd/Ctrl 暫停吸附。吸附計算寫成純函式並加單元測試。

完成條件：手動操作確認縮放與吸附行為；吸附函式單元測試通過。
