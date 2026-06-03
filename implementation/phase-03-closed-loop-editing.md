# Phase 3: 闭环编辑 + 质检

> Claude 拿到选中元素数据 → 精准 ID-based 修改 → 自动质检 → 发现问题 → 修复 → 确认。借鉴 next-ai-draw-io 的 VLM 校验闭环和 Open Canvas 的路由决策。

## 3.1 目标

- Claude 基于 `get_selection` 或 `get_element_context` 的结构化数据，调用 `update_element` 精准修改单个元素
- 实现 Quality Checklist 自动化：textOverflow / overlaps / spacing / readability 四项检查
- 借鉴 next-ai-draw-io 错误恢复模式：修改失败三重试 + 降级为全量重新生成
- 实现 snapshot/restore 安全网：每次修改前自动快照
- 验证：故意制造重叠/溢出 → Claude 自动检测 → 修复 → 截图确认通过

**产出物**：可用完整工作流 "选中元素 → Claude 分析 → `update_element` → 质检 → 修复 → 截图确认"。

## 3.2 输入与依赖

**前置依赖**：Phase 1 + Phase 2 完成

**可复用源码参照**：

| 来源 | 文件 | 行号 | 借鉴内容 |
|------|------|------|---------|
| next-ai-draw-io | `hooks/use-diagram-tool-handlers.ts` | 376-491 | `handleEditDiagram` 三层错误恢复：操作失败→返回XML+error→LLM重试→失败则用 display_diagram 重生成 |
| next-ai-draw-io | `hooks/use-diagram-tool-handlers.ts` | 212-356 | VLM 校验闭环：截图→校验→不通过→error反馈→retry≤3→最终接受 |
| tldraw | `templates/agent/client/actions/UpdateActionUtil.ts` | 全部 | sanitize → apply 二阶段：先验证 ID 和数值合法性，再应用修改 |
| tldraw | `templates/agent/client/AgentHelpers.ts` | 全部 | ensureShapeIdExists / roundShape / offset 变换 |
| next-ai-draw-io | `contexts/diagram-context.tsx` | 48-50, 90-98 | `diagramHistory` 结构：`{svg, xml}[]`，20 条循环缓冲区 |
| Open Canvas | LangGraph Agent 图 | — | 6 级优先级路由 + LLM 动态回落：generateArtifact / updateArtifact / rewriteArtifact 等 |

**研究文档**：
- [`../04-visual-edit-products.md`](../notes/excalidraw-ai-plan/04-visual-edit-products.md) 第 9.6 节"行业共识：两个关键设计原则"
- [`../06-source-code-patterns.md`](../notes/excalidraw-ai-plan/06-source-code-patterns.md) 第 11.2-11.3 节（错误恢复和 VLM 校验闭环）

## 3.3 设计思路

**核心工作流**（借鉴 next-ai-draw-io 的 edit_diagram → 验证 模式）：

```
选中元素 → get_selection → Claude 分析结构化数据
    │
    ├── 文字溢出？ → update_element(id, {width: textRenderedWidth + 20})
    ├── 重叠？     → update_element(id, {x: newX, y: newY}) 或 distribute_elements
    ├── 间距不足？ → align_elements + distribute_elements
    └── 字体太小？ → update_element(id, {fontSize: 16})
    │
    ▼
截图 → Quality Checklist 自动检查 4 项
    │
    ├── 通过 → 完成
    └── 不通过 → 重试（≤3 次）→ 仍不通过 → 报告用户
```

**路由决策表**（借鉴 Open Canvas 的 6 级优先级路由 + LLM 动态回落）：

| 质检结果 | 路由 | 动作 |
|---------|------|------|
| 无问题 | `pass` | 完成，截图存档 |
| 单一问题（溢出/颜色/字体） | `local_fix` | 直接 `update_element` 修复 |
| 多个重叠 | `rearrange` | `distribute_elements` + `align_elements` |
| 箭头穿模 | `reroute` | 调整箭头 points 或改为 elbowed |
| 修复 3 次仍失败 | `fallback` | 报告用户具体问题，请求手动调整 |

## 3.4 实现步骤

### 3.4.1 Claude 修改工作流设计

- **操作**：编写 Claude Code Skill 的 `SKILL.md` 更新，加入修改工作流的步骤指导：

```markdown
## Modifying an Existing Element

1. Call `get_selection` to get the currently selected element with full context
2. Analyze: check textOverflow, overlaps, nearbyElements, style consistency
3. Propose a specific fix via `update_element(id, {...})` — only change what needs changing
4. Call `get_canvas_screenshot` to visually verify
5. If the fix didn't work, analyze why and retry (max 3 times)
6. If all retries fail, describe the issue to the user and suggest manual adjustments
```

- **参照**：mcp_excalidraw 原有 `skills/excalidraw-skill/SKILL.md` 的 Quality Checklist 部分
- **产出**：更新后的 SKILL.md

### 3.4.2 Quality Checklist 自动化

- **操作**：实现 4 个检查函数，**内置在 Claude Code Skill 流程中**（不新增 MCP 工具，减少工具数量膨胀）。Claude 拿到 `get_selection` 的结构化数据后，按 checklist 逐项判断，直接调 `update_element` / `distribute_elements` 修复。后续如果质检逻辑复杂到需要程序化执行，再考虑抽成 `check_quality` MCP 工具。

```
检查项 1: textOverflow
  输入: get_selection 返回的 textOverflow + textRenderedWidth + width
  逻辑: if (textOverflow) → update_element(id, {width: textRenderedWidth + 20})
  例外: 如果 width 已经是 0 或 undefined（自动尺寸），跳过

检查项 2: overlaps
  输入: get_selection 返回的 overlaps 数组
  逻辑: if (overlaps.length > 0 && any severity='severe')
        → 计算新位置（往无 overlap 方向移动）→ update_element 改坐标
        → 或者调 distribute_elements + align_elements

检查项 3: spacing
  输入: get_selection 返回的 nearbyElements
  逻辑: if (minDistance < 40px)
        → distribute_elements(elementIds=[当前+最近的], direction='horizontal')
  阈值: 40px minimum gap

检查项 4: readability
  输入: fontSize
  逻辑: if (fontSize < 14) → update_element(id, {fontSize: 16})
```

- **参照**：
  - next-ai-draw-io `lib/validation-schema.ts` 的 `ValidationResult` schema（valid/ issues/ suggestions 结构）
  - **Open Canvas 的优先级级联路由**（关键参照！）：`apps/agents/src/open-canvas/nodes/generate-path/index.ts` 第 56-117 行。这是一个 6 级优先级路由 + LLM 动态回落——从高到低逐级检查，命中即跳转，无需 LLM 参与的"快速路径"设计：
    1. `highlightedCode` 存在 → `updateArtifact`（局部代码修改）
    2. `highlightedText` 存在 → `updateHighlightedText`（局部文本修改）
    3. 主题字段存在 → `rewriteArtifactTheme`（文本主题变换）
    4. 代码标志存在 → `rewriteCodeArtifactTheme`（代码变换）
    5. `customQuickActionId` 存在 → `customAction`（自定义操作）
    6. `webSearchEnabled` → `webSearch`（搜索子图）
    7. 以上都不命中 → 调 LLM 做动态路由（`dynamicDeterminePath`）
    这套机制可以直接映射到我们的质检路由表——4 个质检项作为"快速路径"布尔检查，都不命中才走通用修复逻辑。
- **产出**：质检逻辑（可作为 MCP 工具或在 Skill 中作为 checklist）

### 3.4.3 借鉴 sanitize → apply 模式，增加 update 前校验

- **操作**：在 `src/index.ts` 的 `update_element` case 中，增加 sanize 校验：

```typescript
case 'update_element': {
  const params = ElementIdSchema.merge(ElementSchema.partial()).parse(args)
  const { id } = params

  // Sanitize: 确认元素存在
  const existing = elements.get(id)
  if (!existing) {
    return {
      content: [{ type: 'text', text: `Error: Element "${id}" not found. Use describe_scene to see available elements.` }],
      isError: true
    }
  }

  // Sanitize: 合并 defaultShape（只更新 LLM 指定的字段）
  const merged = { ...existing, ...params, id, updatedAt: new Date().toISOString() }

  // Apply
  elements.set(id, merged)
  // WS 通知浏览器（broadcast 已保留，实时推送）
  broadcast({ type: 'element_updated', element: merged })
  return { content: [{ type: 'text', text: `Element "${id}" updated: ${JSON.stringify(params)}` }] }
}
```

- **参照**：tldraw `UpdateActionUtil.ts` + `convertFocusedShapeToTldrawShape` 的 defaultShape 合并模式
- **产出**：修改后的 `update_element` 处理逻辑

### 3.4.4 错误恢复：三重试 + 降级

- **操作**：在 Skill 流程中（不是代码层面），定义错误恢复策略：

```
Round 1: Claude 尝试修改 → 截图验证
  ├── 成功 → 完成
  └── 失败 →
Round 2: Claude 分析错误原因，调整参数 → 截图验证
  ├── 成功 → 完成
  └── 失败 →
Round 3: Claude 尝试不同策略（如用 distribute 替代手动坐标修改）
  ├── 成功 → 完成
  └── 失败 → 报告用户：展示当前状态 + 建议手动操作
```

- **参照**：next-ai-draw-io 的 VLM 校验三重试（`MAX_VALIDATION_RETRIES = 3`）
- **产出**：Skill 中嵌入的恢复流程

### 3.4.5 快照安全网

- **操作**：利用已有的 `snapshot_scene` / `restore_snapshot` MCP 工具

```
每次修改前:
  snapshot_scene(name="before_edit_{timestamp}")
修改失败时:
  restore_snapshot(name="before_edit_{timestamp}")
修改成功时:
  snapshot_scene(name="after_edit_{timestamp}")
  // 保留最近 20 个快照，旧的自动清除
```

- **参照**：next-ai-draw-io `diagramHistory` 环形缓冲区（20 条上限）
- **产出**：嵌入在 Skill 工作流中的快照步骤

### 3.4.6 验证

- **操作**：
  1. 创建 5 个矩形故意让 2 个重叠，创建一个 width 过窄的文字矩形
  2. Claude 调用 `describe_scene` → `get_selection` → 检测到 2 个重叠 + 1 个溢出
  3. Claude 调用 `update_element` 修复溢出 → 调用 `distribute_elements` 解决重叠
  4. Claude 调用 `get_canvas_screenshot` → 确认修复效果
  5. 如果截图显示仍有问题 → Claude 自动重试 ≤3 次

- **产出**：验证通过的截图 + 日志

## 3.5 错误与回退

| 步骤 | 可能失败 | 检测方式 | 补救措施 |
|------|---------|---------|---------|
| 3.4.2 | textOverflow 检测到溢出但 update 后仍溢出 | 截图验证时发现 | 将 width 设为 `textRenderedWidth * 1.2`（加 20% 余量）而非 `+20` |
| 3.4.2 | `distribute_elements` 需要 ≥3 个元素但只有 2 个 | MCP 返回错误 "Need at least 3 elements" | 改为手动计算新坐标，用 `update_element` 逐个移动 |
| 3.4.3 | `update_element` 指定的字段名不存在 | Zod 校验失败 | Claude 重新检查工具 schema，用正确字段名重试 |
| 3.4.4 | 3 次重试全部失败 | Claude 连续返回 error | 降级：`restore_snapshot` 回退到修改前状态 → 报告用户当前问题和建议 |
| 3.4.5 | 快照数量过多（>50）占用内存 | 内存监控告警 | 实现快照自动清理：保留最近 20 个，删除旧的 |

**回退策略**：
- **L1 单步**：`restore_snapshot` 回到修改前
- **L2 阶段**：`git reset --hard <Phase 3 开始前 commit>`
- **L3**：重新解压

## 3.6 验证标准

1. Claude 能基于 `get_selection` 检测到文字溢出、元素重叠、间距不足
2. Claude 调用 `update_element` + `distribute_elements` 修复问题
3. 修复后 `get_canvas_screenshot` 确认无遗留问题
4. 连续修复 3 次失败后 Claude 正确降级（报告用户而非无限循环）
5. `snapshot_scene` / `restore_snapshot` 在修改前后正常工作
6. 同一批次修改涉及 3+ 个元素时，Claude 使用 `batch_create_elements` 的变体或串联多个 `update_element`
