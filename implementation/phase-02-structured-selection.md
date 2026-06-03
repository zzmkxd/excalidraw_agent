# Phase 2: 结构化选中反馈

> 用户在画布上点击元素 → 浏览器计算渲染级信息 → 结构化数据回传给 Claude，替代纯截图识别。

## 2.1 目标

- 浏览器端监听 Excalidraw 选中事件，获取选中元素的完整结构化数据
- 设计 `SimpleExcalidrawElement` 类型（精简版元素格式，砍掉无关内部字段）
- 浏览器端计算**渲染级信息**：textOverflow、overlaps、nearbyElements、renderedBounds
- 新增 2 个 MCP 工具：`get_selection` 和 `get_element_context`
- 验证：Claude 调用 `get_selection` 后能准确说出选中元素的 ID、颜色、文字内容、是否需要修复

**产出物**：可用的"点击元素 → Claude 读取精细化上下文 → 返回精准修改建议"最小闭环。

## 2.2 输入与依赖

**前置依赖**：Phase 1 完成（合并后的单一进程正常运行）

**可复用源码参照**：

| 来源 | 文件 | 借鉴内容 |
|------|------|---------|
| tldraw | `templates/agent/client/tools/TargetShapeTool.tsx` | 点击 shape → 获取数据 → 加入上下文的完整交互逻辑 |
| tldraw | `templates/agent/shared/format/FocusedShape.ts` | Zod schema 精简策略：砍掉 version/seed/versionNonce |
| tldraw | `templates/agent/shared/format/convertTldrawShapeToFocusedShape.ts` | shape 对象 → LLM 友好格式的完整转换函数 |
| tldraw | `templates/agent/client/agent/managers/AgentContextManager.ts` | 去重逻辑（同一元素不重复加入上下文）|
| next-ai-draw-io | `lib/utils.ts` 第 498-547 行 | `cellMap` 构建模式：遍历全部元素建 ID→Element 索引 |

**研究文档**：
- [`../02-mcp-architecture-design.md`](../notes/excalidraw-ai-plan/02-mcp-architecture-design.md) 第五节"结构化选中反馈替代截图"
- [`../06-source-code-patterns.md`](../notes/excalidraw-ai-plan/06-source-code-patterns.md) 第 11.4-11.5 节（TargetShapeTool 和 FocusedShape）

## 2.3 设计思路

**问题**：Phase 1 保留了 `describe_scene`（服务端文本描述）和 `get_canvas_screenshot`（浏览器 PNG）。但 `describe_scene` 只返回服务端数据（x/y/w/h/text/color），没有渲染信息；`get_canvas_screenshot` 依赖 Claude 视觉能力去"看"问题，不够精确。

**方案**：浏览器端在用户点击/选中元素时，**主动计算**渲染级信息（文字溢出检测、重叠检测、邻近元素距离），并通过 WebSocket 或 HTTP 回传给 Server，由 Server 缓存在 `lastSelection`，Claude 通过 `get_selection` MCP 工具获取。

**核心数据结构** — `SimpleExcalidrawElement`（参照 FocusedShape 的精简策略）：

```typescript
interface SimpleExcalidrawElement {
  id: string                       // 原始 id
  type: 'rectangle' | 'ellipse' | 'diamond' | 'arrow' | 'text' | 'line'
  x: number; y: number
  width: number; height: number
  text?: string                    // 形状标签文字
  // 样式
  strokeColor: string; backgroundColor: string
  strokeWidth: number; strokeStyle: string
  fillStyle: string; roughness: number; opacity: number
  // 关系
  boundElementIds: string[]        // 关联的箭头/文本 id
  groupIds: string[]
  locked: boolean
  // 渲染级信息（浏览器端计算！）
  renderedBounds: { x: number; y: number; width: number; height: number }
  textOverflow: boolean
  textRenderedWidth: number
  overlaps: { elementId: string; area: number; severity: 'minor' | 'moderate' | 'severe' }[]
  nearbyElements: { elementId: string; type: string; distance: number; direction: string }[]
}
```

**砍掉的字段**（和 FocusedShape 一样）：version、seed、versionNonce、index、frameId、updated、link、isDeleted。

## 2.4 实现步骤

### 2.4.1 浏览器端：监听 Excalidraw 选中事件

- **主要方案**：`onChange` + `useRef` diff。Excalidraw v0.18.0 **没有 `onSelectionChange` 这个 prop**（实施前假设有，Phase 1 实施后确认不存在）。替代方案：在已有 `onChange` 回调中读取 `appState.selectedElementIds`，用 `useRef` 存上次值做浅比较，只在选中变化时触发后续处理。`selectedElementIds` 是 `{[id: string]: true}`，比对开销 O(选中数)，**不需要 debounce**（单次比对 < 0.1ms）。
- **具体切入点**：`frontend/src/App.tsx` 第 922 行已有 `<Excalidraw onChange={() => { scheduleAutoSync() }}>`，将 `onChange` 扩展为接收 `(elements, appState)` 参数，在其中调用选中 diff 逻辑
- **参照**：tldraw `TargetShapeTool.tsx` 第 38-46 行 `onPointerMove`（hover 高亮）+ 第 48-53 行 `onPointerDown`（点击获取 shape）
- **代码**：

```typescript
// App.tsx 中新增
const handleExcalidrawChange = (elements: ExcalidrawElement[], appState: AppState) => {
  const selectedIds = Object.keys(appState.selectedElementIds)
  if (selectedIds.length === 1) {
    const selectedElement = elements.find(e => e.id === selectedIds[0])
    if (selectedElement) {
      const enriched = enrichSelection(selectedElement, elements)
      // 通过 WS 发给 Server（使用 App.tsx 中已有的 websocketRef）
      websocketRef.current?.send(JSON.stringify({ type: 'element_selected', elements: enriched }))
    }
  }
}
```

- **产出**：浏览器在用户点击元素时 → WS 发送选中数据
- **日志**：记录选中的事件触发频率（是否需要 debounce 避免高频发送）

### 2.4.2 设计 `SimpleExcalidrawElement` 类型

- **操作**：新建 `src/selection-types.ts` 或在 `src/types.ts` 中追加，定义 TypeScript 接口 `SimpleExcalidrawElement`（如 §2.3 所示）
- **参照**：tldraw `FocusedShape.ts` 中 `FocusedGeoShape` 的 Zod schema，剥离思路一致
- **产出**：类型文件
- **日志**：记录类型定义

### 2.4.3 浏览器端：计算渲染级信息

- **操作**：实现 `enrichSelection(element, allElements)` 函数

**textOverflow 计算**：

```typescript
function checkTextOverflow(element: ExcalidrawElement): { overflow: boolean; renderedWidth: number } {
  if (!element.text) return { overflow: false, renderedWidth: 0 }
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  ctx.font = `${element.fontSize || 16}px Virgil`  // 默认字体；Excalidraw 的 fontFamily 是数字编码（1=Virgil, 2=Helvetica, 3=Cascadia, 4=Assistant），实施时需做数字→字体名映射
  const renderedWidth = ctx.measureText(element.text).width
  const containerWidth = (element.width || 0) - 20  // 减去 padding
  return { overflow: renderedWidth > containerWidth, renderedWidth }
}
```

**overlaps 碰撞检测**（简化的 AABB 检测）：

```typescript
function findOverlaps(target: ExcalidrawElement, all: ExcalidrawElement[]) {
  return all
    .filter(e => e.id !== target.id && e.type !== 'text') // 排除自身和文本
    .map(e => {
      const overlapX = Math.max(0, Math.min(target.x + target.width, e.x + e.width) - Math.max(target.x, e.x))
      const overlapY = Math.max(0, Math.min(target.y + target.height, e.y + e.height) - Math.max(target.y, e.y))
      const area = overlapX * overlapY
      if (area <= 0) return null
      return { elementId: e.id, area, severity: area > 5000 ? 'severe' : area > 1000 ? 'moderate' : 'minor' }
    })
    .filter(Boolean)
}
```

**nearbyElements 计算**：

```typescript
function findNearby(target: ExcalidrawElement, all: ExcalidrawElement[], radius: number = 200) {
  const centerX = target.x + (target.width || 0) / 2
  const centerY = target.y + (target.height || 0) / 2
  return all
    .filter(e => e.id !== target.id)
    .map(e => {
      const eCenterX = e.x + (e.width || 0) / 2
      const eCenterY = e.y + (e.height || 0) / 2
      const dist = Math.sqrt((centerX - eCenterX) ** 2 + (centerY - eCenterY) ** 2)
      if (dist > radius) return null
      const angle = Math.atan2(eCenterY - centerY, eCenterX - centerX) * 180 / Math.PI
      const direction = angle > 45 && angle <= 135 ? 'bottom' : angle > -135 && angle <= -45 ? 'top' : angle > 135 || angle <= -135 ? 'left' : 'right'
      return { elementId: e.id, type: e.type, distance: Math.round(dist), direction }
    })
    .filter(Boolean)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 10)
}
```

- **参照**：tldraw `getSimpleBounds()` 函数（`convertTldrawShapeToFocusedShape.ts` 第 258-298 行）的边界计算逻辑
- **产出**：浏览器端的 `enrichSelection` 函数
- **日志**：记录每个计算的性能开销（在大画布上是否卡顿）

### 2.4.4 新增 WebSocket 消息类型 `element_selected`

- **操作**（当前 WS 仅有 Server→Browser 方向的 `broadcast`，Browser→Server 的消息接收需要新增）：
  1. 在 `src/types.ts` 中新增 `'element_selected'` 到 `WebSocketMessageType` 联合类型
  2. 在 `src/server.ts` 中新增变量 `let lastSelection: SimpleExcalidrawElement[] | null = null`
  3. **新增** WS `message` 事件监听（当前 server.ts 中仅有 `connection`/`close`/`error`，无 `message`）：收到 `element_selected` → 更新 `lastSelection`
- **参照**：mcp_excalidraw 已有的 WS 消息模式（`ElementCreatedMessage`、`ElementUpdatedMessage` 等）
- **产出**：Server 端维护的选中状态

### 2.4.5 新增 MCP 工具 `get_selection`

- **操作**：在 `src/index.ts` 的 `tools` 数组中新增工具定义：

```typescript
{
  name: 'get_selection',
  description: 'Get the currently selected element with full rendered context. Includes text overflow detection, overlap analysis, nearby elements, and rendered bounds computed by the browser. Use this to understand exactly what element the user clicked on before proposing modifications.',
  inputSchema: {
    type: 'object',
    properties: {
      includeContext: { type: 'boolean', description: 'Include overlap analysis and nearby elements (default: true)' }
    }
  }
}
```

- **操作**：在 switch-case 中新增处理逻辑 — 读取 `lastSelection`（从 `server.ts` export），返回 JSON
- **参照**：tldraw `ContextItemsPartUtil.ts` — 选中上下文作为 Part 返回的模式
- **产出**：可用的 `get_selection` MCP 工具

### 2.4.6 新增 MCP 工具 `get_element_context(id, radius)`

- **操作**：新增工具定义：

```typescript
{
  name: 'get_element_context',
  description: 'Get detailed context for a specific element by ID: rendered bounds, nearby elements, arrow routing, and overlap detection. More precise than screenshot analysis. Use this to investigate a specific element without selecting it.',
  inputSchema: {
    type: 'object',
    properties: {
      id: { type: 'string', description: 'Element ID to investigate' },
      radius: { type: 'number', description: 'Search radius in pixels for nearby elements (default: 200)' }
    },
    required: ['id']
  }
}
```

- **操作**：处理逻辑 — `elements.get(id)` → 返回元素数据 + `describe_scene` 的局部版本（只包含该元素周围半径范围内的元素）
- **产出**：可用的 `get_element_context` MCP 工具

### 2.4.7 验证

- **操作**：
  1. `npm run build` → 无编译错误
  2. 启动服务 + 打开浏览器 → 创建几个元素 → 点击其中一个
  3. MCP Inspector 调用 `get_selection` → 验证返回了选中元素的完整结构化数据
  4. MCP Inspector 调用 `get_element_context(id="xxx", radius=200)` → 验证返回了邻近元素列表
  5. 在 Claude Code 中配置 MCP → 创建元素 → 选中一个 → Claude 调用 `get_selection` → 验证 Claude 能准确描述该元素的属性

- **产出**：通过的验证日志
- **日志**：记录验证结果

## 2.5 错误与回退

| 步骤 | 可能失败 | 检测方式 | 补救措施 |
|------|---------|---------|---------|
| 2.4.1 | `onChange` 回调在高频操作（拖拽）时触发过于频繁 | WS 消息过多 | 使用 `useRef` 存上次 `selectedElementIds`，仅当 ID 集合变化时才发送 WS 消息（无需 debounce，浅比较 O(n) 开销可忽略） |
| 2.4.3 | `ctx.measureText` 字体不匹配导致宽度不准 | 手动验证：创建已知文字的元素，对比测量值 | 动态获取 Excalidraw 当前使用的 `fontFamily` 值再设置 canvas font |
| 2.4.3 | 大画布（>100 元素）碰撞检测 O(n²) 卡顿 | 选中元素时页面卡顿 | 使用空间索引（简单网格划分）优化到 O(n*k) |
| 2.4.4 | WebSocket 连接断开导致选中数据丢失 | Server 端的 `lastSelection` 为 null | 新增 HTTP POST `/api/selection` 端点作为 fallback |
| 2.4.5 | `get_selection` 返回空（用户未选中任何元素）| Claude 收到 `null` | 返回有意义的错误消息："No element currently selected. Please click on an element in the canvas first." |
| 2.4.6 | `get_element_context` 指定 ID 不存在 | `elements.get(id)` 返回 undefined | 返回错误："Element with ID xxx not found. Use describe_scene to see available elements." |

**回退策略**：
- **L1 单步**：`git checkout -- src/index.ts src/types.ts src/server.ts`
- **L2 阶段**：回到 Phase 1 完成后的 commit
- **L3 完全重置**：`cd vendors/mcp_excalidraw && git reset --hard origin/main && git clean -fd`

## 2.6 验证标准

1. `get_selection` 在无选中时返回明确错误（非 null/null）
2. `get_selection` 有选中时返回包含 textOverflow + overlaps + nearbyElements
3. `get_element_context(id)` 返回指定 id 元素及其周围上下文
4. 浏览器端选中不同元素，`get_selection` 返回不同数据
5. 文字溢出检测准确：创建一个 width=80 文字="This is a very long label text" 的矩形，textOverflow = true
6. Claude 能基于 `get_selection` 的输出给出具体修改建议（不需要依赖截图）
