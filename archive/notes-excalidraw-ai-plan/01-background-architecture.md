# 背景、选型与架构

> 2026-05-27 调研，2026-07-10 更新状态

目标：让 Claude 直接编辑 `.excalidraw.md`，实现"选中元素 → 自然语言 → AI 精准修改"。

---

## 选型：三个备选项目对比

| 项目 | 原理 | 产物 | 亮点 |
|------|------|------|------|
| **axton-obsidian-visual-skills** | 纯 Prompt 工程，Claude 手写 JSON | `.excalidraw.md` | Obsidian 原生兼容，零依赖 |
| **agent-canvas** | CLI + WebSocket + 浏览器 | `.excalidraw` | Token 效率极高（~30/cmd） |
| **mcp_excalidraw** | MCP stdio + HTTP + WS 双进程 | `.excalidraw` | 26 MCP 工具，截图+结构化双重反馈，元素级编辑 |

```
维度              axton              agent-canvas        mcp_excalidraw
─────────────────────────────────────────────────────────────────────────
输出产物          .excalidraw.md    .excalidraw         .excalidraw
                  ✅ Obsidian 原生   ❌ 需转换            ❌ 需转换

反馈闭环          ❌ 盲画            ⚠️ 可见但无结构化    ✅ 截图 + describe
元素编辑          ❌ 全量重生成      ✅ CLI 命令          ✅ 完整 CRUD + ID 定位
快照回滚          ❌               ❌                   ✅ snapshot/restore
设计规范          ⚠️ Prompt 内置     ❌ 无                ✅ read_diagram_guide
```

**选定 mcp_excalidraw** 为底座。

---

## mcp_excalidraw 架构

```
Claude Code
    │ MCP stdio
    ▼
MCP Server (index.ts) ──WS broadcast──→ 浏览器 (React + Excalidraw)
    │ 内存 Map 存元素
    │ resolveArrowBindings (矩形/菱形/椭圆边缘计算)
    ▼
用户看到画布
```

### 工具矩阵

| 类别 | 工具 |
|------|------|
| 元素 CRUD | create_element, get_element, update_element, delete_element, query_elements, batch_create_elements, duplicate_elements |
| 布局 | align_elements, distribute_elements, group/ungroup_elements, lock/unlock_elements |
| 场景感知 | describe_scene (结构化文本), get_canvas_screenshot (PNG) |
| 文件 I/O | export_scene, import_scene, export_to_image, export_to_excalidraw_url, create_from_mermaid |
| 状态管理 | clear_canvas, snapshot_scene, restore_snapshot |
| 视口/样式 | set_viewport, set_canvas_font, apply_style_preset, list_style_presets |
| 设计指南 | read_diagram_guide |

### 箭头自动绑定

`resolveArrowBindings` 服务端计算箭头与形状边缘交点。Claude 只需传 `startElementId` / `endElementId`。

---

## 已完成的改造

**简化方案** ✅ — 合并双进程，HTTP 主链路走内部函数调用，WS 按需同步。

**结构化选中反馈** ✅ — 点击元素 → 回传渲染数据（textOverflow / overlaps / renderedBounds）。MCP 工具：`get_selection`、`get_element_context`。

**标准工作流** ✅ —
```
1. batch_create_elements → 画初始图
2. 用户点击 → get_selection 获取精确数据
3. update_element(id, {...}) → 精准修改
4. get_element_context → 确认周围未被破坏
5. export_scene → .excalidraw.md → Obsidian vault
```

---

## 融合借鉴清单

| 来源 | 借鉴项 | 状态 |
|------|--------|------|
| **axton** | Obsidian `.excalidraw.md` 格式 | ✅ P4 已实现 |
| **axton** | 中文处理规则（字符替换、CJK 宽度估算） | ⬜ |
| **axton** | Skill 触发关键词 | ⚠️ 部分 |
| **agent-canvas** | Token 效率（短参数 + 服务端补全） | ✅ batch_create |
| **agent-canvas** | 多画布管理 | ⬜ |
| **mcp_excalidraw** | 26 MCP 工具体系、反馈闭环、箭头绑定、质检、快照 | ✅ |
| **新增** | 结构化选中反馈、`.excalidraw` ↔ `.excalidraw.md` 转换桥 | ✅ |

## 待讨论

- [ ] VS Code 内置 webview 替代独立浏览器

> 更多未完成任务见 [TODO.md](TODO.md)
