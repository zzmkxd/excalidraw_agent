# Excalidraw MCP — 参考

## 权威文档

| 路径 | 用途 |
|------|------|
| `CLAUDE.md` | Agent 红线 |
| `.cursor/rules/excalidraw-mcp.mdc` | 出图硬约束 |
| `DOCS_BUILD_RUN.md` | 构建、暂存、MCP 排障 |
| `DOCS_ISSUES.md` | 唯一待办源 |
| `.cursor/mcp.json` | Cursor MCP 配置（服务名 `excalidraw-ai`） |
| `vendors/mcp_excalidraw/src/templates/` | MCP guide MD（catalog / playbook / 各图类配方） |
| `style-lock-html/` | HTML+SVG 视觉定式 |

## 路径速查

| 视角 | 路径 |
|------|------|
| 仓库根 | `E:\Code_zone\excalidraw_ai` |
| MCP dist 入口 | `vendors/mcp_excalidraw/dist/index.js` |
| MCP 导出沙箱 | `E:/Learn_zone/Mark_down` |
| Obsidian vault 根 | `.../Mark_down/Ob_Responsity/Coding_Responsity` |
| Quiet Spec 验证集 | `Ob_Responsity/Coding_Responsity/Excalidraw/v2/` |
| 调试导出 | `Ob_Responsity/Coding_Responsity/暂存/插件开发测试/` |
| 选中 payload（MCP 相对） | `Ob_Responsity/Coding_Responsity/暂存/插件开发测试/.ai-selection.json` |

## MCP 排障（摘要）

1. 确认 `.cursor/mcp.json` / `~/.cursor/mcp.json` 中 `excalidraw-ai` 的 `args` 指向 `E:\Code_zone\excalidraw_ai\vendors\mcp_excalidraw\dist\index.js`（勿再用已废弃的 `learn_git` 路径），且已 `npm run build`、`EXCALIDRAW_EXPORT_DIR` 正确
2. CLI：`agent mcp enable excalidraw-ai`，再 `agent mcp list`
3. `--resume` / `--continue` 会话若 MCP 目录为空：开新会话，勿用脚本凑合

## 预设差异（对齐后）

- **flowchart**：起止/处理/**扁长菱形**判定；`diamondW`×`diamondH`（宽>高）；令牌 `start|process|decision|end|error|note`；配色同族 clean-tech hex
- **clean-tech**：架构分区 `surfaces` + `primary|accent|muted|…`
- **sequence-diagram**：参与者 `client|gateway|service|infra`；箭头 `sync|return|async`

## 与 Skill / Subagent

| 机制 | 位置 | 何时用 |
|------|------|--------|
| Skill | `.cursor/skills/excalidraw-mcp-draw/` | 主会话出图时自动/显式加载步骤 |
| Subagent | `.cursor/agents/excalidraw-mcp-drawer.md` | 委派整段 MCP 出图，隔离工具噪声 |
