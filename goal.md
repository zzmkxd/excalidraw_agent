# goal — Phase Q：脚本债归档提质

> 给执行 agent：可整段粘贴进 `/goal` 或直接当任务书。  
> 权威待办：`DOCS_ISSUES.md`。出图红线：`CLAUDE.md` / `.cursor/rules/excalidraw-mcp*.mdc`。

---

## 这活为什么干

`scripts/export-*` 曾被当成「出业务图」捷径，观感差且违反 MCP 唯一路径。smoke/soak 是回归，却和产品出图挤在同一目录、npm 脚本名也像日常命令。要把它们降级成「仅 CI / 归档」，并清掉 skills 里误导性的 browser canvas 叙事——**先搬清、再改质量，不借机重写出图引擎。**

## 我替领导拍的板

- 本目标只做 **Q**；不做 A/C 包装上架，不重画业务图，不改 `assignParallelGaps` 绕线。
- P8 三张图人目视由领导并行做；执行者不假装 Obsidian 验收通过。
- `export-*.mjs`：**移入归档目录并删掉 npm `export:*` 脚本**，禁止再当产品入口。
- smoke/soak：**迁到 `scripts/qa/`**，`package.json` 脚本路径跟着改，命令名可保留（`smoke:all` 等）但 README/DOCS 写明「仅 CI」。
- skills：保留文件，**顶部硬横幅 + 删改会诱导走 canvas/REST/截图的步骤**；以根 `DOCS_*` 为准，不整份重写英文教程。
- 工作区：`vendors/mcp_excalidraw` 为主；根目录只改文档指向（`DOCS_*` / `CLAUDE.md` / `README` 必要一句）。
- 猜的：归档路径用 `vendors/mcp_excalidraw/scripts/archive/`（若已有更好惯例可沿用，在 PROGRESS 记一句）。

## 地界（白名单）

**可改**

- `vendors/mcp_excalidraw/scripts/**`（移动/归档 export、smoke、soak、verify）
- `vendors/mcp_excalidraw/package.json` 的 scripts 字段
- `vendors/mcp_excalidraw/skills/**`（去误导、加横幅）
- `vendors/mcp_excalidraw/README.md`（脚本角色说明）
- 根 `DOCS_ISSUES.md` / `DOCS_BUILD_RUN.md` / `CLAUDE.md` / `README.md` 中与脚本路径相关的句子
- 本目录 `PROGRESS.md` / `BLOCKED.md`（自建）

**禁区**

- 用 export/smoke/soak **画出**业务 `.excalidraw.md` 当验收
- 恢复 browser canvas / REST / WS / Mermaid DOM / P6
- 删除或弱化单元测试、给测试加 `.skip`、改断言放水
- 改 MCP 出图核心：`batch_create` / `bind_arrows` / preset JSON 语义（除非移动文件断了 import 才最小修）
- 提交密钥、改 git config、force push

## 基线（动手前复核）

在 `vendors/mcp_excalidraw`：

- `npm test` → **91** tests passed（2026-08-14 实测；以你跑出的数为准，记入 PROGRESS）
- 待归档：`scripts/export-mcp-workflow.mjs`、`scripts/export-mcp-workflow-guide.mjs`
- 待迁移：`smoke-export-staging.mjs`、`verify-staging-smokes.mjs`、`soak-template-faithful.mjs`、`soak-vault-themes.mjs`
- npm 现有：`smoke:staging` / `smoke:verify` / `smoke:all` / `soak:faithful` / `soak:vault` / `export:workflow-guide`

## 任务顺序

0. 读 `DOCS_ISSUES.md`「Q」、`CLAUDE.md` 红线；跑 `npm test` 记基线；写 ≤10 行开工回执到 `PROGRESS.md`。
1. 建 `scripts/archive/`：移入两个 `export-*.mjs`；写 `scripts/archive/README.md`（一句：历史手搓导出，禁止产品出图）。
2. 建 `scripts/qa/`：迁入 smoke / verify / soak；改 `package.json` 路径；**删除** `export:workflow-guide`（或等价 export npm 脚本）。
3. 跑通：`npm test`；`npm run smoke:all`（若环境缺导出目录，在 PROGRESS 记失败原因，不得为了绿而空实现）。
4. skills：`excalidraw-skill` / `excalidraw-edit-skill` 顶部确认有「本工作区无 canvas…勿照抄」；正文删/改会让人去开 `localhost:3000`、REST、`get_canvas_screenshot` 当主路径的段落，改指向 MCP + Obsidian 文件桥。
5. 根文档与子模块 README：脚本 = 仅 CI/回归；出图 = MCP only；更新 Q 状态为进行中/完成摘要（一两句，不写小说）。
6. 自检清单进 PROGRESS；停。

同一验收连败 3 次 → 换项或写 `BLOCKED.md` 停，禁止硬闯。

## 完成条件（硬指标）

1. `cd vendors/mcp_excalidraw && npm test` → passed 数 **≥ 开工基线**，skipped **0**。
2. 仓库内 **不存在** 仍挂在 `package.json` scripts 上的 `export:*` 产品入口；两个 `export-mcp-workflow*.mjs` 仅出现在 `scripts/archive/`（或等价归档路径）。
3. `smoke:*` / `soak:*` 的 node 入口文件在 `scripts/qa/`（或文档写明的 qa 路径），且 `DOCS_BUILD_RUN` / 子模块 README 写明「仅 CI，禁止代画出图」。
4. 两个 skills 打开后 **前 30 行内** 能看到禁止 canvas/REST 主路径的警告；正文不再把 `get_canvas_screenshot` / `npm run canvas` 写成默认步骤。

## 防作弊

- 禁止：删测试、`.skip`、放宽断言、`|| true` 糊弄 npm script、把失败脚本改成 `echo ok`。
- 禁止：为了「文档好看」把未迁文件说成已迁——以 `Get-ChildItem` / `ls` 路径为准。
- 进度只写 `PROGRESS.md`；接手先读再干。

## 验收命令（明卷）

```bash
cd E:\Learn_zone\Code_zone\learn_git\vendors\mcp_excalidraw
npm test
# 应找不到产品 export 脚本：
npm pkg get scripts | findstr export
# Windows 列目录确认归档与 qa：
dir scripts\archive
dir scripts\qa
```

跑完把 PROGRESS 摘要留给管理者验收。
