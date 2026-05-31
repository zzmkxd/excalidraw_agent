
## 十、开源社区可复用的代码与思路

### 10.1 next-ai-draw-io — `edit_diagram` 工具源码

**仓库**：[DayuanJiang/next-ai-draw-io](https://github.com/DayuanJiang/next-ai-draw-io) · ⭐28,000+ · MIT

**核心文件**：
- `app/api/chat/route.ts` — 4 个 AI Tool 定义（display_diagram / edit_diagram / append_diagram / get_shape_library）
- `hooks/use-diagram-tool-handlers.ts` — 前端处理 AI 返回的 tool call，解析操作并应用到 draw.io
- `lib/utils.ts`（1742行）— XML 处理：isMxCellXmlComplete (L66)、validateAndFixXml (L1639)、extractDiagramXML (L1676)、applyDiagramOperations (L498)
- `contexts/diagram-context.tsx` — 状态管理 + 版本历史（每次编辑存完整 XML 快照）
- `lib/ai-providers.ts` — 14+ LLM Provider 统一抽象工厂

**可复用代码**：
- `edit_diagram` 的三操作模型（update / add / delete + cell_id + new_xml）
- 版本快照设计：每次编辑自动存档，支持 rollback(version)
- 错误恢复流：cell_id 不存在 → 返回错误 → LLM 重查 XML → 重新操作

**关键设计决策**：
- edit 走的是**结构化 ID 定位**（不是自然语言 search/replace），避免了模糊匹配的问题
- 中间层解析 XML 为 DOM，做级联删除（子节点、关联边自动清理）

### 10.2 tldraw Agent Starter Kit — Canvas 感知 + 动作执行

**仓库**：[tldraw/tldraw](https://github.com/tldraw/tldraw) 下的 `templates/agent/` · MIT

**核心文件**：
- `templates/agent/client/agent/TldrawAgent.ts` — 总编排器，组装 Prompt → 发送 → 解析 SSE → 分发 Action
- `templates/agent/client/parts/PromptPartUtil.ts` + `templates/agent/client/actions/AgentActionUtil.ts` — PromptPartUtil + AgentActionUtil
- `templates/agent/client/tools/TargetShapeTool.tsx` — 用户点击画布上某个 shape 作为上下文（快捷键 `s`）
- `templates/agent/client/actions/` — CreateActionUtil / UpdateActionUtil / DeleteActionUtil / AlignActionUtil 等

**可复用代码**：
- **TargetShapeTool** — 这是最直接的"用户点击 → 选中元素 → 发送结构化上下文"的开源实现。本质是一个 tldraw StateNode，监听 click → 检查哪个 shape 被点中 → 获取 shape 数据 → 加入上下文数组
- **PromptPartUtil 抽象** — Agent 看到的上下文由多个 Part 组合：ScreenshotPart（视觉） + ShapeDataPart（结构化） + 历史聊天 Part。每个 Part 是独立的工具类，各自负责生成一段上下文文本
- **AgentActionUtil 的 sanitize + apply 模式** — AI 返回的 action 先 sanitize（修复无效 ID、补全默认值），再 apply 到画布。这解决了"AI 生成的指令不一定合法"的问题
- **convertTldrawShapeToFocusedShape()** — shape 对象的精简序列化：去掉了所有内部字段，只保留 id/type/position/size/style/text，类似于我们需要的"选中元素结构化数据"

**tldraw Agent 画 shape 给 LLM 的上下文格式**（参考其实现逻辑）：
```
Current canvas state:
- Shape id=shape_abc (rectangle): x=100, y=200, w=300, h=80, text="Load Balancer", fillColor="#a5d8ff"
- Shape id=shape_def (rectangle): x=100, y=360, w=160, h=60, text="Web Server 1", fillColor="#e9ecef"
- Arrow id=arrow_001: from shape_abc → shape_def, strokeColor="#1e1e1e", endArrowhead="arrow"
User selected: shape_abc
User request: Make this shape larger and change its color to red
```

### 10.3 Open Canvas — Highlight → Update 局部编辑

**仓库**：[langchain-ai/open-canvas](https://github.com/langchain-ai/open-canvas) · ⭐4,400+ · MIT

**核心文件**：
- `apps/agents/src/open-canvas/` — LangGraph Agent 图：generateArtifact / updateArtifact / rewriteArtifact 等 7 个专门节点
- `apps/agents/src/open-canvas/state.ts` — 状态定义，含 `highlightedCode` / `highlightedText` 字段
- `apps/web/src/hooks/` — 前端 hooks，管理高亮选中与流式更新

**可复用思路**：
- **高亮 = 隐式定位**：用户在 UI 中高亮一段代码/文本 → `highlightedCode` 被写入 Agent 状态 → Agent 路由到 `updateArtifact` 节点 → 仅修改选中部分
- **路由决策表**：根据状态中的不同标志位（有没有高亮？是不是主题修改？有没有自定义快捷操作？）路由到 7 个不同的修改节点。这种"状态驱动的编辑策略路由"可以直接映射到我们 Excalidraw 场景——是选中后局部修改、全局对齐、还是修复某个质检问题，路由到不同的处理策略

### 10.4 ExcalidrawAutomate（Obsidian 插件内置）— copy → modify → commit

**来源**：[zsviczian/obsidian-excalidraw-plugin](https://github.com/zsviczian/obsidian-excalidraw-plugin) 内置的 `ea` API

**核心 API**：

```js
// 拿到当前选中的元素（不可变）
const elements = ea.getViewSelectedElements();

// 复制到 EA 的 mutable workbench
ea.copyViewElementsToEAforEditing(elements);

// 在 workbench 上修改任意属性
ea.getElements().forEach(el => {
  el.strokeColor = "blue";
  el.width = 500;
  el.text = "Updated";
});

// 提交回视图（因为是更新同 ID，不会重复创建）
await ea.addElementsToView(false, false);
```

**可复用代码**：
- `getViewSelectedElements()` — 这是我们"点击选中 → 结构化回传"的上游：用户在 Obsidian Excalidraw 里选中元素后，脚本就能拿到元素数据
- `copyViewElementsToEAforEditing()` + `addElementsToView()` — 这是"Claude 返回修改指令 → 实际应用到画布"的下游执行路径
- EA 脚本可以通过 Obsidian 的 Command Palette 或快捷键触发，可以作为我们 "Claude 返回修改 → 自动执行" 的载体

### 10.5 可复用开源的汇总矩阵

| 来源 | 许可 | 可复用项 | 应用在我们项目的哪一层 |
|------|------|---------|---------------------|
| **next-ai-draw-io** | MIT | ID-based edit 三操作模型、版本快照、级联删除 | MCP 工具设计 + 状态管理 |
| **next-ai-draw-io** | MIT | AI Provider 统一抽象工厂 | 多模型支持 |
| **tldraw Agent Kit** | MIT | TargetShapeTool（点击选中 shape 作为上下文） | 浏览器前端：点击 Excalidraw 元素 → 获取数据 → 发送 |
| **tldraw Agent Kit** | MIT | PromptPartUtil 抽象（截图 + 结构化数据 + 聊天历史组合） | MCP Server：describe_scene 的增强版 |
| **tldraw Agent Kit** | MIT | AgentActionUtil 的 sanitize + apply 模式 | MCP 工具返回 → 浏览器执行前的校验层 |
| **tldraw Agent Kit** | MIT | convertTldrawShapeToSimpleShape（shape 精简序列化） | get_selection 返回的数据格式设计 |
| **Open Canvas** | MIT | 高亮 → 修改的 7 节点路由决策表 | 编辑策略路由（局部修改 / 全局对齐 / 质检修复） |
| **Open Canvas** | MIT | 状态驱动的 Artifact 操作 | WorkflowContext 的设计参考 |
| **ExcalidrawAutomate** | 插件内置 | getViewSelectedElements / copy → modify → commit | Obsidian 侧的选中获取 + 修改提交 |
| **mcp_excalidraw** | MIT | 26 个 MCP 工具 + resolveArrowBindings | 核心底座，直接复用 |

### 10.6 下一步开发规划

基于以上所有调研，开发路径如下：

```
Phase 1: 连通验证（基于 mcp_excalidraw 改造）
  ├── 合并 MCP Server + Canvas Server 为单一进程
  ├── WebSocket 降级为按需（截图/导出时）
  ├── 新增 MCP 工具: get_selection（从浏览器获取选中元素结构化数据）
  ├── 新增 MCP 工具: get_element_context(id)（元素周围上下文）
  └── 验证: Claude 能"看到"你点击的元素

Phase 2: 闭环编辑
  ├── 浏览器端: 点击 Excalidraw 元素 → WS 上报选中数据
  ├── 借鉴 tldraw 的 TargetShapeTool 模式
  ├── Claude: get_selection → update_element(id, ...) → 验证
  └── 借鉴 next-ai-draw-io 的 edit_diagram 三操作模型

Phase 3: 智能增强
  ├── 结构化反馈替代截图: textOverflow / overlaps / nearbyElements
  ├── 借鉴 tldraw 的 convertShapeToSimpleShape 做精简序列化
  ├── Quality Checklist 自动排查节点（借鉴 LangGraph 工作流）
  └── 借鉴 Open Canvas 的 7 节点路由决策

Phase 4: Obsidian 原生集成
  ├── 格式转换桥: .excalidraw ← LZString → .excalidraw.md
  ├── 借鉴 ExcalidrawAutomate 的 copy → modify → commit
  ├── Obsidian 插件内一键触发 AI 编辑
  └── 版本快照（借鉴 next-ai-draw-io）
```

---
