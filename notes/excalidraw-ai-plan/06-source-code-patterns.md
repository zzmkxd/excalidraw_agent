
## 十一、源码级可复用实现分析

### 11.1 next-ai-draw-io: `edit_diagram` 的三操作模型

**文件**：`lib/utils.ts` 第 498-730 行 `applyDiagramOperations(xmlContent, operations)`

这是我们 MCP 工具 `update_element` 最直接的参照。核心逻辑：

```
1. DOMParser 解析 XML → DOM tree
2. querySelectorAll("mxCell") → 建 cellMap (id → Element)
3. 遍历 operations 数组：
   ├── update: 查 cellMap.get(op.cell_id) → 不存在返回 error → 
   │          解析 new_xml → 校验 ID 一致 → importNode → replaceChild
   ├── add:    检查 ID 是否已存在 → 解析 new_xml → importNode → appendChild
   └── delete: 保护 root cell (id="0"/"1") → collectDescendants 递归 → 
               查找引用边 (source/target) → 级联删除全部
4. XMLSerializer 序列化回字符串
```

**可直接迁移到我们的 MCP 工具**：

```typescript
// Excalidraw 版 update_element 应该这样做（参照 edit_diagram 的设计）：
{
  id: "elem-abc123",           // 精确 ID 定位（等同于 cell_id）
  operation: "update",         // update / add / delete
  properties: {                // 等同于 new_xml，但要改成 JSON 属性集
    x: 120, y: 80,
    width: 200, height: 100,
    strokeColor: "#1971c2"
  }
}
```

**关键设计原则**：
- ID 存在性验证（不存在返回错误而不是忽略）
- 更新前后的 ID 一致性校验
- 操作结果返回 `{ result, errors[] }` 而不是抛异常（允许部分成功）

---

### 11.2 next-ai-draw-io: 工具处理器中的错误恢复流

**文件**：`hooks/use-diagram-tool-handlers.ts` 第 376-491 行 `handleEditDiagram`

```typescript
// 错误恢复的三层策略：
1. 操作执行错误 → 返回 cell_id + error message + 当前 XML
   → LLM 看 XML 找到正确的 ID → 重试
2. XML 合法性错误 → 返回 validationError + 当前 XML
   → LLM 修复 XML 结构问题 → 重试
3. 最终失败 → 提示 LLM "用 display_diagram 全量重新生成"
```

**借鉴**：我们的 `update_element` 失败后，应该返回元素当前状态 + 错误原因 + 周围元素信息，让 Claude 有足够上下文来修正。

---

### 11.3 next-ai-draw-io: VLM 校验闭环

**文件**：`hooks/use-diagram-tool-handlers.ts` 第 212-356 行

```typescript
//  display_diagram 成功 → 截图 → VLM 校验
if (enableVlmValidation && captureValidationPng && validateDiagram) {
    await new Promise(resolve => setTimeout(resolve, 100))
    const png = await captureValidationPng()      // 1. 截图
    const result = await validateDiagram(png)      // 2. 发给 VLM
    if (!result.valid && retryCount < 3) {
        addToolOutput({ state: "output-error",    // 3. 不通过 → 反馈给 LLM
            errorText: formatValidationFeedback(result) })
        retryCount++                                // 4. 重试（最多 3 次）
    }
}
```

**借鉴**：我们的 Quality Checklist 应该自动化——截图 → Claude 逐项检查 → 发现问题 → 自动调用 `update_element` 修复 → 再次截图验证。最多 3 轮。

---

### 11.4 tldraw: TargetShapeTool 的"点击 → 上下文"实现

**文件**：`templates/agent/client/tools/TargetShapeTool.tsx`

```typescript
// TargetShapeTool 是一个 StateNode，三个子状态：
idle → pointing → dragging
  │        │          │
  │  onPointerUp:      │           onPointerUp:
  │  editor.getShape   │           shapes ≤ 3 → 逐个添加
  │  AtPoint()         │           shapes > 3 → 批量添加
  │  → shape           │           agent.context.add({
  │                    │             type: 'shape',
  │  onPointerMove:    │             shape: convertTldrawShapeToFocusedShape(shape),
  │  setHintingShapes  │             source: 'user'
  │  (hover 高亮)      │           })
  │                    │
  onPointerDown → pointing  onPointerMove(拖拽) → dragging
```

**关键点**：
- `editor.getShapeAtPoint()` 判断用户点击了哪个 shape（不需要遍历全部）
- `convertTldrawShapeToFocusedShape()` 把内部 shape 对象转成 LLM 友好的精简格式
- `agent.context.add()` 去重 + 追加到上下文列表
- 结果会自动出现在下一次 prompt 的 `contextItems` 里

**借鉴**：我们的浏览器端应该实现类似逻辑：
1. 监听 Excalidraw 的 selection 变化事件
2. 获取选中元素的完整数据 → 转成精简格式 → POST/PUT 给 MCP Server
3. 去重（同一个元素不反复添加）

---

### 11.5 tldraw: FocusedShape 的 LLM 序列化设计

**文件**：`templates/agent/shared/format/FocusedShape.ts`、`convertTldrawShapeToFocusedShape.ts`

```typescript
// FocusedShape 是 tldraw shape 的 LLM 版，只保留 AI 需要的字段：
FocusedGeoShape = {
    _type: 'rectangle' | 'ellipse' | 'diamond' | ...,
    shapeId: SimpleShapeId,    // 去掉 "shape:" 前缀
    x, y, w, h,               // 位置尺寸
    color, fill,               // 颜色
    text, textAlign,           // 文本
    note                       // 备注
}
// 砍掉的：version, seed, versionNonce, boundElements, index, frameId, ...
```

**借鉴**：我们为 Excalidraw 设计 `SimpleExcalidrawElement`：

```typescript
// 发给 Claude 的精简版：
SimpleExcalidrawElement = {
    id: string,                // 去掉前缀，只保留简短 ID
    type: 'rectangle' | 'ellipse' | 'diamond' | 'arrow' | 'text' | 'line',
    x, y, width, height,
    text?: string,
    strokeColor, backgroundColor, fillStyle,
    strokeWidth, strokeStyle, roughness, opacity,
    boundElementIds: string[],   // 关联元素 ID 列表
    groupIds: string[],
    locked: boolean,
    // 渲染级信息（浏览器端计算）：
    textOverflow?: boolean,
    renderedWidth?: number,
    overlaps?: { elementId: string, area: number }[]
}
```

---

### 11.6 tldraw: PromptPartUtil 的注册制 + 优先级

**文件**：`templates/agent/client/parts/PromptPartUtil.ts`

```typescript
const registry = new Map<string, PromptPartUtilConstructor>()

registerPromptPartUtil(class extends PromptPartUtil<ContextItemsPart> {
    static override type = 'contextItems'
    override getPart(request, helpers) {
        return { type: 'contextItems', items: request.contextItems }
    }
})
// 每个 Part 都是独立的类，自动注册 → agent.preparePrompt() 遍历组装
```

**Part 优先级**（`templates/agent/shared/schema/PromptPartDefinitions.ts` 中的 `priority` 字段）：

| Part | Priority | 内容 |
|------|----------|------|
| chatHistory | -Infinity | 聊天历史（最早）|
| screenshot | -40 | Base64 JPEG 画布截图 |
| contextItems | -55 | 用户选中的 shape 数据 |
| selectedShapes | -55 | 当前选中的 shape ID |
| userActionHistory | -40 | 用户最近的编辑操作 |
| todoList | 10 | 待办事项 |
| messages | Infinity | 用户输入（最后）|

**借鉴**：我们的 `describe_scene` 增强版应该用 Part 组合：
- `SceneStructurePart`（优先级 -60）：元素清单 + 连线关系
- `SelectionContextPart`（优先级 -55）：用户选中的元素详细数据
- `QualityIssuesPart`（优先级 -40）：质检发现的问题列表
- `CanvasScreenshotPart`（优先级 -30）：PNG 截图

Claude 收到的是按优先级拼接好的完整上下文。

---

### 11.7 tldraw: sanitize → apply 的安全模式

**来源**：`UpdateActionUtil.ts` 的 `sanitizeAction` + `applyAction`

```typescript
// Phase 1: sanitize — 验证 + 修复 LLM 输出
sanitizeAction(action, helpers) {
    ensureShapeIdExists(action.shapeId)       // ID 不存在 → 拒绝
    ensureValueIsNumber(action.x)             // 非数字 → 拒绝
    helpers.roundShape(action)                // 坐标取整（简化给 LLM）
    helpers.applyOffsetToShape(action)        // 坐标转为相对原点
    return action  // 或 null 表示拒绝
}

// Phase 2: apply — 应用到 canvas
applyAction(action, helpers) {
    helpers.removeOffsetFromShape(action)     // 坐标转回画布绝对坐标
    const existing = editor.getShape(shapeId) // 获取现有 shape
    const result = convertFocusedShapeToTldrawShape(editor, focused, {
        defaultShape: existing                // 用现有 shape 作为默认值
    })
    editor.updateShape(result.shape)          // 只改 LLM 指定的字段
}
```

**关键设计**：`defaultShape` 参数让 LLM 只需要传**要改的字段**，其余字段用现有 shape 的值填充。这和我们 `update_element(id, {width: 200})` 只改一个属性的设计一致。

---

### 11.8 next-ai-draw-io: 版本快照 + 回滚

**文件**：`contexts/diagram-context.tsx`

```typescript
const [diagramHistory, setDiagramHistory] = useState<
    { svg: string; xml: string }[]    // SVG 缩略图 + 完整 XML
>([])

// 手动导出触发存档
handleExport() {
    expectHistoryExportRef.current = true
    drawioRef.current.exportDiagram({ format: "xmlsvg" })
}

// 存档限制：最多 20 条（环形缓冲区）
```

**借鉴**：我们的快照设计应该存储 `elements[]` JSON 数组（而不是 XML），并增加缩略图：

```typescript
snapshot = {
    name: string,
    elements: ServerElement[],
    thumbnail?: string,     // Base64 PNG 缩略图
    createdAt: string
}
```

每次 `batch_create_elements` 和 `update_element` 前后自动 `snapshot_scene`，改坏了就 `restore_snapshot`。

---

### 11.9 tldraw: AgentContextManager 的去重逻辑

**文件**：`templates/agent/client/agent/managers/AgentContextManager.ts`

```typescript
add(item: ContextItem) {
    if (item.type === 'shapes') {
        const newItems = dedupeShapesContextItem(item, items)
        // > 3 shapes → 批量 ShapesContextItem
        // 1 shape → 单个 ShapeContextItem
        return [...items, ...newItems]
    }
    if (this.has(item)) return items    // 已存在 → 跳过
    return [...items, structuredClone(item)]
}
```

**借鉴**：我们的 `get_selection` 返回的数据在浏览器端应该缓存，用户反复点击同一个元素不重复发送给 Claude。

---

### 11.10 ExcalidrawAutomate 的 copy → modify → commit 模式

**来源**：Obsidian Excalidraw 插件的 `ea` API

```js
const elements = ea.getViewSelectedElements()       // 1. 获取选中元素（不可变）
ea.copyViewElementsToEAforEditing(elements)          // 2. 复制到 mutable workbench
ea.getElements().forEach(el => {
    el.strokeColor = "blue"; el.width = 500          // 3. 修改
})
await ea.addElementsToView(false, false)             // 4. 提交（同 ID = 更新而非新增）
```

**借鉴**：这是我们修改链路的最后一环——Claude 返回修改指令后，在 Obsidian 侧的执行路径就是这四步。不需要重新构建整个文件，只需要 EA 脚本精准更新。

---

### 11.11 汇总：源码侧可直接复用的设计模式

| 模式 | 来源 | 在我们项目中的位置 |
|------|------|-------------------|
| ID-based edit 三操作（update/add/delete）| next-ai-draw-io `applyDiagramOperations` | MCP `update_element` / `delete_element` |
| 错误返回含当前状态让 AI 重试 | next-ai-draw-io `handleEditDiagram` | MCP 工具返回格式 |
| 截图 → VLM 校验 → 自动重试（≤3） | next-ai-draw-io VLM validation loop | Quality Checklist 自动化 |
| 点击 shape → FocusedShape → context.add | tldraw `TargetShapeTool` | 浏览器端 `get_selection` |
| 精简 Shape 序列化（Zod schema） | tldraw `FocusedShape` | `SimpleExcalidrawElement` |
| PromptPart 注册制 + 优先级 | tldraw `PromptPartUtil` | `describe_scene` 增强版 |
| sanitize → apply 二阶段 | tldraw `AgentActionUtil` | 浏览器端应用 AI 修改前的校验 |
| defaultShape 合并（只改指定字段） | tldraw `convertFocusedShapeToTldrawShape` | `update_element` 的 partial update |
| 版本快照 + 上限裁剪 | next-ai-draw-io `diagramHistory` | `snapshot_scene` 设计 |
| copy → modify → commit | ExcalidrawAutomate `ea` API | Obsidian 侧的修改提交路径 |
| 去重（同一元素不反复添加上下文）| tldraw `AgentContextManager` | 浏览器端 selection 缓存 |
