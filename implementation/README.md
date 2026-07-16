# Excalidraw AI 工具 — 实施文档

> 基于 `mcp_excalidraw` 改造。Phase 1–4 完成于 2026-06-03 ~ 2026-06-04；后续 Phase 5–9 与当前待办见仓库根目录权威文档。

## 当前权威文档（优先读这些）

| 文件 | 内容 |
|------|------|
| [../DOCS_BUILD_RUN.md](../DOCS_BUILD_RUN.md) | 构建、启动、运行指南 |
| [../DOCS_ISSUES.md](../DOCS_ISSUES.md) | 已知 Bug、待办、Phase 1–9 摘要 |

## 本目录（早期实施笔记）

| 文件 | 内容 |
|------|------|
| [CHANGELOG.md](CHANGELOG.md) | 开发日志（早期时间线） |
| [01-phase-summary.md](01-phase-summary.md) | Phase 1–4 实施概要 |
| [02-design-decisions.md](02-design-decisions.md) | 设计决策记录 + 质检规则 + 排错指南 |

## 4 Phase 总览

```
Phase 1: 基础连通验证    → 合并双进程，消除 HTTP 中间层
Phase 2: 结构化选中反馈  → 点击元素 → 渲染级数据回传
Phase 3: 闭环编辑 + 质检 → ID-based 修改 + 质检 + 快照回滚
Phase 4: Obsidian 原生集成 → .excalidraw ↔ .excalidraw.md 转换桥
```

## 源码位置

`vendors/mcp_excalidraw/` — 独立 git 仓库，fork 自 [yctimlin/mcp_excalidraw](https://github.com/yctimlin/mcp_excalidraw) (MIT)

## 研究文档

详见 [notes/excalidraw-ai-plan/](../notes/excalidraw-ai-plan/) — 选型分析、竞品参照、可复用设计模式。
