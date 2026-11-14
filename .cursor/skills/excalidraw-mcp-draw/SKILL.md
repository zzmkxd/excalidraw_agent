---
name: excalidraw-mcp-draw
description: >-
  Draws and edits Excalidraw diagrams via MCP server excalidraw-ai only
  (guide → preset/tokens → batch_create → bind_arrows → export_to_obsidian).
  Use when the user asks to draw/redraw/edit a diagram, flowchart, architecture,
  sequence, mind-map, ER/DFD, or export to Obsidian. Never use scripts/export-*
  for product diagrams.
---

# Excalidraw MCP 出图

本仓库产品出图路径。权威细则见根目录 `CLAUDE.md`、`.cursor/rules/excalidraw-mcp.mdc`。  
视觉真源：`style-lock-html/v2/diagrams/*.html`（Quiet Spec · Hybrid Light；自检 `v2/DIAGRAM-RULES.md`；Gate `v2/gate.ps1`）。  
回流固化：`vendors/mcp_excalidraw/src/templates/`（MD 配方）+ `presets/` + `fixtures/`（样图元素 JSON）。改视觉先 HTML，再回流 MCP。  
MCP 选型/剧本：`read_diagram_guide(template="template-catalog")` · `draw-playbook`。

## 禁止

- `vendors/mcp_excalidraw/scripts/` 下 `export-*` / `smoke-*` / `soak-*` 代画业务图
- MCP 不可用时改用脚本凑合（应排障或请用户重启 `excalidraw-ai`）
- 随机 hex；形状文字拆成独立三阶段；照抄上游 canvas / REST / WS / Mermaid DOM

## 预设（勿混用）

| 图类型 | guide template | preset |
|--------|----------------|--------|
| 流程图 | `flowchart` | `flowchart` |
| 架构 / ER / DFD | 对应模板 | `clean-tech` |
| 时序 | `sequence-diagram` | `sequence-diagram` |
| 思维导图 | `mind-map` | `mind-map` |

流程图角色：`start` / `process` / `decision` / `end` / `error` / `note`。判定菱形用 `layout.diamondW`×`layout.diamondH`（扁长，宽>高）。成功结束用 `node:end`。

架构垂直分层：跨层箭头**同列**连接，禁止左右交叉弦。图内文案简体中文（`.cursor/rules/diagram-language-zh.mdc`）。


## 出图步骤

1. 确认 MCP `excalidraw-ai` 可用；否则停并指向 `DOCS_BUILD_RUN.md`「MCP 排障」
2. `read_diagram_guide(template=…)`
3. `apply_style_preset` → `lookup_style_tokens`（含需要的 `layout.*`）
4. 重画时先 `clear_canvas`
5. `batch_create_elements`：形状直接带 `text`，色用查表 hex
6. `bind_arrows`
7. `export_to_obsidian` → 告诉用户路径，请在 Obsidian 目视

导出调试目录：

`Ob_Responsity/Coding_Responsity/暂存/插件开发测试/<name>.excalidraw.md`

（相对 `EXCALIDRAW_EXPORT_DIR=E:/Learn_zone/Mark_down`）

## 改图

- 全图：`describe_scene` → `update_element` → 必要时再 export
- 局部：Obsidian「AI Edit Selected」→ `get_selection` →（有 filePath）`import_from_obsidian` → 改 → export
- 选中超过 30 分钟标 STALE

## 改 MCP 源码后

`cd vendors/mcp_excalidraw && npm test && npm run build`，再请用户重启 MCP / 新会话加载 `dist/`。

## 对用户

- 对用户说明与**图内文案**均用简体中文（专有名词可保留并配中文主标签）；委派出图时写明「图内文案简体中文」
- **出图优先委派** `.cursor/agents/excalidraw-mcp-drawer`（见 `.cursor/rules/excalidraw-mcp-subagent.mdc`）

更多路径与排障见 [reference.md](reference.md)。
