# Excalidraw AI 工具架构规划

> 2026-05-27 ~ 2026-05-30 调研讨论，2026-07-10 更新状态
>
> 目标：让 Claude 具备直接编辑 `.excalidraw.md` 文件的能力，实现"选中元素 → 自然语言描述 → AI 精准修改"的智能画图工作流。

---

## 文档索引

| 文件 | 内容 |
|------|------|
| [01-background-architecture.md](01-background-architecture.md) | 选型对比、架构设计、工具矩阵、已完成改造、融合借鉴清单 |
| [02-external-references.md](02-external-references.md) | 灵感来源（yu-ai-code-mother / 美团 NoCode）、竞品分析（Gemini Canvas / Figma AI / next-ai-draw-io / Claude Artifacts）、可迁移设计 |
| [03-reusable-patterns.md](03-reusable-patterns.md) | 开源项目概览 + 11 个源码级设计模式（含代码片段） |
| [TODO.md](TODO.md) | 未完成任务清单 |

### 分阶段实现 — 状态

| Phase | 内容 | 状态 |
|-------|------|------|
| P1 | 合并双进程、去掉 HTTP 中间层、WS 降级 | ✅ 已完成 |
| P2 | 点击→结构化数据回传、get_selection / get_element_context | ✅ 已完成 |
| P3 | 闭环修改 + 质检 + 快照安全网 + 三重试恢复 | ✅ 已完成 |
| P4 | .excalidraw↔.excalidraw.md 转换桥 + Obsidian EA 脚本 | ✅ 已完成 |

> 实现细节见 `../../implementation/` 目录及 git log。

---

## 关键结论速览

**选定技术底座**：[mcp_excalidraw](https://github.com/yctimlin/mcp_excalidraw)（MIT）

**核心创新**：结构化选中数据（textOverflow / overlaps / renderedBounds）替代纯截图作为主反馈通道 — 已实现。

**行业参照**（三原则已采纳）：
- Gemini Canvas "Select and Ask" → `get_selection` 工具
- next-ai-draw-io `edit_diagram` → `update_element(id, {...})`
- tldraw `TargetShapeTool` → 前端选中上报

**可复用开源（MIT）**：
- `vendors/mcp_excalidraw/` — 核心底座
- `vendors/next-ai-draw-io/` — ID-based edit 模式参考
- `vendors/tldraw/` — TargetShapeTool 模式参考
