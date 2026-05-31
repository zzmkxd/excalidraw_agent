## 三、mcp_excalidraw 架构剖析

### 现有三层架构

```
Claude Code
    │ MCP stdio
    ▼
MCP Server (index.ts)
    │ Zod 参数校验, text→label 转换, fontFamily 标准化
    │ HTTP (所有操作通过 REST API 转发)
    ▼
Canvas Server (server.ts)  ──WS broadcast──→ 浏览器 (React + Excalidraw)
    │ 内存 Map 存元素
    │ resolveArrowBindings (矩形/菱形/椭圆边缘计算)
    ▼
用户看到画布
```

### 26 个 MCP 工具分类

| 类别 | 工具 |
|------|------|
| 元素 CRUD | create_element, get_element, update_element, delete_element, query_elements, batch_create_elements, duplicate_elements |
| 布局 | align_elements, distribute_elements, group/ungroup_elements, lock/unlock_elements |
| 场景感知 | describe_scene (结构化文本), get_canvas_screenshot (PNG 图片) |
| 文件 I/O | export_scene, import_scene, export_to_image, export_to_excalidraw_url, create_from_mermaid |
| 状态管理 | clear_canvas, snapshot_scene, restore_snapshot |
| 视口 | set_viewport (scrollToContent / scrollToElementId) |
| 设计指南 | read_diagram_guide |

### 箭头自动绑定（核心价值）

resolveArrowBindings 在服务端计算：
- 矩形：边缘相交算法（判断射线与哪条边相交）
- 椭圆：参数方程 `(cx + a*cos(θ), cy + b*sin(θ))`
- 菱形：旋转正方形几何

Claude 只需传 `startElementId` / `endElementId`，不需要手算坐标。

## 四、简化方案讨论

### 可简化项

| 项目 | 现状 | 简化方向 |
|------|------|---------|
| HTTP 中间层 | MCP Server 通过 HTTP 调用 Canvas Server | 合并为一个进程，HTTP 变为函数调用 |
| REST API | 同时支持 MCP 和 REST 两种模式 | 仅保留 REST 给 helper 脚本，主链路走内部函数 |
| WS 实时广播 | 每次变更都推送给浏览器 | 降级为按需同步（仅截图/导出时） |

### 不可简化项

- **浏览器**：截图需要 Canvas API / SVG DOM，Mermaid 需要 DOM 解析
- **Excalidraw 前端**：唯一能正确渲染手绘风格 + 处理 seed/roughness
- **内存存储**：元素状态必须持久化在某处
- **arrows 绑定计算**：服务端算坐标比 Claude 算精确

## 五、核心创新：结构化选中反馈替代截图

### 问题

现有反馈闭环依赖截图 → Claude 视觉识别，存在：
- 信息损耗（文字截断、重叠等靠"看"判断）
- 准确率取决于模型视觉能力
- 颜色/像素级精度欠佳

### 方案

浏览器端在用户点击选中元素时，回传**结构化渲染数据**：

```json
{
  "elementId": "decision-3",
  "type": "diamond",
  "geometry": { "x": 420, "y": 280, "width": 120, "height": 120 },
  "renderedBounds": { "x": 418, "y": 278, "width": 124, "height": 124 },
  "textOverflow": true,
  "textRenderedWidth": 132,
  "style": { "strokeColor": "#e03131", "strokeWidth": 2, "fillStyle": "solid" },
  "boundElements": [{ "id": "arrow-7", "type": "arrow" }],
  "nearbyElements": [
    { "id": "rect-2", "distance": 64, "direction": "right" }
  ],
  "overlaps": [
    { "elementId": "arrow-12", "overlapArea": 45, "severity": "minor" }
  ]
}
```

### 需要新增

1. **浏览器端**：用户点击 → 获取选中元素 → 计算渲染信息（textOverflow, overlaps, nearbyElements）→ WS 回传或 POST
2. **Server 端**：`GET/POST /api/selection` 端点缓存最近一次选中
3. **MCP 工具**：
   - `get_selection` — 获取当前选中元素的完整上下文
   - `get_element_context(id, radius)` — 获取任意元素的局部上下文

### 优势对比

| 检测项 | 截图方式 | 结构化方式 |
|--------|---------|-----------|
| 文字截断 | Claude 看图猜 | `textOverflow: true` 精确 |
| 元素重叠 | Claude 看图估算 | `overlaps[].overlapArea` 精确到像素 |
| 箭头穿模 | Claude 看图追踪线条 | overlaps 列表直接给出 |
| 颜色识别 | 可能压缩/色差 | `strokeColor` 绝对精确 |

## 六、工作流目标

```
1. Claude: batch_create_elements → 画初始图
2. 用户: 在浏览器中看，点击"这个菱形有问题"
3. Claude: get_selection → 拿到精确结构化数据
4. Claude: update_element → 精准修改（不改其他元素）
5. Claude: get_element_context → 确认修复后周围没被破坏
6. (可选) get_canvas_screenshot → 人类最终确认
7. export_scene → JSON → LZString 压缩 → .excalidraw.md → Obsidian vault
```

## 七、待讨论

- [ ] `get_element_context` 应该返回哪些字段
- [ ] 浏览器端如何计算 renderedBounds / textOverflow / overlaps
- [ ] VS Code 内置 webview 是否可替代独立浏览器标签页
- [ ] `.excalidraw` → `.excalidraw.md` 格式转换桥具体实现
- [ ] 是否自己实现轻量版，还是基于 mcp_excalidraw 改造

