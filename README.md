# learn_git — Excalidraw AI / MCP 工作区

本仓库是 `mcp_excalidraw` 的本地开发与集成工作区。MCP 源码在子模块 `vendors/mcp_excalidraw/`。

AI 约定见 [CLAUDE.md](CLAUDE.md)。人类上手见下表。

## 从这里开始

| 文档 | 用途 |
|------|------|
| [DOCS_BUILD_RUN.md](DOCS_BUILD_RUN.md) | 安装、构建、运行、暂存调试、环境变量 |
| [DOCS_ISSUES.md](DOCS_ISSUES.md) | Bug / 待办 / Phase（唯一待办源）；O 体验优化已完成 |
| [CLAUDE.md](CLAUDE.md) | AI 红线与命令速查 |

## 目录速览

- `vendors/mcp_excalidraw/` — MCP 服务器（独立 git 子模块）
- `.cursor/mcp.json` — Cursor IDE / CLI MCP 配置（`excalidraw-ai`）
- `.mcp.json` — Claude Code MCP 配置（Cursor 不读）
- [`archive/`](archive/) — 历史调研与早期实施笔记（**非现役**）

> 子模块 `README.md` 含上游 canvas/Docker 叙事；本地以 `DOCS_BUILD_RUN.md` / `DOCS_ISSUES.md` / `CLAUDE.md` 为准。
