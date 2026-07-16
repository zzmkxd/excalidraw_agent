# 未完成任务清单（调研期历史 backlog）

> **非当前冲刺清单。** 现役优先级与完成态见仓库根 [`DOCS_ISSUES.md`](../../DOCS_ISSUES.md)。  
> 下文提取自 01-06 调研文档（2026-07-10），仅作选型/远期参考；其中截图闭环、多画布等与现行 MCP-only「不做」清单冲突的条目，以 `DOCS_ISSUES` 为准。

---

## 高优先级

### 1. 自动质检闭环（借鉴 next-ai-draw-io VLM validation loop）

截图 → Claude 逐项检查 → 发现重叠/溢出/箭头穿模 → 自动调 `update_element` 修复 → 再截图验证。最多 3 轮。

- 来源：03 §8.4 (LangGraph4j 质检节点)、06 §11.3 (VLM 校验闭环)
- 当前状态：质检是手动的（Quality Checklist 在 SKILL.md 中，Claude 自检但不会自动修复）

### 2. 多画布管理

支持 list / new / use / rename 多个独立画布，每个画布独立的元素 Map。

- 来源：01 §2.5 (agent-canvas 多画布)、03 §8.4 (多租户隔离)
- 当前状态：只有一个全局画布，重启清空

---

## 中优先级

### 3. 工具调用可见性

用户能实时看到 Claude 在调哪个 MCP 工具、修改了哪个元素。类似 yu-ai-code-mother 的 SSE 推送 toolRequest / toolExecuted。

- 来源：03 §8.4 (SSE 工具调用可见性)
- 当前状态：Claude 调工具对用户是不可见的（MCP stdio 没有可视化）

### 4. 意图路由 → 图形类型分发

用户描述需求 → 先分析意图（流程图？ER 图？架构图？时序图？）→ 自动选对应布局策略和配色模板。

- 来源：03 §8.4 (路由分发)、01 §2.5 (axton 触发关键词)
- 当前状态：手动指定 `read_diagram_guide(template="...")`，AI 需要显式调用

### 5. `.excalidraw.md` 解析策略模式

解析 `.excalidraw.md` → JSON → elements 的链路抽象成策略模式，支持不同 Obsidian Excalidraw 版本/格式变体。

- 来源：03 §8.4 (模板方法模式)
- 当前状态：import-from-obsidian / export-to-obsidian 已实现基础转换，但不支持格式变体

---

## 低优先级

### 6. 中文处理增强

- 字符替换规则（`"` → `『』`、`()` → `「」`）防止 JSON 解析错误
- CJK 字符宽度估算公式（`estimatedWidth = text.length * fontSize * 1.0`）

- 来源：01 §2.1 (axton 的中文处理规则)
- 当前状态：无特殊中文处理

### 7. VS Code webview 替代独立浏览器

能否用 VS Code 内置 webview 渲染 Excalidraw，省去单独开浏览器的步骤？

- 来源：02 §七 (待讨论清单)
- 当前状态：需要独立浏览器标签页

### 8. 多图上下文隔离

每个图独立的对话上下文和画布状态，防止不同图的编辑指令互相干扰。

- 来源：03 §8.4 (多租户 AI 服务隔离)
- 当前状态：Claude Code 会话共享全局画布状态

---

## 不需做

| 项 | 理由 |
|----|------|
| 大小模型分层（大模型规划 + 小模型生成） | 我们受限于 MCP 协议，只有 Claude 一个模型可用 |
| 自建轻量版 Excalidraw 渲染器 | 已决定基于 mcp_excalidraw 改造，不重造轮子 |
