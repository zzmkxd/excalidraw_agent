# excalidraw_ai — Excalidraw MCP 工作区

本地开发与集成仓库（路径：`E:\Code_zone\excalidraw_ai`；历史名 learn_git）。MCP 源码在 `vendors/mcp_excalidraw/`（对外开源名：[excalidraw-mcp-obsidian](https://github.com/zzmkxd/excalidraw-mcp-obsidian)）。

## 合法出图路径（唯一）

Agent / MCP tools：

`read_diagram_guide` → preset / tokens → `batch_create_elements` → `bind_arrows` → `export_to_obsidian` → **Obsidian 打开验收**

仓库内 `scripts/smoke-*`、`soak-*`、`export-*` 是早期回归/压测，**不是**日常出图方式。

AI 硬约束见 [CLAUDE.md](CLAUDE.md) 与 [.cursor/rules/excalidraw-mcp.mdc](.cursor/rules/excalidraw-mcp.mdc)。

## 从这里开始

| 文档 | 用途 |
|------|------|
| [DOCS_BUILD_RUN.md](DOCS_BUILD_RUN.md) | 安装、构建、暂存调试、环境变量、MCP 排障 |
| [DOCS_ISSUES.md](DOCS_ISSUES.md) | Bug / 待办 / Phase（唯一待办源） |
| [goal.md](goal.md) | 当前可交给执行 agent 的目标书（Phase Q） |
| [CLAUDE.md](CLAUDE.md) | AI 红线与合法路径 |
| [style-lock-html/](style-lock-html/) | Quiet Spec HTML+SVG 真源（`v2/`；Gate `v2/gate.ps1`） |
| `vendors/mcp_excalidraw/src/templates/` | MCP guide MD + `fixtures/` + presets（catalog / playbook） |
| Obsidian `Excalidraw/v2/` | 中文命名 fixture 验证集（`export-obsidian-v2-fixtures.mjs`） |
| [`archive/`](archive/) | 历史调研与交接快照（**非现役待办**） |

## 目录速览

- `vendors/mcp_excalidraw/` — MCP 服务器（独立 git）
- `.cursor/mcp.json` — Cursor MCP（`excalidraw-ai`）
- `.cursor/rules/` — Agent 硬约束
- `.mcp.json` — Claude Code MCP（Cursor 不读）
- [`archive/`](archive/) — 历史调研（**非现役**）
