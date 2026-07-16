# learn_git / mcp_excalidraw

MCP-only Excalidraw 出图工作区：子模块出图 → `export_to_obsidian` → Obsidian 暂存目视。

## 命令速查

```bash
cd vendors/mcp_excalidraw
npm ci && npm run build
npm run smoke:all          # 简化结构 QA（≠模板忠实）
npm run soak:faithful      # 模板忠实压测（surface / 生命线 / 激活条）
npm run soak:vault         # 仓库语义压测（真实组件名 + seq preset）
npm test
```

MCP 配置：Cursor 用 `.cursor/mcp.json`，Claude Code 用根目录 `.mcp.json`（服务名 `excalidraw-ai`）。改源码后须 `npm run build`，再重启客户端才加载新 `dist/`。

## 红线

- **不做**：恢复 browser canvas / REST / WebSocket / Mermaid DOM / 截图 E2E / Obsidian 内嵌 Claude（P6）
- **导出**：路径必须在 `EXCALIDRAW_EXPORT_DIR`（`E:/Learn_zone/Mark_down`）下；调试写到 `Ob_Responsity/Coding_Responsity/暂存/插件开发测试/`
- **形状文字**：形状直接带 `text`；由 `createLabelBoundElements` 生成 bound text，勿再拆三阶段 workaround
- **配色**：API 要 hex；`lookup_style_tokens` / `apply_style_preset` 查表后再 `batch_create`；勿随机 hex
- **平行箭头**：同节点对自动 `gap`（STAGGER=10）；显式 `gap`/`snap` 不被覆盖
- **验收**：最终观感以 Obsidian 打开导出文件为准；`describe_scene` 只做改图定位
- **权威文档**：人类与跨会话以根目录 `DOCS_*.md` / `CLAUDE.md` 为准；子模块上游 `README.md` 叙事过时，勿照抄
- **归档**：`archive/` 为历史调研与 Phase 1–4 笔记，**不是待办源**

## 深入文档

| 文档 | 用途 |
|------|------|
| [DOCS_BUILD_RUN.md](DOCS_BUILD_RUN.md) | 安装构建、暂存调试约定、环境变量 |
| [DOCS_ISSUES.md](DOCS_ISSUES.md) | Bug / 待办 / Phase 完成表 / 下一优先 |
| [README.md](README.md) | 仓库入口 |
| [archive/README.md](archive/README.md) | 历史笔记索引（非现役） |
