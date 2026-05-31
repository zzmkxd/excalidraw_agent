# Excalidraw AI 工具架构规划

> 2026-05-27 ~ 2026-05-30 讨论记录，后续继续迭代
>
> 目标：让 Claude 具备直接编辑 `.excalidraw.md` 文件的能力，实现"选中元素 → 自然语言描述 → AI 精准修改"的智能画图工作流。

---

## 文档索引

| 序号 | 文件 | 内容 | 行数 |
|------|------|------|------|
| 01 | [01-survey-github-projects.md](01-survey-github-projects.md) | 背景、三个 GitHub 项目深度对比（axton / agent-canvas / mcp_excalidraw）、融合构想 | ~230 |
| 02 | [02-mcp-architecture-design.md](02-mcp-architecture-design.md) | mcp_excalidraw 架构剖析、简化方案、结构化选中反馈设计、工作流目标、待讨论清单 | ~126 |
| 03 | [03-inspiration-comparison.md](03-inspiration-comparison.md) | 灵感来源对比：yu-ai-code-mother（Spring Boot + LangGraph4j）vs 美团 NoCode（K8S + LongCat MoE），共性分析及 10 项可迁移设计 | ~170 |
| 04 | [04-visual-edit-products.md](04-visual-edit-products.md) | "选中元素 → AI 精准编辑"模式的竞品调研：Gemini Canvas / Figma AI / next-ai-draw-io / Claude Artifacts，行业三原则 | ~179 |
| 05 | [05-oss-projects-overview.md](05-oss-projects-overview.md) | 开源社区可复用项目的架构概览（next-ai-draw-io / tldraw Agent Kit / Open Canvas / ExcalidrawAutomate），可复用汇总矩阵 | ~138 |
| 06 | [06-source-code-patterns.md](06-source-code-patterns.md) | 源码级 11 个可复用设计模式逐项分析 | ~308 |

### 分阶段实现

| 序号 | 文件 | 内容 | 行数 |
|------|------|------|------|
| — | [../../implementation/README.md](implementation/README.md) | 实现总览：4 Phase 依赖关系图 + 工作量评估 + 开发规范 | ~80 |
| P1 | [../../implementation/phase-01-connectivity.md](implementation/phase-01-connectivity.md) | 合并双进程、去掉 HTTP 中间层、WS 降级 | ~230 |
| P2 | [../../implementation/phase-02-structured-selection.md](implementation/phase-02-structured-selection.md) | 点击→结构化数据回传、get_selection/get_element_context MCP 工具 | ~250 |
| P3 | [../../implementation/phase-03-closed-loop-editing.md](implementation/phase-03-closed-loop-editing.md) | 闭环修改+质检+快照安全网+三重试恢复 | ~240 |
| P4 | [../../implementation/phase-04-obsidian-integration.md](implementation/phase-04-obsidian-integration.md) | .excalidraw↔.excalidraw.md 转换桥+Obsidian EA 脚本 | ~250 |
| — | [../../implementation/CHANGELOG.md](implementation/CHANGELOG.md) | 开发日志（每次改动即时记录，含回退命令） | — |

---

## 关键结论速览

**选定技术底座**：[mcp_excalidraw](https://github.com/yctimlin/mcp_excalidraw)（MIT，26 个 MCP 工具，截图+结构化双重反馈闭环）

**核心创新**：用结构化选中数据（含浏览器渲染信息：textOverflow / overlaps / renderedBounds）替代纯截图作为 Claude 获取画布信息的主通道。

**行业参照**：
- Gemini Canvas "Select and Ask" — 点击元素 + 自然语言 = 精确编辑指令
- next-ai-draw-io `edit_diagram` — ID-based 三操作模型（update / add / delete）
- tldraw Agent Kit `TargetShapeTool` — 点击 shape → FocusedShape 序列化 → 添加上下文
- Figma AI — 修改预览 + 用户确认后才写入

**可复用开源（MIT）**：
- 本地路径 `E:\Learn_zone\Code_zone\learn_git\vendors\next-ai-draw-io\next-ai-draw-io-main\`
- 本地路径 `E:\Learn_zone\Code_zone\learn_git\vendors\tldraw\tldraw-main\`（agent 模板在 `templates/agent/`）
- 本地路径 `E:\Learn_zone\Code_zone\learn_git\vendors\mcp_excalidraw\`

**开发路线**：Phase 1（连通验证）→ Phase 2（闭环编辑）→ Phase 3（智能增强）→ Phase 4（Obsidian 原生集成）
