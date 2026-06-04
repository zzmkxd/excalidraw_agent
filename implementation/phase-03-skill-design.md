# Phase 3 Skill 设计：结构化编辑闭环

> 最终产出物：`skills/excalidraw-edit-skill/SKILL.md`
> 此文件是设计稿，用于讨论和审阅。
> 
> ## 设计决策记录
> 
> - **空选中**：点空白时发送 `elements: []` 给服务端，get_selection 返回 `hasSelection: false`，Claude 据此判断用户未指向任何元素
> - **终端方案**：Phase 3-4 使用 Claude Code 终端 + Obsidian 侧排（路径 A），Obsidian 内嵌插件延后到 Phase 5

---

## Skill 定位

| | 现有 `excalidraw-skill` | 新增 `excalidraw-edit-skill` |
|---|---|---|
| 场景 | 从零画图 | 编辑已有图中的元素 |
| 输入 | 用户描述 → 设计坐标 → 批量创建 | 用户点击元素 → 结构化数据 → 精准修改 |
| 检验 | 人工看截图 | 结构化数据自动检测 + 截图确认 |
| 核心工具 | batch_create_elements | get_selection, update_element, get_canvas_screenshot |

---

## 工作流总览

```
用户点击元素（浏览器）
  → get_selection         (获取选中元素的结构化渲染数据)
  → 结构化质检分析         (四个规则自动检测)
  → snapshot_scene        (安全网：存快照)
  → 制定修改计划           (确定要改什么)
  → update_element        (执行修改，坐标取整)
  → get_canvas_screenshot (截图自检)
  → 截图通过？             (是 → 结束；否 → 重试 ≤3 次)
  → 3次都失败？            (restore_snapshot 回退)
```

---

## 关键设计决策：多选与空选中

### 多选支持

用户可用的多选方式：Ctrl+点击多选、Ctrl/Shift+拉框选、长按拖选。所有方式最终都反映在 `appState.selectedElementIds` 中，我们的 `onChange` 检测逻辑统一处理，无需区分操作方式。

多次 WS 发送不是问题 —— 服务端只保留最新值，最后一次发送的覆盖之前的。

### 空选中（取消选中）

**问题**：用户点空白取消选中后，原有逻辑不发 WS 消息，`selectionState` 保留旧数据。Claude 无法区分"从未选中"和"选中后又取消"。

**方案**：点空白时发送明确的空选中事件：

```
点空白 → currentIds="" → ws.send({ type: 'element_selected', elements: [], timestamp })
  → selectionState.elements = []
  → get_selection 返回 hasSelection: false
```

**Claude 行为约束**（写入 SKILL.md）：

```
调用 get_selection 后首先检查 hasSelection：
  - false："你当前没有选中任何元素。请点击画布上的某个元素，让我帮你检查。"
  - true：对选中元素进行结构化质检
```

**代码变更**：App.tsx 3 行 + index.ts 对空数组不回复 selection_ack。

---

## Step 1: 理解当前状态

### 1.1 获取选中元素

```
get_selection()
```
返回浏览器缓存的上一次点击选中的元素：
```json
// 有选中 → 结构化数据
{"hasSelection": true, "elementCount": 2, "elements": [...], "timestamp": "..."}

// 无选中 → 明确告知
{"hasSelection": false, "elementCount": 0, "elements": [], "timestamp": "..."}
```

每个元素包含：
- 基本属性：id, type, x, y, width, height, text, fontSize
- 渲染信息：renderedOverflow (textOverflow / renderedWidth / containerWidth)
- 空间关系：overlaps[] (重叠元素 + severity), nearbyElements[] (附近元素 + distance + direction)

### 1.2 获取任意元素上下文

```
get_element_context(id, radius?)
```
不需要用户点击，直接按 ID 查询元素及其周围环境。

### 1.3 获取画布全貌

```
describe_scene()
get_canvas_screenshot()
```
需要全局视角时使用。

### 决策树：用哪个工具？

```
用户点了一个元素？
  → get_selection

需要检查另一个特定元素？
  → get_element_context(id)

需要看整个画布布局？
  → describe_scene + get_canvas_screenshot
```

---

## Step 2: 结构化质检（Quality Checklist）

不再只靠眼睛看截图。四个质检规则，利用浏览器的真实渲染计算结果。

### 规则 1：textOverflow（文字溢出检测）

```json
// get_selection 返回的数据中包含：
{
  "renderedOverflow": {
    "overflow": true,
    "textRenderedWidth": 342,
    "containerWidth": 60
  }
}
```

| 检测结果 | 判定 | 修复动作 |
|----------|------|---------|
| `overflow: false` | 通过 | 无需处理 |
| `overflow: true` + renderedWidth / containerWidth < 1.5 | 轻微溢出 | 增加 width 到 renderedWidth + 20 |
| `overflow: true` + renderedWidth / containerWidth >= 1.5 | 严重溢出 | 增加 width + 减小 fontSize |

### 规则 2：overlaps（重叠检测）

```json
// get_selection 返回的数据中包含：
{
  "overlaps": [
    {"elementId": "box2", "area": 3400, "severity": "moderate"}
  ]
}
```

| severity | 判定 | 修复动作 |
|----------|------|---------|
| `minor` (area ≤ 1000) | 可接受 | 不强制修复 |
| `moderate` (1000 < area ≤ 5000) | 需修复 | 移动当前元素或调用 distribute_elements |
| `severe` (area > 5000) | 必须修复 | 重新布局该区域 |

### 规则 3：spacing（间距检查）

nearbyElements 中 `distance < 40` 的元素判定为间距不足。

```
修法：按 direction 偏移元素坐标
- direction=right → 当前元素右移 (40 - distance)px
- direction=bottom → 当前元素下移 (40 - distance)px
- 以此类推
```

### 规则 4：readability（可读性检查）

| 字段 | 最小值 | 不满足时 |
|------|--------|---------|
| fontSize | ≥ 14 | update_element fontSize: 16 |
| width | ≥ 80 | 增加 width |
| height | ≥ 40 | 增加 height |

### 质检执行流程

```
1. get_selection → 获取 structured data
2. 逐个检查四个规则
3. 列出所有发现的问题（含具体数值）
4. 优先级排序：overlaps(severe) > textOverflow > spacing > readability
5. 逐个修复，每次修复后取 screenshot 确认
```

---

## Step 3: 安全网（快照）

**每次修改前必须存快照：**

```
snapshot_scene("before-<改什么>")
```

命名约定：`before-fix-overlap-box1`、`before-resize-label`、`before-reflow-area`

**如果改坏了：**
```
restore_snapshot("before-fix-overlap-box1")
```

最多保留 5 个快照，旧的覆盖。

---

## Step 4: 执行修改

### 4.1 update_element 调用规范

```json
{
  "id": "box1",
  "width": 200,
  "x": 120,
  "y": 100,
  "fontSize": 16
}
```

**sanitize 规则（代码层自动执行）**：
- 坐标：`Math.round(x)`，`Math.max(0, x)`
- fontSize：clamp 在 8-72
- width/height：clamp 在 20-5000

### 4.2 修改策略表

| 场景 | 动作 |
|------|------|
| 文字溢出 | 增加 width 或减小 fontSize |
| 重叠 | 移动元素（改 x/y），或 distribute_elements |
| 间距不足 | 偏移坐标 |
| 颜色不当 | 改 strokeColor / backgroundColor |
| 箭头断连 | 改 startElementId / endElementId |
| 文字缺失 | 改 text |
| 尺寸不统一 | 对齐 height/width |
| 锁定元素 | 先 unlock_elements |

---

## Step 5: 验证与重试

### 5.1 验证流程

```
update_element 执行
  → get_canvas_screenshot (取截图)
  → get_selection (重新读取结构化数据)
  → 对比修改前后：
    - 坐标是否生效？
    - overflow 是否消除？
    - overlaps 是否减少？
```

### 5.2 三次重试策略

```
第 1 次：精确修复
  工具：update_element (只改有问题的属性)
  验证：截图 + get_selection

第 2 次：扩大修复范围
  工具：update_element (连带调整附近元素)
  验证：截图 + 全局 describe_scene

第 3 次：重建局部
  工具：delete_element + batch_create_elements (重建问题区域)
  验证：截图 + 全量 describe_scene
```

### 5.3 降级策略

| 3 次重试都失败 | 动作 |
|----------------|------|
| 有快照 | `restore_snapshot` 回退 |
| 无快照 | 报告用户 "无法自动修复 [具体问题]，建议手动调整" |

---

## Step 6: 汇报

修改完成后向用户汇报：

```
我检查了画布上的 "API Gateway" 矩形，发现：
✅ 文字无溢出
⚠️ 与 "Database" 矩形间距仅 20px（建议 ≥40px）
  → 已将 Database 右移 20px，现在间距 40px
✅ 无重叠
✅ 字号 16 可读

修改前后对比截图：[screenshot]
```

---

## 完整示例：修复溢出文本

```
用户点击红色小矩形（文字溢出）

1. get_selection()
   → renderedOverflow: { overflow: true, renderedWidth: 342, containerWidth: 60 }
   → overlaps: []
   → nearbyElements: [{ id: "box1", distance: 189, direction: "top" }]

2. 质检分析：
   ❌ textOverflow: 文字宽 342px，容器仅 60px → 严重溢出
   ✅ overlaps: 无重叠
   ✅ spacing: 最近元素 189px → 间距充足
   ⚠️ readability: width=80 ✓, height=50 ✓, fontSize=16 ✓

3. 修复计划：
   "文字'This text is way too long for this small box'在 16px 下宽 342px，
    容器仅 80px 宽。将 width 增加到 362px。"

4. snapshot_scene("before-fix-overflow-box3")

5. update_element({ id: "box3", width: 362 })

6. get_canvas_screenshot() → 确认文字不再被截断

7. 报告："已将 box3 的宽度从 80px 扩大到 362px，文字溢出已修复。"
```

---

## 与现有 excalidraw-skill 的协作

两个 Skill 可以串联使用：

```
excalidraw-skill 画完图
  → 用户在浏览器检查，发现某个元素不对，点击它
  → excalidraw-edit-skill 介入，精准修改
  → 用户继续手动微调
```

---

## to implement 代码侧变更

配合此 Skill，代码只需改 1 处：

**index.ts `update_element` handler（~行 908-950）**，加 sanitize：

```typescript
case 'update_element': {
  const params = UpdateElementSchema.parse(args);
  
  // Phase 3: sanitize inputs
  if (params.x !== undefined) params.x = Math.max(0, Math.round(params.x));
  if (params.y !== undefined) params.y = Math.max(0, Math.round(params.y));
  if (params.width !== undefined) params.width = Math.max(20, Math.min(5000, Math.round(params.width)));
  if (params.height !== undefined) params.height = Math.max(20, Math.min(5000, Math.round(params.height)));
  if (params.fontSize !== undefined) params.fontSize = Math.max(8, Math.min(72, Math.round(params.fontSize)));
  
  const updated = updateElementLocal(params);
  if (!updated) throw new Error(`Element not found: ${params.id}`);
  return { content: [{ type: 'text', text: JSON.stringify({ success: true, element: updated }, null, 2) }] };
}
```

约 10 行新增代码。其他逻辑全在 Skill 文案中。
