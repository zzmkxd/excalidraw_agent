# Excalidraw AI 工具 — 早期实施笔记（非现役）

> **归档文档。** Phase 1–4（2026-06-03 ~ 2026-06-04）。  
> **Phase 5–12 与当前待办**以仓库根 [`DOCS_ISSUES.md`](../../DOCS_ISSUES.md) / [`DOCS_BUILD_RUN.md`](../../DOCS_BUILD_RUN.md) 为准。

## 本目录

| 文件 | 内容 |
|------|------|
| [CHANGELOG.md](CHANGELOG.md) | 早期逐步开发日志（已停更；其后看 git log） |
| [01-phase-summary.md](01-phase-summary.md) | Phase 1–4 实施概要 |
| [02-design-decisions.md](02-design-decisions.md) | 设计决策 + 质检规则（历史） |

## 4 Phase 总览（历史）

```
Phase 1: 基础连通验证    → 合并双进程，消除 HTTP 中间层
Phase 2: 结构化选中反馈  → 点击元素 → 渲染级数据回传
Phase 3: 闭环编辑 + 质检 → ID-based 修改 + 质检 + 快照回滚
Phase 4: Obsidian 原生集成 → .excalidraw ↔ .excalidraw.md 转换桥
```

调研笔记见 [`../notes-excalidraw-ai-plan/`](../notes-excalidraw-ai-plan/)。
