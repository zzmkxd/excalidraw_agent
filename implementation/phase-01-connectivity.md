# Phase 1: 基础连通验证

> 合并 mcp_excalidraw 双进程为单一进程，去掉 HTTP 中间层（核心 CRUD），保留 WebSocket 实时广播。

## 1.1 目标

- 克隆并跑通 mcp_excalidraw 原始版本
- 将 MCP Server（`index.ts`，stdio）和 Canvas Server（`server.ts`，Express+WS）合并为**单一 Node.js 进程**
- 原 MCP Server 通过 HTTP 调用 Canvas Server 的 5 个操作链路（create/update/delete/batch_create/get）改为**进程内函数调用**
- 保留 REST 端点给 helper 脚本使用（`export/import/clear`），主链路不经过 HTTP
- WebSocket 广播保留（`clients.forEach` 在无客户端时零开销），提供实时画布预览
- 验证：`batch_create_elements` → `get_element` → `update_element` → `describe_scene` → `get_canvas_screenshot` 全链路正常

**产出物**：一个运行在本地端口 3000 的单一 Node 进程，同时通过 stdio 暴露 MCP 工具协议。

## 1.2 输入与依赖

**前置依赖**：无（Phase 1 是起点）

**外部仓库**：
- 工作目录：`E:\Learn_zone\Code_zone\learn_git\vendors\mcp_excalidraw\`（从 zip 解压）

**可复用源码参照**（行号为修改前原始版本，实施后因代码提取会有偏移）：
- `src/index.ts` 第 71-138 行 — `syncToCanvas()` 函数，HTTP POST/PUT/DELETE 到 Express（已删除）
- `src/index.ts` 第 877-1450 行 — MCP 工具 switch-case 处理逻辑
- `src/server.ts` 第 81-112 行 — WebSocket `connection` 事件（使用第 60 行定义的 `broadcast()` 函数）
- `src/server.ts` 第 249-689 行 — REST API 路由（创建/更新/删除/批处理/搜索/获取）
- `src/types.ts` 第 286 行 — `export const elements = new Map<string, ServerElement>()`

**研究文档**：
- [`../02-mcp-architecture-design.md`](../notes/excalidraw-ai-plan/02-mcp-architecture-design.md) 第三节"现有三层架构"和第四节"简化方案讨论"
- [`../02-mcp-architecture-design.md`](../notes/excalidraw-ai-plan/02-mcp-architecture-design.md) 第三节"mcp_excalidraw 架构剖析"（架构概览）

## 1.3 设计思路

**问题**：mcp_excalidraw 的 MCP Server 和 Canvas Server 是两个独立的进程（一个 stdio，一个监听端口 3000），它们之间通过 HTTP REST 通信。这引入了不必要的网络开销和进程管理复杂度。

**方案**：合并为单一进程。MCP 工具直接操作内存中的 `elements` Map（原本在 `server.ts` 中，导出给 `index.ts` 直接 import），不再走 HTTP。

**为什么不做**（规避）：
- 不砍掉 Express 静态文件服务（浏览器需要加载前端 HTML/JS）
- 不砍掉 REST 端点（helper 脚本依赖 `/api/elements` 做 export/import）
- 不砍掉 WebSocket（截图和导出仍需要浏览器参与）

**改动范围**：3 个文件（新建 `src/arrow-utils.ts` +104 行，修改 `src/index.ts` +234/-252 行，修改 `src/server.ts` export 2 项 + 删除 ~113 行 inline 函数）。

## 1.4 实现步骤

### 1.4.1 克隆、安装、跑通原始版本

- **操作**：
  1. 从 `E:\Learn_zone\Code_zone\learn_git\vendors\mcp_excalidraw\` 复制一份到工作目录
  2. `npm ci && npm run build`
  3. Terminal 1：`PORT=3000 npm run canvas`
  4. 打开 `http://127.0.0.1:3000`，确认画布正常加载
  5. Terminal 2：`EXPRESS_SERVER_URL=http://127.0.0.1:3000 node dist/index.js`
  6. 用 MCP Inspector 测试 `batch_create_elements` 创建一个矩形
- **参照**：README.md 的 "Quick Start (Local)" 节
- **产出**：可运行的原始 mcp_excalidraw
- **日志**：记录 npm install 的依赖版本号

### 1.4.2 分析 HTTP 调用链，标记所有需要改的点

- **操作**：在 `src/index.ts` 中搜索 `syncToCanvas`、`fetch(`、`createElementOnCanvas`、`updateElementOnCanvas`、`deleteElementOnCanvas`、`batchCreateElementsOnCanvas`、`getElementFromCanvas`
- **参照**：`src/index.ts` 第 71-183 行的 6 个辅助函数
- **产出**：一个清单，标出哪些是"写操作"(需要改) 以及哪些是"读/导出操作"(保留 HTTP)：

| 函数 | 行号 | 操作 | 是否改为内部调用 |
|------|------|------|-----------------|
| `syncToCanvas('create', ...)` | 82-88 | HTTP POST | ✅ 改为直接 `elements.set()` |
| `syncToCanvas('update', ...)` | 90-97 | HTTP PUT | ✅ 改为直接 `elements.set()` |
| `syncToCanvas('delete', ...)` | 99-103 | HTTP DELETE | ✅ 改为直接 `elements.delete()` |
| `syncToCanvas('batch_create', ...)` | 105-112 | HTTP POST batch | ✅ 改为循环 `elements.set()` |
| `getElementFromCanvas(id)` | 165-183 | HTTP GET | ✅ 改为直接 `elements.get()`（getElementLocal） |
| `export_scene` 中的 fetch | 1494 | HTTP GET elements | ❌ 保留 HTTP |
| `get_canvas_screenshot` 中的 fetch | 1880 | HTTP POST export/image | ❌ 保留 HTTP |
| `describe_scene` 中的 fetch | 1765 | HTTP GET elements | ❌ 保留 HTTP |

- **日志**：记录清单

### 1.4.3 将写操作改为进程内直接调用

- **依赖链实测**（合并后验证）：
  ```
  types.ts (纯数据，零依赖) ← 导出 elements / files / snapshots
     ↑              ↑              ↑
     │              │              │
  arrow-utils.ts  server.ts    index.ts
  (import from     (import from   (import from types.ts,
   types.ts)       types.ts +     server.ts,
                   arrow-utils)   arrow-utils.ts)
  ```
  合并前：`index.ts` 和 `server.ts` 各自只 import from `types.ts`，互不 import，**零循环依赖**。
  合并后：`index.ts` 新增 `import app, { clients, broadcast } from './server.js'`。server.ts 不 import index.ts，仍无循环。`arrow-utils.ts` 只依赖 `types.ts`，是最内层模块。

- **合并的真实障碍**：`resolveArrowBindings` 在 `server.ts` 第 571 行定义，但 `server.ts` 只 `export default app`，没有 export 这个函数。

- **精确操作**：
  1. **提取箭头工具函数**：新建 `src/arrow-utils.ts`，把 `resolveArrowBindings`（L571-632）和它依赖的 `computeEdgePoint`（L518-568）从 `server.ts` 提取到此文件并 export
  2. `server.ts` 和 `index.ts` 都从 `arrow-utils.ts` import
  3. `index.ts` 顶部新增 `import { elements } from './types.js'`（该 Map 已在 types.ts 中定义）
  4. 修改 `syncToCanvas` 函数：对于 create/update/delete/batch_create 的 4 个 case，不再发 HTTP，改为直接操作 `elements` Map
  5. batch_create 路径中调用 `resolveArrowBindings(createdElements)`

- **代码**（实际实现与以下结构一致）：

```typescript
// src/index.ts 顶部新增
import { elements } from './types.js'
import { resolveArrowBindings } from './arrow-utils.js'
import app, { clients, broadcast } from './server.js'

// 删除了 syncToCanvas + 5 个 HTTP helper 函数（~110 行）
// 替换为 5 个直接 Map 操作函数：

function createElementLocal(elementData: ServerElement): ServerElement {
  const id = elementData.id || generateId();
  const element: ServerElement = { ...elementData, id };
  elements.set(id, element);
  broadcast({ type: 'element_created', element });
  return element;
}

function updateElementLocal(elementData: Partial<ServerElement> & { id: string }): ServerElement | null {
  const { id, ...updates } = elementData;
  const existing = elements.get(id);
  if (!existing) return null;
  const updated: ServerElement = { ...existing, ...updates, id };
  elements.set(id, updated);
  broadcast({ type: 'element_updated', element: updated });
  return updated;
}

function deleteElementLocal(id: string): boolean {
  const existed = elements.delete(id);
  if (existed) broadcast({ type: 'element_deleted', elementId: id });
  return existed;
}

function batchCreateElementsLocal(elementsData: ServerElement[]): ServerElement[] {
  const created: ServerElement[] = [];
  for (const data of elementsData) {
    const id = data.id || generateId();
    const element: ServerElement = { ...data, id };
    elements.set(id, element);
    created.push(element);
  }
  broadcast({ type: 'elements_batch_created', elements: created });
  return created;
}

function getElementLocal(id: string): ServerElement | null {
  return elements.get(id) || null;
}
```

- **参照**：
  - `src/server.ts` 第 518-568 行（`computeEdgePoint` 函数 — 将被提取）
  - `src/server.ts` 第 571-632 行（`resolveArrowBindings` 函数 — 将被提取）
  - `src/server.ts` 第 249-282 行（create 端点逻辑）、第 293-365 行（update 端点）、第 395-433 行（delete 端点）、第 635-689 行（batch 端点）
  - `src/types.ts` 第 286 行 — `export const elements = new Map<string, ServerElement>()`
- **产出**：`src/arrow-utils.ts`（新文件）+ 修改后的 `src/index.ts` + 修改后的 `src/server.ts`
- **日志**：记录提取的函数、删除的 HTTP 调用

### 1.4.4 WebSocket 策略：保留广播（零开销 no-op）

- **操作**：原计划在此步骤删除 create/update/delete 端点中的 `broadcast()` 调用并新增 `syncToBrowser()` 函数。**实际未执行**。
- **放弃原因**：`clients.forEach()` 在无客户端时为零次迭代（零 CPU、零网络开销）。既然无代价，去掉广播反而：
  1. 失去实时画布预览（浏览器连接时可看到 AI 操作）
  2. 增加代码复杂度（截图/导出流程需要额外维护 syncToBrowser 逻辑）
  3. 调试不便（每次改完元素需手动刷新浏览器才能看到效果）
- **结论**：保留所有 `broadcast()` 调用，不新增 `syncToBrowser()`。
- **参照**：`src/server.ts` 当前所有端点中 broadcast 均保留（L278/L353/L374/L421/L562/L596 等）
- **产出**：无代码改动（本步骤跳过）
- **日志**：无

### 1.4.5 验证全链路

- **操作**：
  1. `npm run build` — 确认 TypeScript 无编译错误
  2. 启动合并后的进程
  3. 用 MCP Inspector 依次调用：
     ```
     batch_create_elements → 创建 2 个矩形 + 1 条箭头
     get_element(id=第一个矩形) → 确认返回正确
     update_element(id=第一个矩形, text="已修改") → 修改文本
     describe_scene → 确认输出包含修改后的文字
     get_canvas_screenshot → 确认浏览器画布显示正确
     ```
  4. 用 curl 测试保留的 REST 端点：`curl http://127.0.0.1:3000/api/elements`

- **产出**：验证通过的日志/截图
- **日志**：记录测试结果

## 1.5 错误与回退

| 步骤 | 可能失败 | 检测方式 | 补救措施 |
|------|---------|---------|---------|
| 1.4.1 | npm ci 依赖安装失败 | 控制台报错 | 检查 Node 版本（≥18），用 `--legacy-peer-deps` 重试 |
| 1.4.1 | 画布页面白屏 | 浏览器 F12 Console | 检查 `dist/frontend/index.html` 存在，`npm run build` 重新构建 |
| 1.4.2 | HTTP 调用链分析遗漏 | 后续步骤运行时发现还有 HTTP 调用 | 在 `index.ts` 中全局搜索 `fetch(` 逐行确认 |
| 1.4.3 | `computeEdgePoint` 提取后编译报错（原文件中的闭包变量引用） | TypeScript 编译报错 | 检查 `computeEdgePoint` 是否引用了 server.ts 中的模块级变量（如 `elements` Map）— 确实引用了，需要将其作为参数传入或直接从 `types.ts` import |
| 1.4.3 | `elements.set()` 后浏览器不同步 | 浏览器画布看不到新元素 | broadcast 实时推送确保浏览器同步；若无浏览器连接则无需同步 |
| 1.4.4 | 截图时浏览器状态是旧的 | 截图显示空白或旧状态 | broadcast 已实时同步；截图请求时浏览器状态即为最新 |
| 1.4.5 | `tsc --noEmit` 新增编译错误 | CI 输出 | `git diff` 查看改动，对照 `tsc` 错误逐一修复 |

**回退策略**：
- **L1 单步**：`git checkout -- src/index.ts` 恢复单文件
- **L2 阶段**：`git reset --hard <Phase 1 开始前的 commit>`
- **L3 完全重置**：`cd vendors/mcp_excalidraw && git reset --hard origin/main && git clean -fd`

## 1.6 验证标准

1. TypeScript 编译：`npm run build` 零错误
2. MCP 工具可用：MCP Inspector `tools/list` 返回 26 个工具
3. `batch_create_elements` 创建 3 个元素（2 矩形 + 1 箭头），不带 `EXPRESS_SERVER_URL` 环境变量仍能成功
4. `get_element` 按 ID 返回正确的元素
5. `update_element` 修改后 `describe_scene` 反映新值
6. `get_canvas_screenshot` 返回非空 PNG（需浏览器打开）
7. REST `/api/elements` 端点仍可通过 curl 访问
