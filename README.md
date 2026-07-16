# learn_git — Excalidraw AI / MCP 工作区

本仓库是 `mcp_excalidraw` 的本地开发与集成工作区。MCP 源码在子模块 `vendors/mcp_excalidraw/`。

## 从这里开始

| 文档 | 用途 |
|------|------|
| [DOCS_BUILD_RUN.md](DOCS_BUILD_RUN.md) | 安装、构建、运行、环境变量、FAQ |
| [DOCS_ISSUES.md](DOCS_ISSUES.md) | 已知 Bug、待办、Phase 1–12 完成记录；下一优先真实笔记压测 |

## 目录速览

- `vendors/mcp_excalidraw/` — MCP 服务器（独立 git 子模块）
- `.mcp.json` — MCP 服务器启动配置（`excalidraw-ai`）
- `implementation/` — 早期 Phase 1–4 实施笔记（历史）
- `notes/excalidraw-ai-plan/` — 选型与调研笔记

> 子模块内 `vendors/mcp_excalidraw/README.md` 仍偏向上游完整版（含 browser canvas / Docker 叙事）。本地以 `DOCS_BUILD_RUN.md` / `DOCS_ISSUES.md` 为准。
