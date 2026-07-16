# Excalidraw AI — 历史调研笔记（非现役）

> **归档文档。** 现役待办 / 运行方式见仓库根  
> [`DOCS_ISSUES.md`](../../DOCS_ISSUES.md) · [`DOCS_BUILD_RUN.md`](../../DOCS_BUILD_RUN.md) · [`CLAUDE.md`](../../CLAUDE.md)。  
> 调研期：2026-05-27 ~ 2026-05-30；状态快照 2026-07-10。

目标回顾：让 Claude 直接编辑 `.excalidraw.md`，实现「选中 → 自然语言 → 精准修改」。

---

## 文档索引

| 文件 | 内容 |
|------|------|
| [01-background-architecture.md](01-background-architecture.md) | 选型对比、早期架构设想 |
| [02-external-references.md](02-external-references.md) | 竞品与灵感来源 |
| [03-reusable-patterns.md](03-reusable-patterns.md) | 开源设计模式摘录 |
| [TODO.md](TODO.md) | **调研期 backlog（非当前冲刺）** |

### 分阶段实现 — 状态（停更于 P4）

| Phase | 内容 | 状态 |
|-------|------|------|
| P1–P4 | 合并进程、选中反馈、闭环编辑、Obsidian 桥 | ✅ 已完成（2026-06） |

> **P5 及以后**（模板、gap、bound text、checklist 等）以根目录 [`DOCS_ISSUES.md`](../../DOCS_ISSUES.md) Phase 表为准，本表不再更新。

早期实施笔记见 [`../implementation/`](../implementation/)。

---

## 关键结论速览（历史）

**选定底座**：[mcp_excalidraw](https://github.com/yctimlin/mcp_excalidraw)（MIT）— 现位于主仓 `vendors/mcp_excalidraw/`。

**已采纳原则**：结构化选中反馈、`update_element` ID 编辑、选中上报（原 frontend 路径；现行工作区为 MCP-only）。

**勿再查找**：本地已不包含 `vendors/next-ai-draw-io/`、`vendors/tldraw/`；竞品仅作当时调研参考，见 02/03 正文。
