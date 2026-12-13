---
id: T-001
type: task
title: Spike：claude -p 讀圖並回傳 ThemeDraft
status: done
priority: high
assignee: claude
implements: [SPEC-004]
---

## Description

寫一支丟棄式腳本 `scripts/spike-cli.mjs`：用手寫的簡化 ThemeDraft JSON Schema，對 3 張不同風格的真實 UI 截圖執行 `claude -p --output-format json --json-schema … --allowedTools Read`（cwd 為放圖片的暫存資料夾，不經 shell）。記錄 stdout 的 JSON 結構（structured output 在哪個欄位）、每次耗時、失敗情況，並寫回 SPEC-004 的「本機橋接」段落。若無法穩定讀圖，停下回報，改走 ADR-002 的退路。

完成條件：三張截圖各跑一次都取得可被 schema 驗證的結果；SPEC-004 已補上欄位名稱與實測耗時。
