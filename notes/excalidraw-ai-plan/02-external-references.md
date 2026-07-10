# 外部参考：灵感来源与竞品分析

---

## 灵感来源

### yu-ai-code-mother（Spring Boot + LangGraph4j）

6 节点串行工作流（ImageCollector → PromptEnhancer → Router → CodeGenerator → CodeQualityCheck → ProjectBuilder），质检失败自动回退重生成。SSE 实时推送工具调用（toolRequest / toolExecuted）。策略模式 + 模板方法模式，新增文件类型只需加实现类。

### 美团 NoCode（K8S + LongCat MoE）

大小模型分层协作：千亿 MoE 做规划推理，7B Apply 模型做快速代码生成（2000 token/s）。容器沙箱池化秒级冷启动。Visual Edit：点击网页元素直接修改。

### 三方共性

| 对比维度 | yu-ai-code-mother | 美团 NoCode | Excalidraw AI 工具 |
|---------|-------------------|------------|-------------------|
| **操控目标** | Web 应用代码 | Web 应用代码 | Excalidraw 图表 |
| **AI 工作流** | LangGraph4j 6 节点 | Code Agent plan/tool/execute | MCP 工具链 |
| **可视化编辑** | 选中网页元素 → AI 对话 | 选中网页元素 → 直接修改 | 选中图形 → 结构化回传 |
| **质量保障** | CodeQualityCheck + 自动回退 | 编译器报错自动修复 | Quality Checklist + 截图自查 |
| **回退机制** | 无 | 版本对比 + 一键回退 | snapshot/restore |

### 可迁移设计

| 来源 | 设计点 | 状态 |
|------|--------|------|
| **美团 NoCode** | Visual Edit 点击元素修改 | ✅ 已实现 |
| **美团 NoCode** | 截图存档 + 版本对比 | ✅ snapshot_scene |
| **美团 NoCode** | 容器沙箱 + 热更新 | ✅ 浏览器画布 = 沙箱 |
| **yu-ai-code-mother** | LangGraph4j 自动质检节点 | ⬜ TODO #1 |
| **yu-ai-code-mother** | 工具调用可见性（SSE） | ⬜ TODO #3 |
| **yu-ai-code-mother** | 解析模板方法模式 | ⬜ TODO #5 |
| **yu-ai-code-mother** | 意图路由 → 图形类型分发 | ⬜ TODO #4 |
| **yu-ai-code-mother** | 质检失败自动回退 | ⬜ TODO #1 |
| **yu-ai-code-mother** | 多租户上下文隔离 | ⬜ TODO #8 |

---

## 竞品参考："选中元素 → AI 精准编辑"

四个产品，共同范式：**UI 交互定位目标 + 自然语言描述意图 = 消除歧义**。

| 产品 | 操控目标 | 选中方式 | 修改方式 |
|------|---------|---------|---------|
| **Gemini Canvas** | Web UI 元素 | 点击元素 | 即时预览生效 |
| **Figma AI** | 设计图层 | 选中图层 | 可编辑建议 + 确认后写入 |
| **next-ai-draw-io** | draw.io 图表 | 聊天 + 画布点击 | search/replace XML + 版本快照 |
| **Claude Artifacts** | 代码/文本 | 高亮选中 | 直接改写选中部分 |

### 关键借鉴

| 产品 | 借鉴点 | Excalidraw 对应 |
|------|--------|----------------|
| Gemini Canvas | 点击 = 明确的编辑目标 | `get_selection` |
| Figma AI | 用户确认后才写入 | snapshot → 不满意 restore |
| next-ai-draw-io | 全量生成 vs 局部编辑分离 | `batch_create_elements` vs `update_element(id)` |
| Claude Artifacts | 高亮 = 隐式上下文 | 点击选中 = 不描述"改哪个" |

### 行业三原则 → 我们的设计

1. **UI 选择 + 自然语言 = 精确指令** → `get_selection` 获取精确 ID
2. **全量生成和局部编辑分离** → batch_create（新建）vs update_element（修改），优先后者
3. **版本快照 = 安全网** → `snapshot_scene` 修改前自动存档

### 差异化

| | 已有产品 | 我们做的 |
|------|---------|---------|
| **选中反馈** | 元素上下文 | 渲染级精确数据（textOverflow, overlaps, renderedBounds） |
| **修改方式** | search/replace XML | MCP `update_element(id, {...})` 直接改属性 |
| **视觉验证** | 人类目视 | `describe_scene` 结构化 + screenshot 双通道 |
| **质量保障** | 无一实现 | Quality Checklist 自动排查 |
| **Obsidian 原生** | 无一实现 | 产物落在 Obsidian vault 中 |
