---
id: T-015
type: task
title: CLI 橋接與 local-cli AiPort：接上 Claude 分析
status: todo
priority: high
assignee: claude
implements: [SPEC-004]
depends: [T-001, T-014]
---

## Description

依 T-001 的實測結果實作 `bridge/vitePlugin.ts`：`GET /api/bridge/status`、`POST /api/analyze-theme`，loopback 與 Origin 檢查、body 驗證、伺服器產生暫存檔名、spawn 不經 shell、只允許 Read、180 秒逾時、client 中斷時 kill、finally 刪暫存。實作 `src/theme-gen/prompt.ts` 與 local-cli AiPort，預覽頁加入分析中狀態、秒數與取消，失敗依錯誤碼提示並可改用只取色。

完成條件：真實截圖分析成功並進入預覽；跨 origin 呼叫得 403；前端傳入路徑無法影響寫檔位置；取消後 2 秒內子程序結束且暫存資料夾被刪；找不到 claude 時顯示安裝提示；以 build:local 靜態產物開啟時顯示「橋接未啟動」並可只取色。
