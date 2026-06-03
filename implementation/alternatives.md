# 备选方案记录

> 每个决策点的备选方案、选否原因、最终选择。按 Phase 分组，保留供后续讨论回溯。
>
> **最后更新**：2026-06-03（Phase 1 实施后修正）
>
> **标记含义**：✅ 当前选择 | 🔄 备选/兜底 | ❌ 明确放弃 | ⏳ 待评估

---

## Phase 1：基础连通验证

### P1-A 进程合并方式 — "import server.ts 还是重建 Express？"

**目标**：合并 MCP Server（stdio）和 Canvas Server（Express+WS）为单一进程，消除 HTTP 中间层。

**约束条件**：
- server.ts 已有 30+ REST 端点（element CRUD、screenshot、mermaid convert、viewport、snapshots、files、export image 等）
- server.ts 已有 WS 连接管理、frontend 静态文件服务、字体文件服务
- 合并后仍需保留独立 Canvas Server 模式（`npm run canvas`）用于纯画布场景

**候选方案**：

| 方案 | 做法 | 新增代码量 | 风险 | 选否原因 |
|------|------|-----------|------|---------|
| **✅ 方案 A：import server.ts** | index.ts 中 `import app from './server.js'`，创建自己的 HTTP Server 包装 app，WS 也自己管理 | ~30 行 | 中：需要处理 server.ts 的 auto-start 副作用（已通过 argv 守卫解决）；server.ts 的 `wss` 对象不会被启动（绑定到它自己的 server，我们创建新的） | **选择**。最小改动量，server.ts 的所有端点自动可用。两个 server.ts 的 wss（我们创建的 vs server.ts 自带的）不会冲突——server.ts 的 wss 绑定到从未 listen 的 server |
| 方案 B：index.ts 重建 Express | 在 index.ts 中手动搭建 Express app + WS，只添加必要的端点 | ~200 行 | 高：容易遗漏端点，导致截图/mermaid/viewport 等浏览器依赖工具失效；需维护两套 Express 初始化代码 | 重复代码多，且 Phase 1 的目标是快速验证连通性，不需要完全自建 |
| 方案 C：server.ts import index.ts | 反过来让 server.ts 启动 MCP stdio | ~40 行 | 中：逻辑上与方案 A 等价，但 `npm run canvas` 的语义会变（Canvas 命令不再只是画布，还带 MCP） | 与方案 A 等价，选择 A 是因为 index.ts 是 MCP 入口，让它"升级"为组合服务更符合直觉 |
| 🔄 方案 D：HTTP keep-alive 不退进程 | 保持双进程，HTTP Agent 开启 keep-alive 减少 TCP 握手 | 0 行 | 低 | **L1 回退方案**。如果合并遇到无法解决的编译/运行时问题，退回到这个零架构变动的方案 |

**选择逻辑**：方案 A 在"改动量最小"和"功能完整"之间取得平衡。import 已有 Express app 等于继承了所有 REST 端点和中间件，零遗漏风险。

**实施中发现的问题**：
- server.ts 有 `void startServer()` 自动监听，import 时会触发 → 用 `process.argv[1]` 守卫解决
- server.ts 的 `fileURLToPath(process.argv[1])` 对普通路径无效 → 改用 `path.resolve()` 比较
- server.ts 自己的 `wss` 绑定到未启动的 server → 无害，我们创建的 wss 正常工作

---

### P1-B arrow-utils 提取 — "为什么独立文件？"

**目标**：`computeEdgePoint` 和 `resolveArrowBindings` 原来在 server.ts 中，合并后 index.ts 也需要调用。必须提取到共享位置。

**约束条件**：
- 两个函数依赖 `ServerElement` 类型和 `elements` Map（均从 types.ts 导入）
- `resolveArrowBindings` 需要查 `elements` Map 做跨批次引用解析
- 文件不能引入循环依赖

**候选方案**：

| 方案 | 做法 | 选否原因 |
|------|------|---------|
| **✅ 方案 A：新建 `src/arrow-utils.ts`** | 独立文件，只依赖 types.ts | **选择**。职责清晰（箭头几何计算），依赖最小化（只 import types.ts），两个 consumer（index.ts 和 server.ts）都能干净引用 |
| 方案 B：放进 types.ts | 和类型定义 + elements Map 放一起 | types.ts 的定位是"类型 + 状态容器"，放几何计算函数污染了类型文件。且 types.ts 要避免膨胀（已有 ~319 行） |
| 方案 C：留在 server.ts，index.ts 从 server.ts import | 不提取，让 index.ts 从 server.ts 导入函数 | server.ts 有副作用（Express app 初始化、中间件注册），import server.ts 只为了两个纯函数会引入不必要的依赖 |
| 方案 D：放进 index.ts | 把函数移到 index.ts，server.ts 从 index.ts import | 同样有循环依赖风险（server.ts import index.ts 会触发 MCP server 初始化） |

**选择逻辑**：方案 A 遵循单一职责原则 — arrow-utils.ts 只做箭头端点计算，不依赖 Express、不依赖 MCP、不依赖 WS。未来如果从零重建类似功能，这个文件是直接可复用的。

---

### P1-C 哪些 HTTP 调用保留 — "为什么 screenshot/mermaid/viewport 没改成直接调用？"

**目标**：替换 HTTP 调用为直接 Map 操作，但不破坏需要浏览器参与的工具。

**约束条件**：
- 部分 MCP 工具需要浏览器 DOM/渲染能力：截图（canvas.toBlob）、Mermaid 转换（DOM 渲染）、viewport 控制（scrollToContent）
- 这些操作在纯 Node.js 环境中无法执行（无 DOM）
- 合并后 Express 运行在同一进程内，localhost HTTP 调用几乎没有网络开销

**候选方案**：

| 方案 | 做法 | 选否原因 |
|------|------|---------|
| **✅ 方案 A：分类处理** | 纯数据操作（element CRUD、describe_scene、snapshots、files）→ 直接 Map；浏览器依赖操作（screenshot、mermaid、viewport、export image）→ 保留 HTTP | **选择**。风险最小，改动最少。浏览器依赖工具仍通过 HTTP 调用，但这些调用现在走的是同进程 localhost（零网络开销） |
| 方案 B：全部直接调用 | 把所有 HTTP 调用都改成 WS 直接通信 | 浏览器依赖操作的响应是异步的（截图需要等浏览器回传结果），用 WS 替代 HTTP request-response 需要自己实现 Promise + 超时 + 错误恢复，复杂度高且不稳定 |
| 方案 C：全部保留 HTTP | 不改任何 HTTP 调用，只是合并进程 | 进程虽然合并了，但 CRUD 仍走 HTTP round-trip（localhost TCP 连接 + JSON 序列化/反序列化），浪费了同进程共享内存的优势 |

**选择逻辑**：纯数据操作改成直接 Map 操作的收益最大（省掉 HTTP round-trip 的序列化开销，且 broadcast 立刻生效）。浏览器依赖操作保留 HTTP 是最安全的——这些操作本质上需要"请求-等待-响应"的异步模式，HTTP 的 request-response 模型天然匹配。

**保留 HTTP 的操作清单**：
- `POST /api/elements/from-mermaid` — Mermaid 转换需要浏览器 DOM
- `POST /api/export/image` — 截图需要浏览器 canvas
- `POST /api/viewport` — 视口控制需要浏览器 Excalidraw API
- `POST /api/snapshots` — 快照涉及浏览器同步（已计划改为直接 Map 操作）
- `POST /api/export/file` — 导出文件可能需要浏览器参与

---

### P1-D 安装方式 — "为什么用 npmmirror 而不是官方源？"

**目标**：安装 566 个 npm 依赖。

**约束条件**：GFW 阻断 GitHub + npm registry 直连。

**候选方案**：

| 方案 | 做法 | 结果 |
|------|------|------|
| **✅ npm ci --registry=npmmirror** | 使用阿里镜像源 | **成功**。17 秒装完 566 个包 |
| npm ci（默认 registry） | 使用 npm 官方源 | **失败**。ECONNRESET，网络不可用 |
| cnpm | 淘宝 cnpm CLI | 未测试。npmmirror 已满足需求 |
| pnpm | 用 pnpm 替代 npm | pnpm 的依赖解析更严格，可能遇到兼容性问题。npm ci 更安全 |

---

### P1-E WebSocket 广播策略 — "保留 broadcast 还是降级为按需？"

**目标**：MCP 工具修改 elements 后，让已连接的浏览器实时看到变化。

**原始计划**：删除 create/update/delete 中的 `broadcast()`，仅保留截图/导出前的全量推送（"WS 降级为按需"）。

**实际执行**：保留了 broadcast，原因为：

| 方案 | 做法 | 选否原因 |
|------|------|---------|
| **✅ 保留 broadcast** | create/update/delete/batch_create 后都 broadcast | **实际选择**。原因是 `clients.forEach()` 在无客户端时零次迭代——零 CPU 开销，零网络开销。既然没有代价，去掉它反而丢掉了一个"开箱即用"的实时预览能力 |
| 原计划：按需同步 | 只在截图/导出前全量推送 | 需要在截图/导出工具中额外维护同步逻辑，增加代码路径。且调试时没有实时反馈（每次改完元素手动刷新浏览器才知道效果） |

**关键洞察**：原始计划担心 broadcast 在没有浏览器连接时"浪费资源"，但 `Set.forEach` 在空集上不执行任何回调——这是一个零成本的 no-op。去掉它反而增加了代码复杂度。保留它是"免费"的实时预览。

---

## Phase 2：结构化选中反馈

### P2-A 选中检测机制 — "onChange diff 还是其他方案？"

**目标**：当用户在画布上点击/框选元素时，前端能及时检测到选中变化并获取选中元素数据。

**约束条件**：
- Excalidraw v0.18.0 **没有 `onSelectionChange` 这个 prop**（实施前假设有，实施后确认不存在）
- `onChange` 每次元素变化都触发（移动、缩放、样式修改等），频率极高
- `excalidrawAPI.getAppState().selectedElementIds` 返回 `{ [id: string]: true }` 格式

**候选方案**：

| 方案 | 做法 | 优点 | 缺点 | 选否原因 |
|------|------|------|------|---------|
| **✅ 方案 A：onChange + useRef diff** | `onChange` 回调中获取 `selectedElementIds`，用 `useRef` 存上次值，浅比较检测变化 | 零额外依赖，API 保证可用（v0.18.0 实测可用） | 每次 `onChange` 都会执行（包括拖拽/缩放等），但只做 Map key 比对（O(选中数)），开销极小 | **选择**。5 行核心逻辑，比 debounce 更准确 |
| 方案 B：onChange + debounce | 同上，但加 300ms debounce | 减少高频触发 | **不需要**。selectedElementIds 比对本身就是 O(n) 且 n 通常 ≤ 10。debounce 反而导致选中反馈有延迟感 | 过度优化 |
| ❌ 方案 C：`onSelectionChange` prop | Excalidraw 原生 prop | 只在选中变化时触发 | **在 v0.18.0 中不存在** | 实施前确认不存在 |
| 方案 D：pointerdown + hit-test | 监听 canvas DOM pointerdown，手动判断点击位置命中哪个元素 | 不依赖 Excalidraw 内部 API | 需要手动维护 hit-test 逻辑（参考 tldraw `TargetShapeTool.tsx`），且与 Excalidraw 的选中逻辑可能不一致 | 仅当方案 A 因未知原因失败时启用 |
| ❌ 方案 E：定时轮询 | `setInterval` 100ms 检查 `excalidrawAPI.getAppState().selectedElementIds` | 极简 | 浪费 CPU，100ms 延迟影响体验 | 不推荐 |

**选择逻辑**：方案 A 是最小可行方案。`selectedElementIds` 是 plain object，浅比较只需检查 key 集合是否一致（`Object.keys` 后比较长度 + 逐 key 检查）。即使 `onChange` 每秒触发 60 次（拖拽时），比对开销也可忽略不计。

**参照**：tldraw `TargetShapeTool.tsx` 用了完全不同的机制（StateNode 状态机：idle → pointing → dragging），因为 tldraw 有自己的 editor API（`editor.getShapeAtPoint()`）。Excalidraw 的 React 封装不暴露这个粒度，所以走 `onChange` 路径。

---

### P2-B 渲染信息计算 — "在浏览器算还是 Server 算？"

**目标**：计算 textOverflow（文字是否超出容器）、overlaps（元素是否重叠）、nearbyElements（周围有哪些元素）。

**约束条件**：
- textOverflow 需要知道文字渲染宽度——这依赖浏览器的字体渲染引擎（`CanvasRenderingContext2D.measureText()`）
- overlaps 和 nearbyElements 是纯几何计算（AABB），不依赖渲染
- Server 端（Node.js）没有 Canvas API，无法精确测量文字宽度

**候选方案**：

| 计算项 | 方案 | 位置 | 选否原因 |
|--------|------|------|---------|
| textOverflow | **✅ Canvas ctx.measureText()** | 浏览器 | **选择**。文字渲染宽度必须由浏览器计算。Node.js 无 Canvas API（node-canvas 是可选方式但需要额外安装且字体不一定匹配）。Excalidraw 有自己的 `getLineWidth()` 私有 API 但非 public |
| textOverflow | 🔄 SVG getComputedTextLength() | 浏览器 | **备选**。如果 Canvas measureText 和 Excalidraw 实际渲染偏差超过 5px（手写字体 fallback 场景），切到此方案。SVG 的字体回落更准确 |
| textOverflow | ❌ Server 端 node-canvas | Server | 需要额外依赖，且 Server 字体不一定和浏览器字体一致，测量结果可能不准 |
| overlaps | **✅ AABB 碰撞检测** | 浏览器 | **选择**。矩形相交公式，O(n²)。Excalidraw 大部分元素不旋转，AABB 完全精确 |
| overlaps | 🔄 SAT（分离轴定理） | 浏览器 | **备选**。如果用户频繁使用旋转元素（angle ≠ 0），AABB 不准，切到 SAT |
| overlaps | 🔄 四叉树 + AABB | 浏览器 | **备选**。当元素超过 100 个时，O(n²) 的 AABB 可能卡顿，加空间索引 |
| nearbyElements | **✅ AABB 距离 + 方向** | 浏览器或 Server | **选择**。计算 bbox 中心距离，找到最近的 N 个元素。浏览器算可以立刻发送，Server 算可以在 `get_element_context` 中按需计算 |
| nearbyElements | ❌ 图结构分析 | 任意 | 过于复杂（需要理解元素之间的语义关系），v1 不需要 |

**选择逻辑**：
- textOverflow → **必须在浏览器算**，因为依赖渲染引擎
- overlaps → **浏览器算**，和 textOverflow 同在一个计算流程中，算完一起发送
- nearbyElements → **两边都算**。浏览器算"最近的 5 个"做快速反馈，Server 的 `get_element_context` 按需做更精确的筛选

**实施顺序**：Phase 2 先实现浏览器的 textOverflow + overlaps，nearbyElements 在 `get_element_context` 工具中实现（Server 端），因为后者需要更灵活的查询参数（radius、方向过滤等）。

---

### P2-C 数据回传通道 — "WS 还是 HTTP POST？"

**目标**：浏览器计算完选中数据后，把结构化数据发送给 Server 供 MCP 工具读取。

**约束条件**：
- 已有 WebSocket 连接（Phase 1 保留了 WS）
- WS 是双向的：Server → 浏览器（element_created/updated/deleted）和浏览器 → Server（当前未使用反向通道）
- 选中数据量小（通常 < 10 个被选中元素，每个 < 500 字节）

**候选方案**：

| 方案 | 做法 | 优点 | 缺点 | 选否原因 |
|------|------|------|------|---------|
| **✅ 方案 A：WebSocket `element_selected` 消息** | 浏览器 WS 发送 `{ type: 'element_selected', elements: [...], renderedInfo: {...} }`，Server 缓存到 `lastSelection` 变量 | 零额外连接，已有 WS 基础设施，实时性好 | 调试不方便（无法用 curl 直接测试） | **选择**。符合已有架构模式（所有其他 element 消息都是 WS 通道） |
| 🔄 方案 B：HTTP POST `/api/selection` | 浏览器 fetch POST 到 REST endpoint | curl 可直接调试，不依赖 WS 状态 | 需要额外 endpoint，多一次 HTTP 连接 | **备选/调试用**。在 Phase 2.5 错误表中列为 WS 断开时的 fallback；开发期间可用 curl 直接测试 |
| ❌ 方案 C：Server 端轮询浏览器 | Server 定时发 WS 消息问浏览器"选中了啥？" | — | 延迟高，浪费带宽，架构丑陋 | 不推荐 |

**选择逻辑**：WebSocket 本身就是双向的——当前只用了 Server → 浏览器方向，`element_selected` 是首次使用反向通道。消息格式遵循已有的 `WebSocketMessage` 模式（type 字段 + 自定义数据），在 `handleWebSocketMessage` 的 switch-case 中新增一个 case 即可。

**具体实现**：
```
浏览器端：
  onChange → 检测 selectedElementIds 变化 →
  获取选中元素的完整数据（从 excalidrawAPI.getSceneElements() 中过滤）→
  计算 textOverflow / overlaps →
  websocketRef.current.send(JSON.stringify({
    type: 'element_selected',
    elements: simplifiedElements,
    renderedInfo: { textOverflows: [...], overlaps: [...] }
  }))

Server 端：
  在 WS message handler 中新增 case 'element_selected':
    lastSelection = { elements, renderedInfo, timestamp }
    broadcast({ type: 'selection_ack', elementCount: elements.length }) // 可选确认
```

---

### P2-D 元素精简格式 — "哪些字段保留、哪些砍掉？"

**目标**：从 Excalidraw 的完整元素对象中裁剪出 AI 需要的字段，减少 token 消耗。

**约束条件**：
- Excalidraw 内部元素有 ~40 个字段（包括 seed、versionNonce、index 等内部状态）
- Claude 只需要语义相关字段（id、type、position、size、style、text、binding）
- 裁剪过多会丢失信息（Claude 无法判断元素样式），裁剪过少浪费 token

**候选方案**：

| 方案 | 做法 | 字段数 | 参照 | 选否原因 |
|------|------|--------|------|---------|
| **✅ 方案 A：白名单精简** | 只保留 id / type / x / y / width / height / text / fontSize / fontFamily / strokeColor / backgroundColor / strokeWidth / fillStyle / roughness / opacity / groupIds / boundElements / startBinding / endBinding / roundness / strokeStyle | ~22 个 | tldraw `convertTldrawShapeToFocusedShape()` — 从 50+ 字段裁到 ~25 个 | **选择**。保留所有"AI 可能需要修改"的字段，砍掉内部状态（seed/versionNonce/index/frameId/link/customData） |
| 方案 B：极致精简 | 只保留 id / type / x / y / width / height / text | ~7 个 | — | 信息丢失严重。Claude 无法判断颜色、字体、绑定关系，修改指令质量下降 |
| 方案 C：全量透传 | 保留所有字段 | ~40 个 | — | token 浪费。seed/versionNonce 等是 Excalidraw 内部状态，AI 永远不需要修改 |
| 方案 D：分层格式 | 基础层（id+type+pos+size）+ 样式层（color+font）+ 关系层（bindings+groups） | 可变 | tldraw PromptPartUtil 的分层策略 | **未来增强**。v1 用白名单，后续根据 token 消耗优化可以只传"当前问题相关的层" |

**选择逻辑**：参照 tldraw `convertTldrawShapeToFocusedShape()` 的精简策略——保留所有用户可编辑的字段，删除渲染引擎内部字段。关键判断标准："Claude 是否可能需要修改这个字段？"

**保留的字段及理由**：

| 字段 | 保留理由 |
|------|---------|
| id | 修改元素必须用 ID 定位 |
| type | 决定元素行为（rectangle/ellipse/diamond/arrow/text/line） |
| x, y, width, height | 位置和尺寸，布局调整的核心 |
| text, fontSize, fontFamily | 文字内容和样式 |
| strokeColor, backgroundColor, fillStyle | 颜色和填充 |
| strokeWidth, strokeStyle, roughness, opacity, roundness | 视觉样式 |
| groupIds | 分组关系 |
| boundElements, startBinding, endBinding | 元素间关联（箭头绑定、文字绑定） |

**砍掉的字段及理由**：

| 字段 | 砍掉理由 |
|------|---------|
| seed, versionNonce, index | Excalidraw 内部渲染标识，AI 不需要 |
| frameId, containerId | 一般是 null，AI 极少需要修改 |
| link, customData | 不常用的扩展字段 |
| isDeleted, updated, version | Server 端维护字段 |

---

### P2-E MCP 工具设计 — "get_selection vs get_element_context 的职责边界"

**目标**：设计两个新 MCP 工具，让 Claude 能获取画布选中元素的精确信息。

**约束条件**：
- `get_selection` 是"被动"的——返回用户最后点击的元素（需要用户操作驱动）
- `get_element_context` 是"主动"的——Claude 可以查询任意元素的周围上下文
- 两个工具职责不能重叠太多，否则 Claude 不知道该用哪个

**候选方案**：

| 工具 | 触发方 | 数据来源 | 返回内容 |
|------|--------|---------|---------|
| **✅ get_selection** | 用户点击画布 | 浏览器计算的 `lastSelection` 缓存 | 选中元素的结构化数据 + 渲染信息（textOverflow / overlaps） |
| **✅ get_element_context(id, radius?)** | Claude 主动调用 | Server 端 elements Map 按需计算 | 目标元素 + 周围元素（bbox 距离排序）+ 质检建议 |

**职责边界设计**：

| 场景 | 应该用 | 理由 |
|------|--------|------|
| "用户刚才点了哪个元素？它的样式是什么？" | `get_selection` | 用户驱动，返回浏览器渲染信息 |
| "id=rect_003 周围有哪些元素？离多远？" | `get_element_context` | Claude 驱动，不依赖用户操作 |
| "画布上有没有重叠？" | 先 `get_selection` 看 overlaps 报告，再用 `get_element_context` 逐个排查 | 两个工具配合 |
| "描述整个画布的布局" | `describe_scene`（已有工具） | 全量场景描述 |

**选择逻辑**：`get_selection` = 用户意图通道（"我想修改这个"），`get_element_context` = Claude 探索通道（"让我看看这个周围有什么"）。两条通道互补，不重叠。

---

## Phase 3：闭环编辑 + 质检

### P3-A 质检执行位置 — "Skill 文本 vs MCP 工具 vs Hybrid"

**目标**：修改元素后自动检查 textOverflow / overlaps / spacing / readability 四项，发现问题自动修复。

**约束条件**：
- 质检逻辑的计算部分（碰撞检测、文字溢出判断）需要执行环境支持
- Claude 只能通过 MCP 工具获取和修改数据，不能直接"看到"画布
- 质检需要迭代：检查 → 修复 → 再检查 → 再修复（最多 3 轮）

**候选方案**：

| 方案 | 做法 | Claude 的角色 | 优点 | 缺点 | 选否原因 |
|------|------|--------------|------|------|---------|
| **✅ 方案 A：Skill 文本指导** | SKILL.md 中写质检流程步骤，Claude 自己判断每步怎么做 | 执行者 + 判断者 | 零代码，灵活调整规则，利用 Claude 的判断力处理边界情况 | Claude 可能跳过步骤 | **v1 选择**。Phase 3 的核心价值是让 Claude "学会"质检流程，而不是用代码替代 Claude |
| 方案 B：`check_quality` MCP 工具 | 新增 MCP 工具，程序化执行 4 项检查，返回结构化结果 | 根据工具返回结果执行修复 | 确定性强，不会跳过检查 | 4 项检查的逻辑固化在代码中，修改规则需要改代码；增加工具数量（工具膨胀） | **v1.5 增强**。当质检规则稳定后，代码化可以提高可靠性 |
| 方案 C：Hybrid（混合） | Skill 指导 + `check_quality` 工具辅助 | 两者结合 | 兼顾灵活性和可靠性 | 复杂度最高 | **最终目标**。等方案 A 跑通几个案例，找到最有效的检查模式后，再抽成工具 |

**选择逻辑（参照 Open Canvas 的优先级级联路由）**：
Open Canvas 的做法是：先做 6 个布尔检查（highlightedCode? highlightedText? theme? customAction?）→ 命中直接跳转 → 都不命中才调 LLM。我们把同样的思路用在质检上：

```
质检流程（SKILL.md 中的伪代码）：
1. get_canvas_screenshot → 视觉确认
2. 检查 textOverflow：有溢出？ → update_element 加宽
3. 检查 overlaps：有重叠？ → distribute_elements 或修改坐标
4. 检查 spacing：间距 < 40px？ → 调整位置
5. 检查 readability：fontSize < 14？ → 调大
6. 以上都 OK → 通过 ✅
7. 不 OK → 修复 → 回到步骤 1（最多 3 次）
```

---

### P3-B 三重试机制的触发者 — "Claude 自主 vs 程序强制 vs 混合"

**目标**：修改失败后重试 ≤ 3 次，最终仍失败则降级报告用户。

**约束条件**：
- 失败原因多样：ID 不存在、字段名 typo、坐标越界、binding 断裂
- Claude 需要知道"当前是第几次重试"才能决定是否继续
- 每次重试前可能需要不同的策略（改参数、换方案、降级）

**候选方案**：

| 方案 | 做法 | 重试计数 | 优点 | 缺点 | 选否原因 |
|------|------|---------|------|------|---------|
| **✅ 方案 A：Skill 级重试（Claude 自主）** | SKILL.md 中写"最多重试 3 次"，Claude 自己计数和判断 | Claude 在对话中自行追踪 | 灵活——可以根据错误语义选择不同策略，而非简单盲重试 | Claude 可能忘记计数或超过限制 | **v1 选择**。参照 next-ai-draw-io 的 VLM 校验三重试模式（`MAX_VALIDATION_RETRIES = 3`） |
| 方案 B：程序级重试 | MCP 工具返回 `retriesRemaining` 字段，达到 0 时硬拒绝 | 程序维护 | 强制上限，Claude 无法超限 | 硬编码缺乏灵活性；不同错误类型不应共用同一计数上限 | 过于刚性。如果第一次失败因为 typo，第二次因为坐标偏移，第三次因为完全不同的原因—3 次统一计数没意义 |
| 方案 C：混合（Skill + retriesRemaining） | Skill 指导 + 工具可选返回 `retriesRemaining` | Claude 主控，程序辅助 | 兼顾灵活性和可靠性 | 中复杂度 | **v1.5 目标**。Phase 3 先用方案 A 验证流程有效性，再决定是否需要程序辅助 |

**选择逻辑**：Claude 自主控制重试更灵活——例如第一次失败是因为"元素 ID 不存在"（Claude 会去查 describe_scene 找到正确 ID），第二次失败是因为"更新了一个只读字段"（Claude 会去查 schema）。这两个错误的修复策略完全不同，简单的"还剩 1 次"对 Claude 没有帮助。让 Claude 自主判断何时降级反而更可靠。

---

### P3-C 快照安全网 — "命名快照 vs 环形缓冲区 vs 叠加"

**目标**：每次修改前自动保存画布状态，改坏了可以回退。

**约束条件**：
- mcp_excalidraw 已有 `snapshot_scene(name)` / `restore_snapshot(name)` MCP 工具
- 快照存储在内存 `snapshots` Map 中，过多会占内存
- Claude 需要在修改前手动调用 snapshot，修改失败后手动调用 restore

**候选方案**：

| 方案 | 做法 | 优点 | 缺点 | 选否原因 |
|------|------|------|------|---------|
| **✅ 方案 A：命名快照** | Claude 在修改前调用 `snapshot_scene(name="before_edit_{ts}")`，失败时 `restore_snapshot(name)` | 语义清晰，Claude 知道每个快照的含义 | 依赖 Claude 记得调用（可能忘记） | **v1 选择**。已有工具，零代码成本 |
| 方案 B：环形缓冲区 | 参照 next-ai-draw-io `diagramHistory`，自动保留最近 20 个状态 | 自动化，不需要 Claude 手动操作 | 语义不清晰（"回退到 3 步前的状态"不如"回退到修改标题之前"直观） | 对于 Claude 来说，命名比序号更易理解 |
| 方案 C：两者叠加 | 自动环形缓冲 + Claude 可手动命名关键快照 | 最全面 | v1 过度设计 | **最终目标**。Phase 3 先用命名快照，后续加自动缓冲 |

**选择逻辑**：命名快照是给 Claude 用的——Claude 擅长理解和生成语义化的名字（如 `"before_fix_overlap_rect3"`）。环形缓冲区是给人用的——人更容易理解"往前回退 3 步"。既然操作者是 Claude，语义命名优先。

**SKILL.md 中的关键指导**：
```
Before ANY modification:
  snapshot_scene(name="pre_edit_{timestamp}")
After modification + verification:
  snapshot_scene(name="post_edit_{timestamp}")
If verification fails:
  restore_snapshot(name="pre_edit_{timestamp}")
  → analyze why → try different approach
If restore fails (snapshot corrupted):
  Use describe_scene to get current state
  → Manually reconstruct via batch_create_elements
```

---

## Phase 4：Obsidian 原生集成

### P4-A 格式转换桥位置 — "MCP 工具 vs 独立脚本 vs Obsidian 插件内置"

**目标**：实现 `.excalidraw` JSON ↔ `.excalidraw.md`（LZString 压缩）双向转换。

**约束条件**：
- Obsidian Excalidraw 插件 v2.x 使用 LZString 压缩格式（`compressed-json` 代码块）
- `.excalidraw.md` 文件格式固定（frontmatter + `%%` 标记块 + `## Text Elements` + `## Drawing`）
- LZString 压缩/解压是纯计算，不依赖浏览器

**候选方案**：

| 方案 | 做法 | 触发方式 | 优点 | 缺点 | 选否原因 |
|------|------|---------|------|------|---------|
| **✅ 方案 A：MCP 工具** | 新增 `export_to_obsidian(filePath)` 和 `import_from_obsidian(filePath, mode)` 两个 MCP 工具 | Claude 调用 | Claude 完全控制整个工作流——创建图 → 导出到 Obsidian → 在 Obsidian 中验证 → 继续修改 | LZString 依赖需要加到 Server 端（`npm install lz-string`） | **选择**。让 AI 工作流无缝延伸到 Obsidian |
| 方案 B：独立 Node.js 脚本 | `node scripts/convert.mjs --to-obsidian input.excalidraw` | 终端手动运行 | 零 MCP 依赖，可独立使用 | 割裂——Claude 画完图后需要用户手动运行脚本，不是自动化工作流 | 作为 CLI 工具也可用，但不适合 AI 工作流 |
| 方案 C：Obsidian 插件内置 | 在 Excalidraw 插件中嵌入转换逻辑 | Obsidian 内部触发 | 用户体验最流畅 | 需要修改 Obsidian 插件源码（非 MIT 可随意改）；且转换方向反了——我们是从 MCP 导出到 Obsidian，不是从 Obsidian 导出到别处 | 适合"Obsidian 内部使用"的场景，不是当前方向 |
| 方案 D：纯文件 I/O + Markdown 模板 | Claude 自己读 `.excalidraw` JSON → 生成 Markdown → `fs.writeFileSync` | Claude 手动操作 | 不需要新 MCP 工具 | 格式容易出错（frontmatter 格式、`%%` 标记、`compressed-json` 块），Claude 手写 Markdown 模板不可靠 | 格式模板化程度高，应该用代码保证一致性 |

**选择逻辑**：方案 A。转换逻辑是确定性的（模板化 Markdown + LZString 压缩），用代码实现保证格式一致性。两个 MCP 工具让 Claude 可以在"画布操作"和"Obsidian 落盘"之间自由切换。

---

### P4-B 格式版本兼容 — "LZString 压缩 vs 纯 JSON vs 双模式"

**目标**：导出的 `.excalidraw.md` 文件在 Obsidian Excalidraw 插件中能正常打开。

**约束条件**：
- Obsidian Excalidraw 插件 v2.x 默认保存格式是 `compressed-json`（LZString 压缩）
- 旧版插件和 axton-obsidian-visual-skills 使用纯 JSON 格式
- 两种格式的 Markdown 壳相同（frontmatter + `%%` 标记），只是代码块类型不同

**候选方案**：

| 方案 | 做法 | 格式 | 兼容性 | 选否原因 |
|------|------|------|--------|---------|
| **✅ 方案 A：LZString 压缩优先** | `export_to_obsidian` 默认输出 LZString 压缩格式 | ````compressed-json` | Obsidian Excalidraw v2.x 默认格式 | **选择**。目标用户使用当前版本插件，默认格式最兼容 |
| 🔄 方案 B：双模式 | `export_to_obsidian(filePath, { format: "compressed" | "json" })` | 两种都支持 | 覆盖新旧版本 | **v1.5 增强**。v1 优先实现 compressed，JSON 作为可选 |
| ❌ 方案 C：纯 JSON | 只输出纯 JSON | ````json` | 旧版插件可用，新版需要改插件设置 | 新版本默认不是这个格式，优先级低 |

**选择逻辑**：优先支持当前版本（v2.x）的默认格式。如果用户反馈需要兼容旧版，再加 `format` 参数。

---

### P4-C Canvas 嵌入 Obsidian 的方式 — "Custom Frames vs Surfing vs 独立窗口"

**目标**：在 Obsidian 内直接看到 Claude 操作的画布（`localhost:3000`），不需要 Alt+Tab 切换浏览器。

**约束条件**：
- 画布是一个 Web 应用（React + Excalidraw），必须运行在浏览器环境中
- Obsidian 基于 Electron（Chromium），支持 iframe
- 嵌入的画布需要保留完整的交互能力（点击选中、拖拽等）

**候选方案**：

| 方案 | 做法 | 窗口模式 | 交互保留 | 选否原因 |
|------|------|---------|---------|---------|
| **✅ 方案 A：Custom Frames 插件** | Obsidian 内嵌 iframe 侧面板显示 `http://127.0.0.1:3000` | 右侧面板（可钉住） | ✅ 完整（iframe 内的 Excalidraw 正常运行） | **选择**。左侧编辑 `.excalidraw.md`，右侧看画布，单窗口工作流 |
| 🔄 方案 B：Surfing 插件 | Obsidian 内完整浏览器标签页打开 localhost:3000 | 独立标签页 | ✅ 完整 | 标签页不如侧面板方便——侧面板可以同时看到编辑器和画布 |
| 🔄 方案 C：独立 Chrome 窗口 | 系统浏览器打开 `localhost:3000` | 独立窗口 | ✅ 完整 | Phase 1-3 的默认方式。Phase 4 改为 Custom Frames 后不再需要 |
| ❌ 方案 D：Obsidian 原生 webview | 用 Obsidian API `ItemView` + `<webview>` 标签 | 自定义面板 | ⚠️ 需开发 | 开发量大（需要写 Obsidian 插件），v1 用社区插件就够了 |

**选择逻辑**：Custom Frames 是最小摩擦方案——安装一个社区插件，配置一个 URL，零代码。Surfing 作为 fallback（Custom Frames 不可用时）。

---

### P4-D Obsidian 侧触发 AI 编辑 — "EA 脚本 vs ExcaliAI vs 独立插件"

**目标**：用户在 Obsidian 中选中元素后，一键触发 Claude 进行 AI 编辑。

**约束条件**：
- Obsidian Excalidraw 插件提供 `ea`（ExcalidrawAutomate）API：`getViewSelectedElements()` → `copyViewElementsToEAforEditing()` → `addElementsToView()`
- EA 脚本自动注册为 Obsidian Command Palette 命令，可绑定快捷键
- 需要一种方式把选中数据从 Obsidian 传给 MCP Server / Claude

**候选方案**：

| 方案 | 做法 | 传输路径 | AI 能力 | 选否原因 |
|------|------|---------|--------|---------|
| **✅ 方案 A：EA 脚本 + fetch() 到 MCP Server** | EA 脚本 `getViewSelectedElements()` → `fetch('http://127.0.0.1:3000/api/selection')` → 提示用户 Claude 已收到选中数据 | Obsidian → HTTP → MCP Server → Claude | 完整 MCP 工具链（26 个工具） | **选择**。保留完整 AI 工具能力，Claude 可以 `update_element`、`get_canvas_screenshot`、`distribute_elements` 等 |
| 方案 B：ExcaliAI（`ea.postOpenAI()`） | 用插件内置的 AI 调用能力，直接发 prompt 给 LLM | Obsidian → AI API（Claude/GPT） | 无 MCP 工具，只能返回文本建议 | 丢失 MCP 工具链——AI 没有画布操作能力，只能"建议"而不能"执行" |
| 🔄 方案 C：Claude Code 终端 | 用户在 Obsidian 手动选中，切到终端告诉 Claude，Claude 通过 MCP 操作 | 手动（用户口头描述选中） | 完整 MCP 工具链 | **最低摩擦备选**。不需要任何脚本或插件。但需要用户"口头描述"选中内容 |
| ❌ 方案 D：独立 Obsidian 插件 | 写完整 Obsidian 插件，深度集成 MCP | Obsidian API → MCP | 完整 MCP 工具链 | v1 开发量过大（`manifest.json`、`main.ts`、Obsidian API 学习曲线） |

**选择逻辑**：方案 A 在"开发量最小"和"AI 能力最完整"之间取得平衡。EA 脚本本质是一个 `.md` 文件放在 scripts 文件夹，自动注册为 Obsidian 命令，可绑定快捷键。`fetch()` 到 MCP Server 的 HTTP endpoint 是 Phase 2 中作为备选方案 B 就已预留的路径。

---

## 全局级别选择

### 为什么不用 agent-canvas 做基座？

| 维度 | mcp_excalidraw（✅ 已选） | agent-canvas（❌ 放弃） |
|------|--------------------------|------------------------|
| 起步工作量 | ~50 行合并（Phase 1） | 0 行（已是单进程） |
| MCP 协议 | 26 个工具已实现 | **需从零构建** |
| 箭头自动绑定 | `resolveArrowBindings` 内置 | **需从零构建** |
| 快照回滚 | `snapshot_scene` / `restore_snapshot` 内置 | **需从零构建** |
| 设计指南 | `SKILL.md` 内置 | **需从零构建** |
| 场景描述 | `describe_scene` 已实现 | **需从零构建** |
| 截图 | `get_canvas_screenshot` 已实现 | **需从零构建** |
| 综合估算 | 净工作量 ~500 行（含新功能） | 净工作量 ~1500 行（重建 + 新功能） |

**结论**：agent-canvas 省了 Phase 1 的合并工作，但增加了 ~1000 行缺失功能的工程量。选择 mcp_excalidraw 是工作量最优解。

---

### 备选方案的激活条件速查

| 当前选择 | 兜底方案 | 激活条件 |
|---------|---------|---------|
| import server.ts（进程合并） | HTTP keep-alive 不退进程 | 合并遇到无法解决的编译/运行时问题 |
| onChange + useRef diff（选中检测） | pointerdown + hit-test | `onChange` 的 selectedElementIds 更新延迟超过 200ms |
| Canvas ctx.measureText（文字宽度） | SVG getComputedTextLength | 手写字体测量偏差 > 5px |
| TypeScript interface（元素格式） | Zod schema + 运行时校验 | 浏览器发送的选中数据频繁出现格式问题 |
| Skill 级重试（Claude 自主） | 程序级 retriesRemaining | Claude 连续 3+ 次跳过重试步骤 |
| WebSocket element_selected（数据回传） | HTTP POST /api/selection | WS 频繁断开或调试困难 |
| Skill 文本指导（质检流程） | check_quality MCP 工具 | 质检规则稳定、需要程序化执行 |
| 命名快照（安全网） | 环形缓冲区 | 需要自动快照能力 |
| EA 脚本 + fetch()（Obsidian 触发） | Claude Code 终端手动 | EA 脚本无法访问 MCP Server |

---

## 与原始计划的偏差记录

| 计划项 | 原方案 | 实际执行 | 偏差原因 |
|--------|--------|---------|---------|
| 选中检测 | `onSelectionChange` prop | `onChange` + useRef diff | Excalidraw v0.18.0 无此 prop |
| WS 策略 | 删除 broadcast，按需同步 | 保留 broadcast（零开销） | `clients.forEach` 空集不执行，去掉反而增加代码复杂度 |
| HTTP 中间层 | 完全去掉 | 核心 CRUD 去掉，浏览器依赖保留 | screenshot/mermaid/viewport 必须浏览器参与 |
| 合并方式 | 在 index.ts 重建 Express | import server.ts 的 app | 更小改动，零端点遗漏风险 |
