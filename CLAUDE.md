<!-- nodit:start v7 -->
Nodit 的卡片格式與規則寫在 AGENTS.md，由下一行匯入：

@AGENTS.md

### Claude Code skills

建立卡片時使用 `/nodit-adr`、`/nodit-spec`、`/nodit-milestone`、`/nodit-task`；撰寫或更新架構文件時使用 `/nodit-architecture`；評估卡片時使用 `/nodit-review`；處理 review 的 findings 時使用 `/nodit-review-resolve`。

### 開發工作流程

開發任務（新功能、行為變更）從 `/nodit-flow` 開始：它會對齊需求、把技術選擇寫成 ADR、拆 Task、實作與驗證，並把進度寫回卡片。
<!-- nodit:end -->

### main 與 artifact 同步

`main` 有更新內容（合併 PR、直接 commit 或 pull 到新 commit），而且變動包含會影響產物的檔案時，在同一輪把線上 artifact 同步到最新的 `main`，不必再詢問。

會影響產物的檔案：`src/`（只改 `*.test.*` 不算）、`public/`、`index.html`、`vite.config.ts`、`tsconfig.json`、`package.json`、`package-lock.json`。用 `git diff --name-only <更新前的 main> <更新後的 main>` 判斷；無法確定更新前的 commit 時，照常同步。只改其他檔案（例如 `docs/`、`CLAUDE.md`）時不同步。

步驟：

1. 確認工作目錄在 `main`、沒有未 commit 的修改，且與 `origin/main` 一致。
2. 執行 `npm test` 與 `npm run build:artifact`；任一失敗就不發布，並回報原因。
3. 用 `publish_files` 更新既有的「Tiny UI Design」（slug `34d2c433-21b5-4ef8-b243-db331c4513f4`），不要另開新的 artifact。`base_version` 取自 `get_artifact`，`mode: replace`，一次送出 `dist/artifact/` 的所有檔案，`label` 寫 `main <short sha>`。
4. 用 `list_files` 核對線上檔案的 sha256 與本機產物一致，再回報完成。

無法發布時（例如沒有 artifact 工具），在回覆裡明說 artifact 尚未同步與落後的 commit。
