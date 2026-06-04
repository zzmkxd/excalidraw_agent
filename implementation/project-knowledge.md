# mcp_excalidraw 项目知识文档

> 最后更新：2026-06-04
> 
> 目的：让后续 session 快速理解项目结构、各文件职责、以及 Phase 1-2 改造带来的变更。

---

## 一、项目概览

```
vendors/mcp_excalidraw/          ← 实际工作代码（独立 git 仓库，fork 自开源项目）
├── src/
│   ├── index.ts         2447 行 ★ MCP 入口 + 28 工具定义 + handler + Express/WS 启动
│   ├── server.ts        1220 行 ★ Express REST API (30+ 端点) + WS 广播 + 选中缓存
│   ├── types.ts          397 行   所有类型定义 + 3 个共享 Map + 工具函数
│   ├── arrow-utils.ts    102 行   箭头碰撞几何计算（Phase 1 提取）
│   └── utils/
│       └── logger.ts      77 行   日志工具
├── frontend/
│   ├── index.html                 Vite 入口 HTML
│   └── src/
│       ├── App.tsx       1055 行 ★ React 画布 + WS 客户端 + 选中检测（Phase 2）
│       ├── main.tsx        14 行   React 挂载入口
│       └── utils/
│           └── mermaidConverter.ts 49 行 Mermaid 转 Excalidraw 格式
├── skills/excalidraw-skill/      Claude Skill 定义（上游原有）
├── scripts/check-local-bind.mjs  本地绑定检查脚本（上游原有）
├── package.json                  依赖 + 脚本
├── tsconfig.json                 TypeScript 配置
├── vite.config.js                Vite 构建配置
├── Dockerfile / docker-compose   容器化部署
└── README.md                     上游文档
```

**源码总计：5235 行 TypeScript/TSX**（不含编译产物 `dist/`）

---

## 二、核心架构

### 2.1 单进程合并（Phase 1 改造）

原始 mcp_excalidraw 是两个独立进程：
- MCP Server (stdio) → HTTP → Canvas Server (Express + WS)
- 两个进程通过 HTTP POST 同步数据

Phase 1 合并为单进程后：
```
┌──────────────────────────────────────────────┐
│  index.ts (单进程)                            │
│                                              │
│  ┌──────────┐   直接调用    ┌──────────────┐ │
│  │ MCP stdio │ ←──────────→ │ Express + WS │ │
│  │ (28 tools)│  共享 Map    │ (server.ts)  │ │
│  └──────────┘              └──────┬───────┘ │
│       │                           │          │
│       │ shared Map               WebSocket   │
│       ▼                           ▼          │
│  ┌──────────┐              ┌──────────┐     │
│  │ types.ts │              │ 浏览器    │     │
│  │ elements │              │ App.tsx  │     │
│  │ files    │              │ 画布渲染  │     │
│  │ snapshots│              └──────────┘     │
│  └──────────┘                               │
└──────────────────────────────────────────────┘
```

**关键改造点**：
- `index.ts` import `app` from `server.ts`，继承所有 REST 端点无需重建
- `server.ts` 使用 `process.argv[1]` 守卫防止 import 时自动启动
- 5 个 HTTP 函数替换为直接 Map 操作：`createElementLocal` / `updateElementLocal` / `deleteElementLocal` / `batchCreateElementsLocal` / `getElementLocal`
- 箭头工具提取到 `arrow-utils.ts` 避免循环依赖

### 2.2 数据流

```
MCP 工具调用 (Claude)
   │
   ▼
index.ts handler (case 语句)
   │
   ├── 直接读写 elements Map (types.ts)
   ├── broadcast() → WebSocket → 浏览器画布更新
   └── 返回结构化 JSON 给 Claude

浏览器点击元素
   │
   ▼
App.tsx onChange + useRef diff
   │
   ▼
sendSelectionToServer() → WebSocket → index.ts
   │
   ▼
selectionState 缓存 → get_selection MCP 工具 → Claude
```

### 2.3 跨模块共享状态

| 数据 | 所在文件 | 导出方式 | 使用者 |
|------|---------|---------|--------|
| `elements` Map | types.ts | `export const` | index.ts, server.ts, arrow-utils.ts |
| `files` Map | types.ts | `export const` | index.ts, server.ts |
| `snapshots` Map | types.ts | `export const` | index.ts, server.ts |
| `clients` Set | server.ts | `export const` | index.ts (add/delete), server.ts (add/delete) |
| `selectionState` | server.ts | `export const { elements, timestamp }` | index.ts (读取), server.ts (写入) |
| `broadcast()` | server.ts | `export function` | index.ts (5 个 local 函数) |
| `app` | server.ts | `export default` | index.ts (挂载到 httpServer) |

**注意**：`selectionState` 使用 `{ elements: null, timestamp: null }` 共享对象模式，因为 ES module 的 `import { x }` 是只读绑定，不能直接赋值。通过 `.elements = newVal` 可以修改属性。

---

## 三、文件详解

### 3.1 `src/index.ts` (2447 行)

**职责**：MCP Server 入口，工具定义与处理，服务器启动

| 行号范围 | 内容 |
|----------|------|
| 1-46 | Shebang + imports（MCP SDK、zod、crypto、http、ws 等） |
| 48-64 | 环境变量 + `sanitizeFilePath()` 路径穿越防护 |
| 67-83 | Express 配置 + API 类型定义 |
| 88-128 | **5 个本地 CRUD 函数**（核心改造） |
| 131-156 | `SceneState` 类型 + `normalizePoints()` 函数 |
| 158-218 | **Zod Schema 定义**（ElementSchema ~ ResourceSchema） |
| 225-315 | `DIAGRAM_DESIGN_GUIDE` — 注入 LLM 的设计指南（色板/尺寸/布局/反模式） |
| 318-815 | **28 个 MCP 工具定义** (`tools: Tool[]` 数组) |
| 816-830 | MCP Server 实例化 + 能力声明 |
| 833-2313 | **CallToolRequestSchema handler** — 超大型 switch-case，每个工具一个 case 块 |
| 2315-2410 | **`runServer()`** — 创建 httpServer → 挂载 app → 创建 wss → 绑定 WS message handler → listen → 连接 MCP stdio |
| 2411-2447 | `getErrorCode()` + `resolveEntrypointPath()` 工具函数 |

**5 个本地 CRUD 函数（行 88-128）**：
```typescript
createElementLocal(elementData)    → elements.set + broadcast('element_created')
updateElementLocal({id, ...data})  → elements.set + broadcast('element_updated')  
deleteElementLocal(id)             → elements.delete + broadcast('element_deleted')
batchCreateElementsLocal(data[])   → 循环 set + broadcast('elements_batch_created')
getElementLocal(id)                → elements.get (无广播)
```

**28 个 MCP 工具清单**：

| # | 工具名 | 行号 | 类别 | 功能 |
|---|--------|------|------|------|
| 1 | `create_element` | 856 | CRUD | 创建单个元素，箭头用 startElementId/endElementId 绑定 |
| 2 | `update_element` | 908 | CRUD | 更新元素属性 |
| 3 | `delete_element` | 950 | CRUD | 删除元素 |
| 4 | `query_elements` | 971 | CRUD | 按 type/filter/bbox 查询 |
| 5 | `get_resource` | 1010 | CRUD | 获取 scene/library/theme/elements |
| 6 | `group_elements` | 1054 | 布局 | 多元素成组 |
| 7 | `ungroup_elements` | 1090 | 布局 | 解组 |
| 8 | `align_elements` | 1134 | 布局 | 对齐 (left/center/right/top/middle/bottom) |
| 9 | `distribute_elements` | 1205 | 布局 | 均匀分布 (horizontal/vertical) |
| 10 | `lock_elements` | 1257 | 布局 | 锁定防修改 |
| 11 | `unlock_elements` | 1283 | 布局 | 解锁 |
| 12 | `create_from_mermaid` | 1309 | 转换 | Mermaid DSL → Excalidraw 元素 |
| 13 | `batch_create_elements` | 1363 | CRUD | 批量创建，支持箭头绑定 |
| 14 | `get_element` | 1424 | CRUD | 按 ID 获取单个元素 |
| 15 | `clear_canvas` | 1438 | CRUD | 清空画布 |
| 16 | `export_scene` | 1459 | 文件 I/O | 导出 .excalidraw JSON，可选写入文件 |
| 17 | `import_scene` | 1517 | 文件 I/O | 从 .excalidraw JSON 或原始数据导入 |
| 18 | `export_to_image` | 1587 | 导出 | 导出 PNG/SVG，需浏览器打开 |
| 19 | `duplicate_elements` | 1637 | CRUD | 复制元素（带偏移） |
| 20 | `snapshot_scene` | 1684 | 安全网 | 保存命名快照 |
| 21 | `restore_snapshot` | 1708 | 安全网 | 恢复命名快照 |
| 22 | `describe_scene` | 1734 | 感知 | AI 可读的画布描述（元素、连接、布局） |
| 23 | `get_canvas_screenshot` | 1845 | 感知 | 截图返回图片 |
| 24 | `read_diagram_guide` | 1883 | 指南 | 返回 DIAGRAM_DESIGN_GUIDE |
| 25 | `export_to_excalidraw_url` | 1889 | 导出 | 生成 excalidraw.com 分享链接 |
| 26 | `set_viewport` | 2179 | 控制 | 视口控制（缩放/居中/滚动），需浏览器 |
| 27 | `get_selection` | 2212 | **Phase 2** | 获取浏览器选中元素的渲染数据 |
| 28 | `get_element_context` | 2230 | **Phase 2** | 按 ID 获取元素上下文（附近/重叠元素） |

**`runServer()` 结构（行 2315-2410）**：
```
1. 创建 httpServer，挂载 Express app
2. 创建 WebSocketServer (wss)
3. wss.on('connection'):
   - clients.add
   - 发送 initial_elements + sync_status
   - ws.on('message') 处理 element_selected → 更新 selectionState
4. httpServer.listen(3000)
5. 创建 StdioServerTransport → server.connect
```

---

### 3.2 `src/server.ts` (1220 行)

**职责**：Express REST API + WebSocket 广播 + 启动逻辑

| 行号范围 | 内容 |
|----------|------|
| 1-33 | imports（express、ws、path、types、arrow-utils） |
| 35-81 | app 创建 + middleware (CORS, json 10mb, static files/fonts) |
| 60-82 | `clients` Set + `selectionState` 共享对象 + `broadcast()` 函数 |
| 84-87 | `normalizeLineBreakMarkup()` |
| 91-141 | **WS connection handler**：clients.add → 发送 initial/sync → close/error/message 事件（含 Phase 2 `element_selected`） |
| 144-256 | 两个 Zod schema：`CreateElementSchema` + `UpdateElementSchema` |
| 262-269 | `GET /api/selection` ★ Phase 2 调试端点 |
| 271-286 | `GET /api/elements` 获取所有元素 |
| 289-331 | `POST /api/elements` 创建元素 |
| 333-406 | `PUT /api/elements/:id` 更新元素 |
| 408-433 | `DELETE /api/elements/clear` 清空 |
| 435-474 | `DELETE /api/elements/:id` 删除单个 |
| 476-523 | `GET /api/elements/search` 搜索 |
| 525-559 | `GET /api/elements/:id` 获取单个 |
| 561-616 | `POST /api/elements/batch` 批量创建 |
| 618-657 | `POST /api/elements/from-mermaid` Mermaid 转换 |
| 659-742 | `POST /api/elements/sync` 同步（含 goofy arrow routing） |
| 744-749 | `GET /api/files` 文件列表 |
| 751-763 | `POST /api/files` 添加文件 |
| 765-783 | `DELETE /api/files/:id` 删除文件 |
| 785-862 | `POST /api/export/image` 图片导出请求→浏览器 |
| 864-921 | `POST /api/export/image/result` 浏览器返回图片结果 |
| 922-972 | `POST /api/viewport` 视口控制请求→浏览器 |
| 974-1010 | `POST /api/viewport/result` 浏览器返回结果 |
| 1012-1046 | `POST /api/snapshots` 保存快照 |
| 1048-1070 | `GET /api/snapshots` 快照列表 |
| 1071-1095 | `GET /api/snapshots/:name` 获取指定快照 |
| 1097-1106 | `GET /` 前端入口 |
| 1108-1116 | `GET /health` 健康检查 |
| 1118-1130 | `GET /api/sync/status` 同步状态 |
| 1132-1144 | Error middleware |
| 1146-1218 | 启动逻辑：`formatHostForUrl` → `canConnect` → `findExistingLoopbackListener` → `startServer()` |

**注意**：server.ts 的端口检测逻辑 `findExistingLoopbackListener` 会检查 3000 端口是否已被占用，如果占用会复用（避免 double-start）。但 Phase 1 合并后，index.ts 的 runServer 直接创建 httpServer，不会再走到 server.ts 的启动路径（因为有 `process.argv[1]` 守卫）。

---

### 3.3 `src/types.ts` (397 行)

**职责**：所有 TypeScript 类型 + 3 个共享 Map + `generateId()` + `validateElement()` + `normalizeFontFamily()`

| 行号范围 | 内容 |
|----------|------|
| 1-31 | `ExcalidrawElementBase` interface |
| 33-95 | 7 种具体元素类型：`TextElement`, `RectangleElement`, `EllipseElement`, `DiamondElement`, `ArrowElement`, `LineElement`, `FreedrawElement` |
| 88-95 | `ExcalidrawElement` union type |
| 97-107 | `ExcalidrawBoundElement` + `ExcalidrawBinding` |
| 109-121 | `ExcalidrawElementType` + 常量映射 |
| 124-144 | `ServerElement` — 服务端元素（字段比客户端多：createdAt/updatedAt/version/syncTimestamp） |
| 147-168 | API Response 类型 |
| 170-334 | **WebSocket 消息类型**（15 种消息 + Phase 2 新增 6 个 interface） |
| 281-335 | ★ Phase 2 数据结构：`SelectionRenderedInfo`, `SelectionOverlap`, `SelectionNearby`, `SimpleExcalidrawElement`, `ElementSelectedMessage`, `SelectionAckMessage` |
| 337-357 | 3 个共享 Map + `ExcalidrawFile` + `Snapshot` |
| 360-397 | `validateElement()`, `generateId()`, `normalizeFontFamily()` 工具函数 |

---

### 3.4 `src/arrow-utils.ts` (102 行)

**职责**：箭头与形状边缘的几何碰撞计算

| 行号 | 函数 | 功能 |
|------|------|------|
| 3-45 | `computeEdgePoint(el, cx, cy)` | 计算三种形状边缘上的点：diamond（菱形归一化）、ellipse（三角函数）、rectangle（tan 比较法） |
| 48-102 | `resolveArrowBindings(batchElements)` | 遍历箭头元素的 start/end 引用 → 计算边缘点 → 写入 points + x/y（GAP=8px） |

依赖：只 import types.ts 的 `elements` Map 和 `ServerElement` 类型，无循环依赖。

---

### 3.5 `frontend/src/App.tsx` (1055 行)

**职责**：浏览器端 React 画布应用 + WebSocket 客户端 + Phase 2 选中检测

| 行号范围 | 内容 |
|----------|------|
| 1-12 | imports（React, Excalidraw 组件, mermaidConverter） |
| 14-78 | 本地类型定义（ServerElement, WebSocketMessage, ApiResponse, SyncStatus） |
| 81 | `AUTO_SYNC_DEBOUNCE_MS = 1200` |
| 84-95 | `cleanElementForExcalidraw()` — 剔除服务端字段（createdAt/version 等） |
| 98-143 | `validateAndFixBindings()` — 修复 boundElements 引用完整性 |
| 145-155 | `isImageElement()`, `isFreedrawElement()`, `isShapeContainerType()` |
| 157-194 | `recenterBoundShapeTextElements()` — 文本元素跟随容器位移 |
| 196-221 | `normalizeImageElement()` — 图片元素 fileId 映射 |
| 223-249 | `normalizeFreedrawElement()` — 自由绘制坐标偏移修正 |
| 251-281 | `restoreBindings()` — 双向绑定恢复 |
| 283-297 | `convertElementsPreservingImageProps()` — 汇总转换管道 |
| 299-317 | `App` 组件：state + refs 声明（含 Phase 2 `prevSelectedIdsRef`） |
| 319-336 | `applySceneUpdateWithoutAutoSync()` + cleanup effect |
| 338-346 | WebSocket 连接 effect |
| 348-358 | 加载已有元素 effect |
| 360-386 | `loadExistingElements()` — GET /api/elements → 清理 → updateScene |
| 388-428 | `connectWebSocket()` — 创建 WS 连接 + onopen/onmessage/onclose/onerror |
| 430-576 | `handleWebSocketMessage()` — 核心 WS 消息路由（initial_elements / element_created / updated / deleted / batch_created / clear / sync / mermaid / export / viewport / selection_ack） |
| 578-606 | `convertToBackendFormat()` — 前端元素 → 后端格式 |
| 608-654 | `handleMermaidConversion()` + `loadMermaidFiles()` |
| 656-800 | `syncToBackend()` — 场景同步 |
| 801-837 | `scheduleAutoSync()` — 1200ms 防抖自动同步 |
| 839-867 | `clearCanvas()` |
| **869-968** | ★ **Phase 2 选中反馈** |
| 871-877 | `FONT_FAMILY_MAP` (数字编码 → CSS font-family) |
| 879-891 | `checkTextOverflow(el)` — canvas.measureText 检测文字溢出 |
| 893-905 | `findOverlaps(target, all)` — AABB 碰撞检测，severity 三级 |
| 907-927 | `findNearby(target, all, radius=200)` — 距离排序 + 方向，最多 10 个 |
| 929-957 | `enrichSelection(selected, all)` — 映射为 SimpleExcalidrawElement（含 overflow/overlaps/nearbyElements） |
| 959-968 | `sendSelectionToServer(selected, all)` — WS 发送 element_selected |
| 972-1052 | JSX 渲染：Header（状态灯 + 同步按钮 + 清除按钮）+ Canvas 容器 |
| 1027-1040 | Excalidraw `onChange` — autoSync + Phase 2 选中 diff 检测 |

**Phase 2 选中检测流程**：
```
用户点击元素
  → Excalidraw onChange(elements, appState)
  → 提取 selectedElementIds 排序后 join(',')
  → 与 prevSelectedIdsRef 比较
  → 不同则: filter → enrich → sendSelectionToServer → WS → index.ts → selectionState
```

---

### 3.6 其他文件

| 文件 | 行数 | 职责 |
|------|------|------|
| `frontend/src/main.tsx` | 14 | `ReactDOM.createRoot` 挂载 `<App />` |
| `frontend/src/utils/mermaidConverter.ts` | 49 | `convertMermaidToExcalidraw()` + `DEFAULT_MERMAID_CONFIG` |
| `src/utils/logger.ts` | 77 | 带时间戳的 logger（debug/info/warn/error） |
| `frontend/index.html` | - | Vite 入口，加载 Excalidraw 字体 + montserrat |
| `package.json` | - | 脚本：dev/build/start/canvas/build:frontend |
| `tsconfig.json` | - | target ES2020, module NodeNext, strict mode |
| `skills/excalidraw-skill/` | - | Claude 的 SKILL.md + 脚本，定义 Excalidraw 操作工作流 |

---

## 四、关键设计决策（从 alternatives.md 浓缩）

| 决策点 | 选择 | 原因 |
|--------|------|------|
| P1-A 进程合并 | HTTP→直接函数调用 | 消除网络延迟，简化部署 |
| P1-B 箭头工具 | 抽取到独立文件 | 避免 index.ts ↔ server.ts 循环依赖 |
| P1-C HTTP 端点保留 | 全部保留 REST | helper 脚本兼容，单进程开销可忽略 |
| P1-D WS 广播 | 保留 | `clients.forEach` 空 Set 遍历零成本 |
| P2-A 选中检测 | onChange + useRef diff | Excalidraw v0.18 无 onSelectionChange |
| P2-B 渲染计算位置 | 浏览器端 | 只有浏览器有 canvas.measureText 和真实坐标 |
| P2-C 数据通道 | WebSocket | 低延迟推送，已在用不新增协议 |
| P2-D 元素格式 | 精简 (SimpleExcalidrawElement) | 砍掉 seed/versionNonce/index/frameId 等无用字段 |
| P2-E 工具粒度 | 2 个工具 (get_selection + get_element_context) | 分离当前选中 vs 按 ID 查询 |

---

## 五、Phase 改造记录

### Phase 1：基础连通验证 ✅
- 删除 ~110 行 HTTP 调用代码
- 新增 5 个本地 CRUD 函数（~50 行）
- 新增 `arrow-utils.ts`（104 行）
- index.ts → import app from server.ts
- server.ts → 添加 `process.argv[1]` 自动启动守卫
- 编译通过，6 项 CRUD 功能测试通过

### Phase 2：结构化选中反馈 ✅ 代码完成
- types.ts 新增 6 个 interface（~70 行）
- server.ts 新增 selectionState + /api/selection 端点（~20 行）
- index.ts 新增 2 个 MCP 工具 get_selection / get_element_context（~180 行）
- App.tsx 新增 5 个函数 + useRef diff 检测（~130 行）
- **关键修复**：WS message handler 必须在 index.ts 的活跃 wss 上（server.ts 的 wss 未启动）
- **关键修复**：ES module import 只读 → selectionState 共享对象模式

### Phase 3：闭环编辑 + 质检 ⏳ 待实施
- 约 20 行代码（update_element handler sanitize）
- 主要工作量在 SKILL.md 文案

### Phase 4：Obsidian 原生集成 ⏳ 待实施
- LZString 压缩/解压
- export_to_obsidian / import_from_obsidian MCP 工具

---

## 六、当前状态与待办

### 阻塞项
- [ ] **浏览器真实验证 Phase 2**：启动服务器，打开 http://127.0.0.1:3000，点击元素，确认 WS element_selected 消息发出 + /api/selection 返回正确数据

### 启动命令
```bash
cd E:/Learn_zone/Code_zone/learn_git/vendors/mcp_excalidraw
npm run build && node dist/index.js
```

### 验证命令
```bash
# 检查服务器
curl http://127.0.0.1:3000/health
# 检查选中状态
curl http://127.0.0.1:3000/api/selection
# 获取所有元素
curl http://127.0.0.1:3000/api/elements
```

### 回退
```bash
# 单文件
cd E:/Learn_zone/Code_zone/learn_git/vendors/mcp_excalidraw
git checkout -- src/index.ts src/server.ts src/types.ts frontend/src/App.tsx
# 全量
git reset --hard origin/main && git clean -fd
```

---

## 七、排查指南

| 症状 | 检查点 |
|------|--------|
| http://127.0.0.1:3000 拒绝连接 | `netstat -ano \| grep ":3000"` → 无进程则重启；有残留则 `taskkill //F //PID <N>` |
| WS 消息不发送 | App.tsx `sendSelectionToServer` 写 console.log → 检查 `websocketRef.current` 是否为 null |
| get_selection 返回空 | `curl /api/selection` → hasSelection=false 说明浏览器未发 element_selected |
| 编译报错 TS 类型 | 检查 dist/ 是否过期 → `npm run build` 重新编译 |
| EADDRINUSE 端口占用 | `netstat -ano \| grep 3000` → `taskkill //F //PID <N>` |
