# learn_git / mcp_excalidraw

MCP-only Excalidraw 工作区：出图必须走 MCP tools → `export_to_obsidian` → Obsidian 目视。

## 唯一合法出图路径（产品）

```
read_diagram_guide(template=…)
  → apply_style_preset / lookup_style_tokens
  → batch_create_elements（形状带 text；颜色用查表 hex）
  → bind_arrows
  → export_to_obsidian
  → 在 Obsidian 打开导出文件验收
```

改图：`describe_scene` + `update_element`；局部可用 Obsidian「AI Edit Selected」→ `get_selection` →（有 filePath）`import_from_obsidian` → 再改 → 再 export。

**禁止**用 `vendors/mcp_excalidraw/scripts/` 下的 `export-*` / `smoke-*` / `soak-*` 代替上述 MCP 链路给用户出图。那些脚本是早期回归/压测，**不是**模板忠实的产品路径；观感差、与 guide 不对齐时不要「先脚本凑合」。

MCP 连不上时：先排查客户端（见 `DOCS_BUILD_RUN.md`「MCP 排障」），**不要**改用脚本出图。

## 开发命令（构建 / 回归，≠ 出图）

```bash
cd vendors/mcp_excalidraw
npm ci && npm run build   # 改源码后必做；再重启 MCP / 新开会话加载 dist/
npm test                  # 单元测试
# 以下仅 CI / 结构压测，禁止当「画一张业务图」的手段：
# npm run smoke:all | soak:faithful | soak:vault
```

MCP 配置：Cursor 用 `.cursor/mcp.json`，Claude Code 用根目录 `.mcp.json`（服务名 `excalidraw-ai`）。initialize 的 `capabilities.tools` 保持 `{}`，完整 schema 走 `tools/list`。

## 红线

- **不做**：恢复 browser canvas / REST / WebSocket / Mermaid DOM / 截图 E2E / Obsidian 内嵌 Claude（P6）
- **导出**：路径必须在 `EXCALIDRAW_EXPORT_DIR`（`E:/Learn_zone/Mark_down`）下；调试写到 `Ob_Responsity/Coding_Responsity/暂存/插件开发测试/`
- **选中改图**：文件桥，非 REST；勿照抄 `excalidraw-edit-skill` 的 browser/截图路径；选中超过 30 分钟标 STALE
- **形状文字**：形状直接带 `text`；勿再拆三阶段 workaround
- **配色**：API 要 hex；先 `lookup_style_tokens` / `apply_style_preset`，勿随机 hex
- **平行箭头**：同节点对自动 `gap`（STAGGER=10）；显式 `gap`/`snap` 不被覆盖；跨层不同端点对交叉靠布局同列 + checklist `arrows_cross_layer` 警告（不自动改线）
- **图内文案**：中文用户默认简体中文主标签（`.cursor/rules/diagram-language-zh.mdc`）
- **出图委派**：优先 `.cursor/agents/excalidraw-mcp-drawer`（`.cursor/rules/excalidraw-mcp-subagent.mdc`）
- **验收**：最终观感以 Obsidian 打开导出文件为准；`describe_scene` 只做改图定位
- **权威文档**：人类与跨会话以根目录 `DOCS_*.md` / `CLAUDE.md` / `.cursor/rules` 为准；子模块上游 README、skills 含过时 canvas 叙事，勿照抄
- **归档**：`archive/` 为历史调研，**不是待办源**；动脚本前先归档再改质量（见 `DOCS_ISSUES` / 根 `goal.md`）

## 深入文档

| 文档 | 用途 |
|------|------|
| [DOCS_BUILD_RUN.md](DOCS_BUILD_RUN.md) | 安装构建、暂存约定、环境变量、MCP 排障 |
| [DOCS_ISSUES.md](DOCS_ISSUES.md) | Bug / 待办 / Phase（唯一待办源） |
| [README.md](README.md) | 仓库入口 |
| [archive/README.md](archive/README.md) | 历史笔记索引（非现役） |
