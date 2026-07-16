# mcp_excalidraw — 开发问题与规划

> 最后更新：2026-07-16

---

## 一、已知 Bug

### BUG-1：形状内文字导出后消失（核心问题）

**现象**：`batch_create_elements` 创建带 `text` 属性的矩形 / 菱形 / 椭圆时，文字在画布上可见，但 `export_to_obsidian` 导出为 `.excalidraw.md` 后文字消失。

**根因链路**：
1. `buildServerElement()` → `convertTextToLabel()` 将 `text: "..."` 转为 `label: { text: "..." }`（内部格式）
2. `createLabelBoundElements()` 只为 `arrow` / `line` 类型创建绑定文字元素，跳过了 `rectangle` / `diamond` / `ellipse`
3. 形状的 `label` 格式在标准 Excalidraw 序列化时不产生可见文字

**涉及文件**：
- `src/utils/element-conversion.ts:39-53` — `convertTextToLabel()`
- `src/utils/element-conversion.ts:138-234` — `createLabelBoundElements()`（仅处理 arrow/line）
- `src/utils/element-conversion.ts:293-313` — `buildServerElement()`

**当前对策**（Workaround）：分三阶段创建图表：
1. `batch_create_elements` — 形状不加 `text` 属性
2. `batch_create_elements` — 独立的 `type: "text"` 元素，放在各形状中心
3. `bind_arrows` — 连接线 + 标签

**修复方向**：在 `createLabelBoundElements()` 中增加对 shape（rectangle / diamond / ellipse）的处理，类似箭头标签的 bound text 创建逻辑；或修改 `convertTextToLabel()` 在导出时反向转换。

---

### BUG-2：create_from_mermaid 不可用

**现象**：`create_from_mermaid` 返回错误 "requires a browser frontend canvas with DOM access"。

**原因**：Phase 3-4 精简后移除了 browser frontend，`@excalidraw/mermaid-to-excalidraw` 依赖 DOM API。

**当前对策**：手动解析 Mermaid 定义，用 `batch_create_elements` + `bind_arrows` 重建。

**涉及文件**：`src/tools/handlers/create-from-mermaid.ts`

---

### BUG-3：get_canvas_screenshot 不可用

**现象**：无法截图。

**原因**：同 BUG-2，依赖浏览器 DOM 渲染。

**当前对策**：使用 `describe_scene` 获取文字描述替代视觉验证。

---

## 二、待办（按优先级）

### P1 — 形状文字绑定修复

为 `createLabelBoundElements()` 添加 shape 文字处理，使形状内文字导出后正常显示。消除三阶段 workaround。

**预估**：改动 `element-conversion.ts` 约 40-60 行。

---

### P2 — 全局字体切换验证（#99）

- 验证 `set_canvas_font` 覆盖所有元素类型（rectangle / ellipse / diamond / arrow / text / freedraw / line / image）
- 确认导出 Obsidian 后字体保留

---

### P3 — 模板 checklist 程序化校验（#106）

- 将 7 种图类型的模板 checklist 规则提取为结构化校验
- `batch_create_elements` / `bind_arrows` 执行后自动运行，输出告警
- 校验项示例：节点数、箭头方向合理性、颜色令牌使用、防重叠布局规则

---

### P4 — labelOffset 智能建议（#107）

- AI 生成图表时检测潜在标签重叠
- 返回建议的 `labelOffset` 值供 AI 自动调整，替代当前经验偏移

---

### P5 — 模板端到端验证

| 图类型 | flowchart | architecture | ER | data-flow | sequence | mind-map | org-chart |
|--------|-----------|-------------|-----|-----------|----------|----------|-----------|
| 状态 | 已验证 | 待验证 | 待验证 | 待验证 | 已验证 | 待验证 | 待验证 |

全链路：`read_diagram_guide` → `batch_create_elements` → `bind_arrows` → `export_to_obsidian` → Obsidian 打开验证

---

### P6 — Obsidian 界面集成（#95，远期）

将 Claude Code / MCP 对话嵌入 Obsidian 面板，实现完全单窗口工作流。待技术方案调研。

---

## 三、不做

- REST API 长期维护
- WebSocket 前端开发
- 完整 CI/CD 流水线
- E2E 截图对比测试（截图能力已移除）

---

## 四、已完成（记录）

| Phase | 内容 |
|-------|------|
| 1-2 | MCP + Canvas 合并单进程，结构化选中反馈，闭环编辑 + 质检 |
| 3-4 | 项目精简：降级 REST/WS 层，删除 server/frontend/Docker/vite 等 19 文件 |
| 5 | 箭头标签防重叠：gap / labelOffset / 自动分布三层方案 |
| 6 | 中文本地化 + 字体 5 级体系 |
| 7 | 架构图模板通用化：N 层 + 多方向 + 抽象角色推断 |
| 8 | 7 种图模板全泛化，preset 令牌统一 |
| 9 | Snap 吸附 + startBinding/endBinding 真实 Excalidraw 绑定 |
