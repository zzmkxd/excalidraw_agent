# Excalidraw AI 工具 — 分阶段实现总览

> 基于 `mcp_excalidraw` 改造，融合 tldraw / next-ai-draw-io 的设计模式，最终产出 Obsidian 原生 `.excalidraw.md`。

## 4 Phase 依赖关系

```
Phase 1: 基础连通验证           ← 基石：改造 mcp_excalidraw，合并双进程
    │                             运行时：合并 Server + 浏览器 localhost:3000
    │
    ├──→ Phase 2: 结构化选中反馈  ← 浏览器端点击元素 → 渲染级数据回传
    │         │                   运行时：同上 + get_selection MCP 工具
    │         │
    │         └──→ Phase 3: 闭环编辑 + 质检  ← ID-based 修改 + 自动质检 + 快照回滚
    │                   │                   运行时：同上 + Quality Checklist
    │                   │
    │                   └──→ Phase 4: Obsidian 原生集成  ← .excalidraw.md 格式转换桥
    │                                       运行时：Obsidian + Custom Frames 替代独立浏览器
    │                                       单窗口：左面板 .excalidraw.md / 右面板 Canvas
    │
    └── 所有 Phase 共享
        ├── CHANGELOG.md          ← 开发日志（每次改动即时记录）
        └── git commit chain      ← 每步前后 commit checkpoint
```

**依赖链**：Phase 1 → Phase 2 → Phase 3 → Phase 4，不可跳跃。

**运行时演进**：Phase 1-3 用独立浏览器 → Phase 4 用 Obsidian Custom Frames 内嵌替代。

## 各 Phase 概要

| Phase | 文件 | 目标 | 步骤数 | 新增 MCP 工具 |
|-------|------|------|--------|-------------|
| 1 | [phase-01-connectivity.md](phase-01-connectivity.md) | 合并双进程，验证 CRUD | 5 | 0（重构） |
| 2 | [phase-02-structured-selection.md](phase-02-structured-selection.md) | 点击元素 → 结构化数据回传 | 7 | `get_selection`, `get_element_context` |
| 3 | [phase-03-closed-loop-editing.md](phase-03-closed-loop-editing.md) | 修改 → 质检 → 修复闭环 | 6 | 0（质检逻辑在 SKILL.md 中，v1.5 可能抽成 `check_quality` 工具） |
| 4 | [phase-04-obsidian-integration.md](phase-04-obsidian-integration.md) | .excalidraw ←→ .excalidraw.md | 6 | `export_to_obsidian`, `import_from_obsidian` |

## 研究文档参照

每个 Phase 文件引用这些研究文档（相对路径 `../`）：

| 文档 | 关键词 |
|------|--------|
| [01-survey-github-projects.md](../notes/excalidraw-ai-plan/01-survey-github-projects.md) | axton / agent-canvas / mcp_excalidraw 对比 |
| [02-mcp-architecture-design.md](../notes/excalidraw-ai-plan/02-mcp-architecture-design.md) | mcp_excalidraw 架构、简化方案、结构化选中 |
| [03-inspiration-comparison.md](../notes/excalidraw-ai-plan/03-inspiration-comparison.md) | yu-ai-code-mother LangGraph 工作流、美团 NoCode 模型分层 |
| [04-visual-edit-products.md](../notes/excalidraw-ai-plan/04-visual-edit-products.md) | Gemini Canvas / Figma AI / next-ai-draw-io / Claude Artifacts |
| [05-oss-projects-overview.md](../notes/excalidraw-ai-plan/05-oss-projects-overview.md) | 四个开源项目架构概览、Phase 路线 |
| [06-source-code-patterns.md](../notes/excalidraw-ai-plan/06-source-code-patterns.md) | 11 个源码级可复用设计模式 |

## 开源代码本地路径

| 仓库 | 本地路径 |
|------|---------|
| mcp_excalidraw | `E:\Learn_zone\Code_zone\learn_git\vendors\mcp_excalidraw\` |
| next-ai-draw-io | `E:\Learn_zone\Code_zone\learn_git\vendors\next-ai-draw-io\next-ai-draw-io-main\` |
| tldraw | `E:\Learn_zone\Code_zone\learn_git\vendors\tldraw\tldraw-main\` |

## 开发规范

- **每次改动前后**：`git add -A && git commit -m "checkpoint: Phase N 步骤 N.4.X 开始前/完成"`
- **每次改动后**：立即更新 [CHANGELOG.md](CHANGELOG.md)，包含回退命令
- **备选方案**：[alternatives.md](alternatives.md) 记录每个步骤的备选思路、选择原因、切换条件
- **验证失败**：先 `git stash`，分析日志，决定修复还是回退
- **回退体系**：L1 单文件恢复 → L2 阶段回退 → L3 完全重置（详见各 Phase 文件 §N.5）

## 总工作量评估

| Phase | 步骤 | 复杂度 | 预计改动文件 |
|-------|------|--------|------------|
| 1 | 5 | ⭐⭐ 中等 | `arrow-utils.ts`（新）, `index.ts`, `server.ts` |
| 2 | 7 | ⭐⭐⭐ 较高 | 前端 `App.tsx` + `index.ts` + 类型文件 |
| 3 | 6 | ⭐⭐⭐ 较高 | `index.ts` + Skill 文件 + 质检逻辑 |
| 4 | 6 | ⭐⭐ 中等 | 格式转换脚本 + EA 脚本 + MCP 工具 |

**预计总文件改动**：约 10-12 个文件，新增约 500-800 行代码（含 JS/TS）。
