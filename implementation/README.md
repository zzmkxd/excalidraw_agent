# Excalidraw AI 工具 — 实施文档

> 基于 `mcp_excalidraw` 改造，4 个 Phase 已于 2026-06-03 ~ 2026-06-04 全部完成。

## 文档索引

| 文件 | 内容 |
|------|------|
| [CHANGELOG.md](CHANGELOG.md) | 开发日志（权威时间线） |
| [01-phase-summary.md](01-phase-summary.md) | 4 个 Phase 实施概要 |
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
