# 交接归档：excalidraw-mcp-obsidian / learn_git

> 原桌面文件 `交接-excalidraw-mcp-obsidian.md` 于 2026-08-14 归档入本目录。  
> **现役待办以根目录 [`DOCS_ISSUES.md`](../DOCS_ISSUES.md) 为准**；本文仅作会话快照，勿当 TODO 源。

---

## 仓库定位（仍有效）

- 主仓：`E:\Learn_zone\Code_zone\learn_git`（本地提交）
- 子模块：`vendors/mcp_excalidraw` → https://github.com/zzmkxd/excalidraw-mcp-obsidian
- 出图：MCP-only → `.excalidraw.md` → Obsidian 目视；禁止 scripts 代画业务图

## 本会话已落地（相对原稿「下一刀 P8」）

| 项 | 状态 |
|----|------|
| P8 工作流图 MCP 出图 | ✅ 已导出 `mcp-workflow-guide.excalidraw.md`（flowchart 扁长菱形） |
| 时序 / 架构真图 | ✅ `mcp-sequence-bridge` / `mcp-architecture`（架构已中文+同列重导） |
| flowchart 独立预设 | ✅ 与 clean-tech / sequence 分离 |
| 跨层交叉 checklist | ✅ `arrows_cross_layer` |
| 图内中文规则 + 出图走 subagent | ✅ `.cursor/rules/diagram-language-zh.mdc` / `excalidraw-mcp-subagent.mdc` |
| P8 人目视勾选 | ⏳ 领导 Obsidian 验收中 |
| Q 脚本债 | 下一刀 → 见根目录 `goal.md` |

## MCP 注意

改 `dist/` 后须新开 Agent 会话加载进程。排障见 `DOCS_BUILD_RUN.md`。禁止脚本凑合出图。
