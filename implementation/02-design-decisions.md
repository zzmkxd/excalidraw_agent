# 设计决策记录

> 来源：`alternatives.md` + `phase-03-skill-design.md` + `project-knowledge.md`
> 每个决策记录选择、原因、备选方案。

---

## Phase 1 — 进程合并

### P1-A: 进程合并方式

**选择**：`index.ts` import `app` from `server.ts`，共享内存 Map。

**原因**：消除 HTTP 中间层延迟。Express 路由继承无需重建。`server.ts` 用 `process.argv[1]` 守卫防止 import 时自动启动。

**备选**：在 index.ts 中重建 Express 实例 → 代码量大，与 server.ts 的 30+ 端点重复。

### P1-B: 箭头工具抽取

**选择**：抽取到独立文件 `arrow-utils.ts`。

**原因**：避免 index.ts ↔ server.ts 循环依赖。菱形/椭圆/矩形边缘的几何计算是纯函数，天然独立。

### P1-C: HTTP 端点保留策略

**选择**：全部 REST 端点保留。

**原因**：helper 脚本兼容（skills/scripts/*.cjs），单进程内 HTTP 自调用开销可忽略。5 个纯数据操作（CRUD + describe_scene）改为直接 Map 操作；浏览器依赖操作（screenshot、mermaid、viewport）保留 HTTP 自调用。

### P1-D: npm 镜像

**选择**：npmmirror（阿里云镜像）。

**原因**：GFW 环境下 `npm ci` 部分包超时，`canvas` 包尤其大。

### P1-E: WebSocket 广播策略

**选择**：保留 `broadcast()` 函数不变。

**原因**：合并后 `clients` Set 通常只有 1 个连接（localhost 浏览器），空 Set 遍历零成本。无需引入 zeroMQ 等额外依赖。

---

## Phase 2 — 结构化选中反馈

### P2-A: 选中检测方式

**选择**：`onChange` + `useRef` diff（比较 `selectedElementIds` 排序后的 join 值）。

**原因**：Excalidraw v0.18.0 无 `onSelectionChange` prop，只有 `onChange(elements, appState)`。通过比较前后 `selectedElementIds` 的变化来检测选中切换，避免重复发送。

### P2-B: 渲染信息计算位置

**选择**：`textOverflow` 在浏览器端计算（`canvas.measureText`），`nearbyElements` 两端都可计算，`overlaps` 浏览器端 AABB 更准。

**原因**：只有浏览器有真实渲染上下文。服务端只有坐标和 fontSize，估算的文本宽度不准确。

### P2-C: 数据通道

**选择**：WebSocket `element_selected` 消息。

**原因**：WS 已用于元素同步，低延迟推送，不新增协议。消息体 ~2KB（白名单精简格式）。

**备选**：HTTP POST → 额外请求开销，对选中这种高频操作不友好。

### P2-D: 元素精简格式

**选择**：`SimpleExcalidrawElement`（白名单，保留 ~22/40 字段）。

**原因**：LLM 不需要 `seed`、`versionNonce`、`index`、`frameId` 等内部字段。砍掉后消息体从 ~4KB 降到 ~1KB。需要给 LLM 的字段：id、type、x、y、width、height、text、fontSize、fontFamily、strokeColor、backgroundColor、opacity、roughness、roundness、locked、groupIds、boundElements、containerId、angle。

### P2-E: MCP 工具粒度

**选择**：2 个工具 — `get_selection`（用户当前选中）+ `get_element_context(id, radius?)`（按 ID 查询）。

**原因**：`get_selection` = 用户意图（"我点了这个，帮我看看"），`get_element_context` = Claude 主动探索（"再看看旁边的元素"）。两者使用场景不同，分离更清晰。

---

## Phase 3 — 闭环编辑 + 质检

### P3-A: 质检逻辑位置

**选择**：SKILL.md 文案指导（v1），未来可抽成 `check_quality` MCP 工具（v1.5）。

**原因**：质检规则需要 Claude 的语义判断（"箭头断连"、"颜色不当"），不是纯数值比较。SKILL.md 中的检查清单让 Claude 自主执行，灵活且无需改代码。

### P3-B: 重试机制

**选择**：Skill 级重试（Claude 自主判断），非代码级。

**策略**：
- 第 1 次：精确修复（update_element 只改有问题的属性）
- 第 2 次：扩大范围（连带调整附近元素）
- 第 3 次：重建局部（delete + batch_create）
- 3 次都失败 → restore_snapshot 回退

### P3-C: 快照安全网

**选择**：`snapshot_scene("before-<改什么>")` 命名快照，Claude 自主管理。最多 5 个。

**原因**：修改前自动存档。命名约定让 Claude 知道回退到哪个快照。环形缓冲区防内存膨胀（v1.5）。

---

## Phase 4 — Obsidian 原生集成

### P4-A: 格式转换位置

**选择**：MCP 工具（`export_to_obsidian`、`import_from_obsidian`），非独立脚本。

**原因**：MCP 工具可被 Claude 直接调用，闭环工作流中最自然。独立脚本需要用户手动执行。

### P4-B: 格式兼容

**选择**：LZString 压缩/解压桥接（`lzstring-bridge.ts`），支持 `.excalidraw` ↔ `.excalidraw.md` 双向转换。

**原因**：Obsidian Excalidraw 插件使用 LZString 压缩格式存储。桥接层同时支持压缩和未压缩两种模式（v1.5 双模）。

### P4-C: Obsidian 内嵌画布

**选择**：Custom Frames 插件嵌 `http://127.0.0.1:3000`。

**原因**：Obsidian 无原生 webview 支持。Custom Frames 是社区标配，零开发成本。

**备选**：VS Code 内置 webview → 延后评估。

### P4-D: Obsidian 侧 AI 触发

**选择**：EA 脚本 `AI Edit Selected.md` + `fetch()` 调 MCP Server 的 `POST /api/selection/update`。

**原因**：ExcalidrawAutomate API 的 `getViewSelectedElements()` → 传给 MCP Server → Claude 编辑 → 结果写回。四步流水线：获取 → 复制 → 修改 → 提交。

---

## 全局决策

### 为什么不用 agent-canvas

agent-canvas 需要从头构建 Express + WS + CLI 三层，预估 ~1,500 行新代码。mcp_excalidraw 已有 26 个 MCP 工具的完整体系，改造只需 ~500 行。选中反馈和 Obsidian 集成都是增量添加，而非重写。

### 与原始计划的偏差

| 原始计划 | 实际执行 | 原因 |
|----------|---------|------|
| 独立浏览器 → Obsidian Custom Frames | Phase 4 保留 Custom Frames | VS Code webview 路径延后 |
| `check_quality` 硬编码为 MCP 工具 | 质检逻辑放在 SKILL.md 文案中 | 保持灵活性，避免过早抽象 |
| 环形缓冲区自动快照 | 命名快照 + Claude 手动管理 | 足够覆盖当前场景 |

---

## 质检规则参考

来自 Phase 3 的 SKILL.md 设计稿，四个自动检测规则：

| 规则 | 检测条件 | 修复动作 |
|------|---------|---------|
| **textOverflow** | `renderedWidth > containerWidth` | 轻度(<1.5x): 增加 width；重度(≥1.5x): 增加 width + 减小 fontSize |
| **overlaps** | AABB 碰撞面积 > 0 | minor(≤1000): 可选；moderate(1000-5000): 移动元素；severe(>5000): 重新布局 |
| **spacing** | `nearbyElements[].distance < 40` | 按 direction 偏移坐标补充间距 |
| **readability** | fontSize < 14 或 width < 80 或 height < 40 | update_element 修正到最小值 |

**执行顺序**：overlaps(severe) → textOverflow → spacing → readability

---

## 排错指南

| 症状 | 检查点 |
|------|--------|
| `http://127.0.0.1:3000` 拒绝连接 | `netstat -ano | grep ":3000"` → 无进程则重启 |
| WS 消息不发送 | 检查 `websocketRef.current` 是否为 null |
| `get_selection` 返回空 | `curl /api/selection` → `hasSelection=false` 说明浏览器未发 `element_selected` |
| 编译报错 TS 类型 | `npm run build` 重新编译 |
| EADDRINUSE 端口占用 | `netstat -ano | grep 3000` → `taskkill //F //PID <N>` |
