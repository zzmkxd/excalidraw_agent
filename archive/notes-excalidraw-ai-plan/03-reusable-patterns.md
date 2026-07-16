# 可复用开源项目与源码级设计模式

---

## 一、开源项目概览

### next-ai-draw-io ⭐28,000+ MIT

`edit_diagram` 三操作模型（update/add/delete + cell_id），版本快照每次编辑存档，错误恢复流（失败 → 返回当前状态 → LLM 重试）。

### tldraw Agent Kit MIT

`TargetShapeTool`（点击 shape → FocusedShape → 上下文），`PromptPartUtil` 注册制 + 优先级，`sanitize → apply` 安全模式。

### Open Canvas ⭐4,400+ MIT

高亮代码 → `highlightedCode` 写入 Agent 状态 → 7 节点路由决策。

### ExcalidrawAutomate（Obsidian 插件内置）

`getViewSelectedElements()` → `copyViewElementsToEAforEditing()` → 修改 → `addElementsToView()`。

### 汇总矩阵

| 来源 | 可复用项 | 应用层 |
|------|---------|--------|
| **next-ai-draw-io** | ID-based edit 三操作、版本快照、级联删除、VLM 校验闭环 | MCP 工具 + 状态管理 |
| **tldraw Agent Kit** | TargetShapeTool、PromptPartUtil、sanitize+apply、FocusedShape | 前端选中 + 描述增强 + 校验 |
| **Open Canvas** | 7 节点路由决策、状态驱动编辑 | 编辑策略路由 |
| **ExcalidrawAutomate** | copy→modify→commit、getViewSelectedElements | Obsidian 侧修改提交 |
| **mcp_excalidraw** | 核心底座 | 全栈复用 |

---

## 二、源码级设计模式

### 2.1 next-ai-draw-io: `edit_diagram` 三操作模型

**文件**：`lib/utils.ts` `applyDiagramOperations(xmlContent, operations)`

```
1. DOMParser 解析 XML → DOM tree
2. querySelectorAll("mxCell") → 建 cellMap (id → Element)
3. 遍历 operations：
   ├── update: cellMap.get(op.cell_id) → 不存在返回 error → 解析 new_xml → replaceChild
   ├── add:    检查 ID 是否已存在 → 解析 new_xml → appendChild
   └── delete: 保护 root cell → collectDescendants 递归 → 级联删除关联边
4. XMLSerializer 序列化回字符串
```

**Excalidraw 对应**：
```typescript
{ id: "elem-abc123", operation: "update", properties: { x: 120, y: 80, width: 200, strokeColor: "#1971c2" } }
```
关键原则：ID 存在性验证、更新前后 ID 一致性校验、结果返回 `{ result, errors[] }` 允许部分成功。

### 2.2 next-ai-draw-io: 错误恢复三层策略

**文件**：`hooks/use-diagram-tool-handlers.ts` `handleEditDiagram`

```
1. 操作执行错误 → 返回 cell_id + error + 当前 XML → LLM 找正确 ID → 重试
2. XML 合法性错误 → 返回 validationError + 当前 XML → LLM 修复 → 重试
3. 最终失败 → 提示 LLM 用 display_diagram 全量重新生成
```

**借鉴**：`update_element` 失败后返回元素当前状态 + 错误原因 + 周围元素信息。

### 2.3 next-ai-draw-io: VLM 校验闭环

**文件**：`hooks/use-diagram-tool-handlers.ts`

```typescript
// display_diagram 成功 → 截图 → VLM 校验
if (enableVlmValidation) {
    const png = await captureValidationPng()      // 1. 截图
    const result = await validateDiagram(png)      // 2. 发给 VLM
    if (!result.valid && retryCount < 3) {
        addToolOutput({ state: "output-error",     // 3. 不通过 → 反馈
            errorText: formatValidationFeedback(result) })
        retryCount++                                // 4. 重试（最多 3 次）
    }
}
```

**借鉴**：截图 → Claude 逐项检查 → 发现问题 → 自动 `update_element` 修复 → 再截图。最多 3 轮。

### 2.4 tldraw: TargetShapeTool "点击 → 上下文"

**文件**：`templates/agent/client/tools/TargetShapeTool.tsx`

三个子状态：`idle → pointing → dragging`。
- `onPointerUp`：`editor.getShapeAtPoint()` → `convertTldrawShapeToFocusedShape()` → `agent.context.add()`
- `onPointerMove`：hover 高亮

**借鉴**：浏览器端监听 Excalidraw selection 变化 → 获取选中元素 → 转精简格式 → POST 给 MCP Server。去重（同一元素不反复添加）。

### 2.5 tldraw: FocusedShape LLM 序列化

```typescript
FocusedGeoShape = {
    _type: 'rectangle' | 'ellipse' | 'diamond' | ...,
    shapeId, x, y, w, h, color, fill, text, textAlign, note
}
// 砍掉：version, seed, versionNonce, boundElements, index, frameId...
```

**借鉴**：`SimpleExcalidrawElement` — 只保留 AI 需要的字段 + 渲染级信息（textOverflow, renderedWidth, overlaps）。

### 2.6 tldraw: PromptPartUtil 注册制 + 优先级

每个 Part 独立类，`agent.preparePrompt()` 遍历组装。优先级从低到高：
chatHistory (-∞) → contextItems (-55) → screenshot (-40) → todoList (10) → messages (∞)

**借鉴**：`describe_scene` 增强版用 Part 组合 — SceneStructurePart + SelectionContextPart + QualityIssuesPart + CanvasScreenshotPart。Claude 收到按优先级拼接的完整上下文。

### 2.7 tldraw: sanitize → apply 安全模式

```typescript
// Phase 1: sanitize
sanitizeAction(action, helpers) {
    ensureShapeIdExists(action.shapeId)       // ID 不存在 → 拒绝
    ensureValueIsNumber(action.x)             // 非数字 → 拒绝
    helpers.roundShape(action)                // 坐标取整
}
// Phase 2: apply
applyAction(action, helpers) {
    const existing = editor.getShape(shapeId)
    const result = convertFocusedShapeToTldrawShape(editor, focused, {
        defaultShape: existing                // 用现有 shape 作为默认值
    })
    editor.updateShape(result.shape)
}
```

关键：`defaultShape` 让 LLM 只需传要改的字段，其余用现有值填充。与 `update_element(id, {width: 200})` 设计一致。

### 2.8 next-ai-draw-io: 版本快照 + 环形缓冲区

```typescript
const [diagramHistory, setDiagramHistory] = useState<
    { svg: string; xml: string }[]  // SVG 缩略图 + 完整 XML
>([])
// 最多 20 条（环形缓冲区）
```

**借鉴**：快照存储 `elements[]` JSON 数组 + 缩略图。每次 `batch_create_elements` 和 `update_element` 前后自动存档。

### 2.9 tldraw: AgentContextManager 去重

```typescript
add(item: ContextItem) {
    if (item.type === 'shapes') {
        const newItems = dedupeShapesContextItem(item, items)
        return [...items, ...newItems]
    }
    if (this.has(item)) return items    // 已存在 → 跳过
    return [...items, structuredClone(item)]
}
```

**借鉴**：`get_selection` 返回数据在浏览器端缓存，反复点击同一元素不重复发送。

### 2.10 ExcalidrawAutomate: copy → modify → commit

```js
const elements = ea.getViewSelectedElements()       // 1. 获取（不可变）
ea.copyViewElementsToEAforEditing(elements)          // 2. 复制到 mutable workbench
ea.getElements().forEach(el => { el.strokeColor = "blue" })  // 3. 修改
await ea.addElementsToView(false, false)             // 4. 提交（同 ID = 更新）
```

**借鉴**：Claude 返回修改指令后，Obsidian 侧执行路径就是这四步。

### 2.11 模式汇总

| 模式 | 来源 | Excalidraw 对应 |
|------|------|----------------|
| ID-based edit 三操作（update/add/delete）| next-ai-draw-io | `update_element` / `delete_element` |
| 错误返回含当前状态让 AI 重试 | next-ai-draw-io | MCP 工具返回格式 |
| 截图 → VLM 校验 → 自动重试（≤3）| next-ai-draw-io | Quality Checklist 自动化 |
| 点击 shape → FocusedShape → context.add | tldraw | 浏览器端 `get_selection` |
| 精简 Shape 序列化 | tldraw | `SimpleExcalidrawElement` |
| PromptPart 注册制 + 优先级 | tldraw | `describe_scene` 增强版 |
| sanitize → apply 二阶段 | tldraw | AI 修改前的校验层 |
| defaultShape 合并（只改指定字段）| tldraw | `update_element` partial update |
| 版本快照 + 上限裁剪 | next-ai-draw-io | `snapshot_scene` |
| copy → modify → commit | ExcalidrawAutomate | Obsidian 侧修改提交 |
| 去重（同一元素不反复添加）| tldraw | 浏览器端 selection 缓存 |
