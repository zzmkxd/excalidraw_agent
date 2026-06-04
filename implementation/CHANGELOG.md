# 开发日志

> 每次代码改动的唯一真相源。按日期降序排列（最新在前）。
>
> **规则**：
> - 每完成一步**立即**记录，不堆积
> - 每个 entry 必须包含**回退命令**
> - 每个 Phase 开始前标注分隔线 `--- Phase N 开始 ---`

## 回退体系速查

| 级别 | 触发条件 | 命令 |
|------|---------|------|
| **L1** 单文件 | 一步改坏了一个文件 | `git checkout -- <file>` |
| **L2** 阶段 | 连锁改动致多文件受损 | `git stash` → `git reset --hard <phase_start_commit>` |
| **L3** 完全重置 | 架构性错误 | `cd vendors/mcp_excalidraw && git reset --hard origin/main && git clean -fd` |

## 日志格式模板

```markdown
## [YYYY-MM-DD] Phase N: 简短标题

### 步骤 N.4.1 — 描述改了什么
- **文件**：`路径` 第 X-Y 行
- **操作**：做了什么改动
- **参照**：引用了哪个开源项目代码（或"无"）
- **验证**：如何验证改动正确
- **回退**：`git checkout -- <file>`
```

---

<!--
    日志内容从下面开始，按日期降序追加。
    每次改动完成一行就把这个注释替换为实际条目。
-->

--- Phase 1 开始 ---

## [2026-06-03] Phase 1.1: 环境搭建与基准验证

### 步骤 1.1.1 — npm ci && npm run build
- **文件**：`vendors/mcp_excalidraw/` 全部（初始状态）
- **操作**：`npm ci --registry=https://registry.npmmirror.com` 安装 566 个依赖；`npm run build` 前端+服务端编译通过
- **参照**：无（基准验证）
- **验证**：`npm run type-check` 零错误；`node dist/server.js` 启动后 127.0.0.1:3000 返回 200
- **回退**：L1 — `git checkout -- vendors/mcp_excalidraw/`（恢复 vendor 状态）；L2 — `git reset --hard 08e59d7`；L3 — 重新 git clone

## [2026-06-03] Phase 1.2: HTTP 调用链分析

### 步骤 1.2.1 — 映射全部 syncToCanvas 调用点
- **文件**：`vendors/mcp_excalidraw/src/index.ts` L71-183（syncToCanvas + 5 个 helper）
- **操作**：grep 确认 23 个调用点分布在 ~15 个 MCP 工具处理逻辑中，5 种 sync 操作（create / update / delete / batch_create / get）
- **参照**：无（源码分析）
- **验证**：确认 index.ts 不直接 import `elements` Map，所有 CRUD 走 HTTP
- **回退**：无代码改动

## [2026-06-03] Phase 1.3: 合并双进程为单一进程

### 步骤 1.3.1 — 提取 arrow-utils.ts
- **文件**：新建 `src/arrow-utils.ts`（104 行）；修改 `src/server.ts` L519-632 → 一行 import
- **操作**：从 server.ts 提取 `computeEdgePoint` + `resolveArrowBindings` 到独立文件，两个函数依赖 `ServerElement` 类型和 `elements` Map（均从 types.ts 导入）
- **参照**：无（纯代码提取）
- **验证**：`npx tsc --noEmit` 零错误
- **回退**：`rm src/arrow-utils.ts`；`git checkout -- src/server.ts`

### 步骤 1.3.2 — 导出 server.ts 的 clients / broadcast
- **文件**：`src/server.ts` L57-72（添加 export 关键字）；L1171-1177（auto-start 加 argv 守卫）
- **操作**：`clients` Set → `export const clients`；`broadcast` → `export function broadcast`；`void startServer()` 包裹在 `process.argv[1]` 检查中，防止 import 时自动启动
- **参照**：index.ts 已有的 `resolveEntrypointPath` 守卫模式（L2323）
- **验证**：`node dist/server.js` 仍可独立启动（端口未占时正常运行）
- **回退**：`git checkout -- src/server.ts`

### 步骤 1.3.3 — 替换 HTTP sync 为直接 Map 操作
- **文件**：`src/index.ts` L23-33（新增 imports）、L70-165（新增/替换函数）
- **操作**：
  - 新增 import：`elements`, `files`, `snapshots` 等从 `types.ts`；`resolveArrowBindings` 从 `arrow-utils.ts`；`app`, `clients`, `broadcast` 从 `server.ts`；express/ws/http 模块
  - 删除 `syncToCanvas` + 5 个 HTTP helper 函数（~110 行）
  - 新增 5 个直接 Map 操作函数：`createElementLocal`, `updateElementLocal`, `deleteElementLocal`, `batchCreateElementsLocal`, `getElementLocal`
  - 新增 Express+WS 服务器初始化到 `runServer()`
- **参照**：mcp_excalidraw server.ts 的 broadcast 函数（L60-72）
- **验证**：`npx tsc --noEmit` 零错误；`npm run build` 完整构建通过；`node dist/index.js` 启动后 127.0.0.1:3000 返回 200；`GET /api/elements` 返回 `{"success":true,"elements":[],"count":0}`
- **回退**：L1 — `git checkout -- src/index.ts` + `git checkout -- src/server.ts` + `rm src/arrow-utils.ts`；L2 — `git reset --hard 08e59d7` 后重新开始

## [2026-06-03] Phase 1.4: WS 按需广播（设计验证）

### 步骤 1.4.1 — 确认 broadcast 无客户端时安全
- **文件**：`src/server.ts` L60-72（未修改，仅验证）
- **操作**：确认 `broadcast()` 使用 `clients.forEach()` — 无客户端时零次迭代，零开销。MCP 工具在无浏览器连接时完全正常工作。
- **参照**：无（已有设计即是安全的）
- **验证**：代码审查确认 — clients 初始为空 Set，forEach 空集不执行回调；MCP 工具调 createElementLocal 等函数时 broadcast fire-and-forget
- **回退**：无代码改动

## [2026-06-03] Phase 1.5: 端到端验证

### 步骤 1.5.1 — 合并进程 CRUD 全链路测试
- **文件**：全链路测试（REST API 代理验证 MCP 等效操作）
- **操作**：启动合并进程 `node dist/index.js`，通过 REST API 测试 6 种操作：
  1. batch_create_elements → 3 元素（矩形/椭圆/文本）创建成功
  2. list elements → count=3，类型/文字/位置正确
  3. get_element rect_001 → (100,200) 300x80，数据完整
  4. update_element rect_001 → bg→#ff8787, text→"Updated Rectangle"
  5. delete_element text_001 → 剩余 2 个
  6. clear_canvas → 0 elements
- **参照**：mcp_excalidraw 原有 26 个 MCP 工具定义
- **验证**：全部 6 项通过，零错误。CRUD 操作通过共享 elements Map 正确传递，broadcast 正常
- **回退**：L2 — `git reset --hard 08e59d7`

--- Phase 2 开始 ---

## [2026-06-03] Phase 2: 结构化选中反馈

### 步骤 2.1 — types.ts 新增 ElementSelectedMessage 等类型
- **文件**：`src/types.ts` L176-189（+2 消息类型），L280-335（+6 新 interface）
- **操作**：新增 `'element_selected'` + `'selection_ack'` 到 `WebSocketMessageType`；新增 `SimpleExcalidrawElement`、`ElementSelectedMessage`、`SelectionRenderedInfo`、`SelectionOverlap`、`SelectionNearby`、`SelectionAckMessage` 共计 6 个 interface
- **参照**：tldraw `FocusedShape.ts` 的精简策略
- **验证**：`npx tsc --noEmit` 零错误
- **回退**：`git checkout -- src/types.ts`

### 步骤 2.2 — server.ts 新增 WS message 接收 + lastSelection 缓存
- **文件**：`src/server.ts` L60-62（export lastSelection/lastSelectionTimestamp）、L120-136（ws.on('message') 新增）、L258-265（GET /api/selection 调试端点）
- **操作**：新增 `lastSelection` 和 `lastSelectionTimestamp` 变量（export）；在 WS connection handler 中新增 `ws.on('message')`（之前仅有 close/error）；收到 `element_selected` 消息时更新缓存并回复 `selection_ack`
- **参照**：mcp_excalidraw 已有的 WS 消息模式
- **验证**：`curl /api/selection` 返回 `{"hasSelection":false,...}`
- **回退**：`git checkout -- src/server.ts`

### 步骤 2.3-2.5 — App.tsx 浏览器端选中监听 + 渲染信息计算 + WS 发送
- **文件**：`frontend/src/App.tsx` L315（prevSelectedIdsRef）、L869-996（~130 行新增 helper 函数）、L1027-1039（onChange 扩展）
- **操作**：
  - 新增 `prevSelectedIdsRef` 追踪上次选中 ID 集合
  - 新增 `checkTextOverflow`（Canvas measureText，含数字→字体名映射）
  - 新增 `findOverlaps`（AABB 碰撞检测）
  - 新增 `findNearby`（bbox 距离 + 方向）
  - 新增 `enrichSelection`（组装 SimpleExcalidrawElement）
  - 新增 `sendSelectionToServer`（通过 websocketRef 发送）
  - 修改 `onChange`：接收 `(elements, appState)` → diff selectedElementIds → 变化时调用 sendSelectionToServer
- **参照**：tldraw `TargetShapeTool.tsx`（点击→获取 shape 数据）；plan 中的 AABB 公式
- **验证**：`npx vite build` 编译通过
- **回退**：`git checkout -- frontend/src/App.tsx`

### 步骤 2.6-2.7 — 新增 get_selection + get_element_context MCP 工具
- **文件**：`src/index.ts` L786-810（tool definitions）、L2210-2285（handler cases）
- **操作**：
  - `get_selection`：读取 server.ts 的 `lastSelection` 缓存，返回选中元素的结构化数据
  - `get_element_context(id, radius)`：从 elements Map 读目标元素 + 计算周围元素（距离+方向排序）
- **参照**：mcp_excalidraw 已有工具定义模式
- **验证**：`npx tsc --noEmit` 零错误；`grep -c "name: '"` 确认 28 个工具（26+2）
- **回退**：`git checkout -- src/index.ts`

--- Phase 2 完成 ---

**Phase 2 改动的文件汇总**：
| 文件 | 改动类型 | 说明 |
|------|---------|------|
| `src/types.ts` | 修改 | +2 WS 消息类型，+6 interface |
| `src/server.ts` | 修改 | +lastSelection 缓存，+ws.on('message')，+调试端点 |
| `frontend/src/App.tsx` | 修改 | +~130 行：选中监听 + textOverflow/overlaps/nearby 计算 + WS 发送 |
| `src/index.ts` | 修改 | +2 MCP 工具定义 + handler，import lastSelection |

### Phase 2 报错与解决记录

| # | 报错 | 阶段 | 根因 | 解决方案 |
|---|------|------|------|---------|
| — | **零编译错误** | 全部 | Phase 1 审计提前发现了 onSelectionChange 不存在的问题，Phase 2 直接使用 onChange + useRef diff 方案 | — |

本次实施意外顺利——4 个文件一次性全部通过 TypeScript 和 Vite 编译，无任何报错。主要原因：
1. Phase 1 审计已在 Phase 2 实施前发现并修正了关键设计问题（onSelectionChange 不存在、WS message 监听需新增等）
2. 复用已有代码模式（types.ts 的 WS 消息类型模式、index.ts 的工具定义模式、server.ts 的 WS 连接处理模式）

### 与原始计划的偏差

| 计划项 | 原方案 | 实际执行 | 偏差原因 |
|--------|--------|---------|---------|
| fontFamily | 硬编码 `'Virgil'` | 数字编码映射表（1=Virgil, 2=Helvetica, 3=Cascadia, 4=Assistant, 5=Excalifont） | Excalidraw 内部使用数字编码，需映射为 CSS font-family |
| WS 调试端点 | 无需额外端点 | 新增 `GET /api/selection` | 方便在不启动 MCP Inspector 的情况下验证选中缓存状态 |
| get_element_context | 浏览器端计算 | Server 端按需计算（elements Map 遍历） | v1 简化——浏览器端算 nearby 在选中时触发，Server 端算在工具被调用时触发，两者互补 |
| onChange 参数 | 匿名箭头函数 `() => {}` | 扩展为接收 `(elements, appState)` | 需要 `appState.selectedElementIds` 做 diff，`elements` 用于过滤选中元素 |

### Phase 2 报错与解决记录（续）

| # | 报错 | 阶段 | 根因 | 解决方案 |
|---|------|------|------|---------|
| 5 | WS 发送 `element_selected` 但收不到 `selection_ack` | 浏览器验证 | `ws.on('message')` 加在 `server.ts` 的 wss 上，但该 wss 绑定到未启动的 HTTP server（auto-start 被守卫）。实际活跃的 wss 在 `index.ts` 的 `runServer()` 中 | 将 `ws.on('message')` 移到 `index.ts` 活跃 wss 的 connection handler 中 |
| 6 | ES module `import { lastSelection }` 无法在 index.ts 中赋值 | 浏览器验证 | ES module 的 `import` 绑定是只读的，`lastSelection = newVal` 会静默失败或报错 | 改用共享对象 `selectionState = { elements, timestamp }`，通过对象属性变异绕过只读限制 |
| 7 | `TS2702: 'WebSocket' only refers to a type, used as namespace` | 编译 | `WebSocket.RawData` — 'ws' 包中 `WebSocket` 作为类型导入时不暴露 namespace RawData | 移除类型注解，使用 `raw` 无类型参数 |

### 浏览器验证结果

✅ WS 消息 `element_selected` → `selection_ack` 往返成功
✅ REST `/api/selection` 返回 `hasSelection: true, elementCount: 1`
✅ 结构化数据完整：textOverflow=True, nearby: 2 elements
✅ `get_selection` MCP 工具可正常读取选中数据

### Phase 2 关键设计教训

1. **WS 双向通信的架构陷阱**：合并双进程后，`index.ts` 创建了自己的 wss 实例（绑定到 `httpServer.listen(3000)`），而 `server.ts` 的 wss 绑定到自己的 `server` 对象（从未 listen）。两个 wss 实例完全独立。给 `server.ts` 的 wss 加 `ws.on('message')` 是无效的——那个 wss 永远不会收到任何连接。

2. **ES Module 只读绑定**：`export let x` 被 import 后，在 import 方不能 `x = newVal`。共享可变状态必须用对象包装（`export const state = { x }`），通过 `.x = newVal` 变异属性。

3. **审计前置的价值**：Phase 1 审计提前发现 `onSelectionChange` 不存在，Phase 2 实施时直接走正确路径（onChange + useRef diff），避免了"先写错再改"的返工。Phase 2 实施过程中唯一的编译错误（`WebSocket.RawData`）是类型系统的正常提醒，30 秒修复。

### Phase 2 实施统计

| 指标 | 数值 |
|------|------|
| 改动文件 | 4 个（types.ts, server.ts, App.tsx, index.ts） |
| 新增代码 | +362 行（含修复） |
| 编译错误 | 1 个（TS2702 WebSocket.RawData） |
| 运行时 bug | 2 个（wss 实例错误、ES module 只读） |
| 新增 MCP 工具 | 2 个（get_selection, get_element_context） |
| WS 测试 | ✅ 通过（selection_ack 往返） |

--- Phase 2 完成 ---

## Phase 3 推进规划

### 与前两个 Phase 的差异

Phase 1-2 以代码为主（合并进程、新增工具、前端监听）。Phase 3 以 **SKILL.md 文案** 为主——教 Claude 如何执行修改→质检→修复闭环。

### 实施步骤

| 步骤 | 类型 | 内容 | 文件 | 工作量 |
|------|------|------|------|--------|
| 3.1 | 代码 | `update_element` handler 增强 sanitize（坐标取整、负值裁剪） | `src/index.ts` | ~20 行 |
| 3.2 | SKILL.md | 修改工作流编写：`get_selection` → 分析 4 项质检 → `update_element` → 截图验证 | `skills/` 目录 | 主体工作量 |
| 3.3 | SKILL.md | Quality Checklist 4 项规则详细描述 | 同上 | 同上 |
| 3.4 | SKILL.md | 三重试 + 降级策略 | 同上 | ~10 行说明 |
| 3.5 | SKILL.md | 快照安全网（snapshot/restore） | 同上 | ~10 行说明 |
| 3.6 | 验证 | 创建带问题的测试图 → Claude 检测 → 修复 → 确认 | 手动 | — |

### 依赖与前置条件

```
Phase 3 启动条件：
✅ Phase 2 代码完成 + WS 往返验证通过
⏳ 真实浏览器中点击元素 → get_selection 返回正确数据（待用户确认）
   ↑
   如果前端选中监听有问题，先修再进 Phase 3
```

### Phase 3 不做什么

- 不新增 MCP 工具（质检逻辑在 Skill 文本中，v1.5 考虑抽成 `check_quality`）
- 不引入 LangGraph 状态机（v1 用 Skill 文本指导，Claude 自主判断）
- 不引入程序级重试计数器（Claude 自主判断何时降级）

## [2026-06-03] 文档审计：交叉验证 plan vs alternatives vs 实际代码

### 审计发现 32 项不一致，已修复 14 项高危/中危
- **文件**：`phase-01-connectivity.md`、`phase-02-structured-selection.md`、`phase-03-closed-loop-editing.md`、`alternatives.md`
- **操作**：
  - Phase 1：修正标题（去除"WS 降级"）、1.1 目标、HTTP 调用链表格（getElementFromCanvas 实际已替换）、1.4.3 代码示例（syncToCanvas → 5 个 local 函数）、1.4.4 整节（WS 降级未实施 → 改为说明放弃原因）、错误表（去除 syncToBrowser 引用）
  - Phase 2：2.4.1 主要方案（onSelectionChange → onChange + useRef diff）、去除 300ms debounce 声明、2.4.2 路径修正、2.4.4 标注 WS message 监听需要新增（当前不存在）
  - Phase 3：3.4.3 syncToBrowser() → broadcast()
- **验证**：`git diff --stat` 确认所有改动在 plan 文件内
- **回退**：`git reset --hard 49f4873`

--- Phase 1 完成 ---

## Phase 1 报错与解决记录

| # | 报错 | 阶段 | 根因 | 解决方案 |
|---|------|------|------|---------|
| 1 | `npm ci` ECONNRESET | 1.1 | 默认 npm registry 被 GFW 阻断 | `npm ci --registry=https://registry.npmmirror.com` |
| 2 | `TS2352: boolean → ApiResponse` | 1.3 | `deleteElementLocal` 返回 `boolean`，旧代码期望 `ApiResponse` | 修改 delete_element handler 的返回值校验逻辑 |
| 3 | `ERR_INVALID_URL_SCHEME: file` | 1.3 | `server.ts` auto-start guard 中 `fileURLToPath(process.argv[1])` — argv[1] 是普通路径非 file:// URL | 改用 `path.resolve(argv[1])` 与 `fileURLToPath(import.meta.url)` 比较 |
| 4 | `EADDRINUSE :3000` | 1.3/1.5 | 前次测试进程未清理，端口残留 | `netstat -ano \| grep :3000` 找到 PID → `taskkill //F //PID <n>` |
| 5 | 编辑 CHANGELOG 时 Unicode 匹配失败 | 1.5 | Edit 工具对含中文破折号（—）和反引号的字符串匹配不稳定 | 用更短、不含特殊 Unicode 的 old_string 重试 |

### 与原始计划的偏差

| 计划项 | 原方案 | 实际执行 | 原因 |
|--------|--------|---------|------|
| WS 降级为按需 | 移除 broadcast，仅在截图/导出时同步 | 保留 broadcast，无客户端时自动跳过（零开销） | `clients.forEach` 空集本就不执行，不必额外降级 |
| HTTP 中间层 | 完全去掉 | 核心 CRUD 去掉，浏览器依赖工具（screenshot/mermaid/viewport）保留 HTTP | 这些工具需要浏览器交互，保留 HTTP 更安全 |
| 合并方式 | 从头构建 Express+WS 到 index.ts | 导入 server.ts 的 Express app，复用已有 REST 端点 | 更小的改动量，向后兼容性好 |

**Phase 1 改动的文件汇总**：
| 文件 | 改动类型 | 说明 |
|------|---------|------|
| `src/arrow-utils.ts` | 新建 +104 行 | computeEdgePoint + resolveArrowBindings |
| `src/server.ts` | 修改 | export clients/broadcast，auto-start 守卫，删除 inline 函数 |
| `src/index.ts` | 修改 | 新增 Express+WS+5 个 local 函数，删除 HTTP sync |

---

## Phase 3 开始 — 闭环编辑 + 质检

### [2026-06-04] 步骤 3.1 — 空选中支持

- **文件**：`frontend/src/App.tsx` 第 1038-1043 行
- **操作**：onChange 中 `currentIds` 为空时发送 `{ type: 'element_selected', elements: [], timestamp }` 到服务端，明确清空 selectionState
- **设计决策**：之前取消选中不发消息，服务端保留旧数据，Claude 无法区分"从未选中"和"选中后取消"。修复后 `get_selection` 返回 `hasSelection: false`，Claude 据此引导用户点击元素。
- **验证**：`curl /api/selection` 初始返回 `hasSelection: false`，浏览器点击元素后变 true，点空白后变 false
- **回退**：`git checkout -- frontend/src/App.tsx`

### [2026-06-04] 步骤 3.2 — update_element sanitize

- **文件**：`src/index.ts` 第 927-932 行
- **操作**：在 update_element handler 中新增 5 行 sanitize：坐标 `Math.round` + `Math.max(0, ...)`, width/height clamp [20, 5000], fontSize clamp [8, 72]
- **参照**：tldraw `UpdateActionUtil.ts` 的 sanitize → apply 二阶段模式
- **验证**：编译通过，坐标自动取整
- **回退**：`git checkout -- src/index.ts`

### [2026-06-04] 步骤 3.3 — 编写 excalidraw-edit-skill SKILL.md

- **文件**：`skills/excalidraw-edit-skill/SKILL.md`（新建，约 250 行）
- **操作**：完整编辑工作流 Skill：工具选择决策树 → 4 项结构化质检（textOverflow/overlaps/spacing/readability）→ 编辑循环 → 三重试+降级 → 快照安全网 → 多选支持 → 汇报格式
- **设计文档**：`implementation/phase-03-skill-design.md`（设计决策记录）
- **验证**：无编译需求（纯文案）
- **回退**：`rm -rf skills/excalidraw-edit-skill/`

### [2026-06-04] Phase 3 关键设计决策

| 决策点 | 选择 | 原因 |
|--------|------|------|
| 空选中处理 | 发送 `elements: []` | Claude 显式知道用户未选中，避免误判旧数据 |
| sanitize 位置 | 服务端 handler 层 | 单点实现，覆盖所有 MCP 调用路径 |
| 质检逻辑位置 | Skill 文案内 | 不硬编码，Claude 根据文案自主执行（灵活可调） |
| 终端方案 | Claude Code 终端 + Obsidian 侧排 | 零开发成本，Obsidian 内嵌插件延后到 Phase 5 |
| 工具数量 | Phase 3 不新增 MCP 工具 | 现有 get_selection + update_element + get_canvas_screenshot 足够 |

**Phase 3 代码改动统计**：
| 文件 | 改动 | 行数 |
|------|------|------|
| `frontend/src/App.tsx` | 空选中发送 | +5 行 |
| `src/index.ts` | update_element sanitize | +5 行 |
| `skills/excalidraw-edit-skill/SKILL.md` | 新文件 | ~250 行 |

---

## Phase 4 开始 — Obsidian 原生集成

### [2026-06-04] 步骤 4.4.1 — LZString 压缩/解压工具

- **文件**：`src/utils/lzstring-bridge.ts`（新建，68 行）
- **操作**：实现 `compressToBase64` / `decompressFromBase64` / `buildExcalidrawMd` / `extractAndDecompress` 四个函数
- **依赖**：`npm install lz-string @types/lz-string`
- **格式**：Obsidian Excalidraw 插件 v2.x LZString 压缩格式（YAML frontmatter + `%%` 围栏 + `compressed-json` 代码块）
- **验证**：5 项 node 测试全部 PASS（round-trip / empty canvas / real data / ID match / format）
- **回退**：`git checkout -- src/utils/lzstring-bridge.ts && npm uninstall lz-string @types/lz-string`

### [2026-06-04] 步骤 4.4.2 — export_to_obsidian MCP 工具

- **文件**：`src/index.ts` 工具定义 + handler case（~30 行）
- **操作**：新增第 29 个 MCP 工具 `export_to_obsidian(filePath, tags?)`
  - 收集当前画布所有 elements → 构建标准 Excalidraw JSON → `buildExcalidrawMd` → `fs.writeFileSync`
  - 复用已有 `sanitizeFilePath` 做路径安全校验
- **验证**：生成的文件格式通过 `extractAndDecompress` 反向解析
- **回退**：`git checkout -- src/index.ts`

### [2026-06-04] 步骤 4.4.3 — import_from_obsidian MCP 工具

- **文件**：`src/index.ts` 工具定义 + handler case（~35 行）
- **操作**：新增第 30 个 MCP 工具 `import_from_obsidian(filePath, mode)`
  - `mode=replace`：清空画布后导入
  - `mode=merge`：追加到现有元素
  - `extractAndDecompress` → `JSON.parse` → `elements.set` → `broadcast`
- **验证**：导入后元素数量和 ID 与原始一致
- **回退**：`git checkout -- src/index.ts`

### [2026-06-04] 步骤 4.4.4 — /api/selection/update REST 端点

- **文件**：`src/server.ts` 第 271-283 行
- **操作**：新增 `POST /api/selection/update`，接收 EA 脚本的选中数据并更新 selectionState
- **用途**：Obsidian Excalidraw 插件通过 EA 脚本 HTTP POST 推送选中元素，绕过浏览器 WS 通道
- **验证**：curl POST → GET /api/selection 返回一致数据
- **回退**：`git checkout -- src/server.ts`

### [2026-06-04] 步骤 4.4.5 — Obsidian EA 脚本

- **文件**：`scripts/obsidian/AI Edit Selected.md`（新建，约 80 行）
- **操作**：ExcalidrawAutomate 脚本，在 Obsidian 中选中元素后通过快捷键触发
  - `ea.getViewSelectedElements()` → 精简数据结构 → POST `/api/selection/update`
  - 同时复制选中信息到剪贴板备用
- **安装**：复制到 Obsidian vault 的 Excalidraw scripts 文件夹，Hotkeys 绑定 `Ctrl+Shift+E`
- **验证**：脚本逻辑通过 TypeScript 编译检查
- **回退**：`rm scripts/obsidian/AI Edit Selected.md`

### [2026-06-04] Phase 4 关键设计决策

| 决策点 | 选择 | 原因 |
|--------|------|------|
| 压缩格式 | LZString compressToBase64 | Obsidian Excalidraw 插件 v2.x 默认格式 |
| 空文本元素处理 | 空字符串（不过度插入 `%%`） | 与真实 .excalidraw.md 文件格式一致 |
| EA 脚本通信方式 | HTTP POST /api/selection/update | 绕过 WS（Obsidian EA 环境无 WebSocket client） |
| import mode | replace / merge 二选一 | replace=清空重建, merge=追加合并 |
| 路径安全 | 复用 Phase 1 sanitizeFilePath | 已有函数，不重复实现 |

**Phase 4 代码改动统计**：
| 文件 | 改动 | 行数 |
|------|------|------|
| `src/utils/lzstring-bridge.ts` | 新文件 | 68 行 |
| `src/index.ts` | 新增 2 MCP 工具（28→30）+ handler | +65 行 |
| `src/server.ts` | 新增 POST /api/selection/update | +15 行 |
| `scripts/obsidian/AI Edit Selected.md` | 新文件 | 80 行 |

### [2026-06-04] fix: REST API text→label 转换

- **文件**：`src/server.ts` 第 84-90 + 321 + 601 行
- **操作**：server.ts 新增局部 `convertTextToLabel` 函数，在 POST /api/elements 和 POST /api/elements/batch 中调用
- **原因**：MCP 路径 (index.ts) 已做 text→label 转换，但 REST 路径遗漏。Excalidraw 前端不认矩形上的 `text` 字段，必须用 `label: { text: "..." }`
- **验证**：重新创建元素后文字在浏览器中正常显示
- **回退**：`git checkout -- src/server.ts`

### [2026-06-04] fix: EA 脚本 TypeScript 语法

- **文件**：`scripts/obsidian/AI Edit Selected.md`
- **操作**：移除 TypeScript `as any` 断言、async/await、箭头函数，改用纯 JS 语法
- **原因**：Obsidian EA 脚本引擎只认 JavaScript，`as` 关键字导致解析期崩溃
- **验证**：Obsidian 中选中小人按 Ctrl+Alt+E → curl /api/selection 收到 6 个元素
- **回退**：`git checkout -- scripts/obsidian/AI Edit Selected.md`

### [2026-06-04] 编辑闭环端到端验证

- **测试场景**：svc1 (蓝色) 与 svc2 (绿色) 部分重叠
- **验证步骤**：
  1. 浏览器点击 svc1 → get_selection 返回 overlaps: [{svc2, area=1200, moderate}]
  2. 质检分析 → 制定修复：svc2 右移 80px (x: 140→220)
  3. snapshot_scene("before-fix-overlap-svc1-svc2") → 3 elements backed up
  4. update_element({id:"svc2", x:220}) → broadcast 实时推送
  5. 浏览器确认绿色方块右移 → 再点 svc1 → overlaps: [] ✅
- **验证通过**：完整闭环 "选中→分析→快照→修改→截图→验证" 流程
