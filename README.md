# Excalidraw MCP Server & Agent Skill

[![CI](https://github.com/yctimlin/mcp_excalidraw/actions/workflows/ci.yml/badge.svg)](https://github.com/yctimlin/mcp_excalidraw/actions/workflows/ci.yml)
[![Docker Build & Push](https://github.com/yctimlin/mcp_excalidraw/actions/workflows/docker.yml/badge.svg)](https://github.com/yctimlin/mcp_excalidraw/actions/workflows/docker.yml)
[![NPM Version](https://img.shields.io/npm/v/mcp-excalidraw-server)](https://www.npmjs.com/package/mcp-excalidraw-server)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

运行实时 Excalidraw 画布并让 AI 智能体操控它。本仓库提供：

- **MCP Server**：通过 Model Context Protocol 连接（支持 Claude Desktop、Cursor、Codex CLI 等）
- **Agent Skill**：可移植技能包，用于 Claude Code、Codex CLI 等支持 skill 的智能体
- **Obsidian 集成**：通过 Templater/QuickAdd EA 脚本实现 Obsidian 双向同步

关键词：Excalidraw agent skill, Excalidraw MCP server, AI 绘图, Claude Code skill, Codex CLI skill, Claude Desktop MCP, Cursor MCP, Mermaid 转 Excalidraw, Obsidian Excalidraw 集成

## 演示

![MCP Excalidraw Demo](demo.gif)

*AI 智能体通过一句话生成完整架构图（4倍速播放）。[在 YouTube 观看完整视频](https://youtu.be/ufW78Amq5qA)*

## 目录

- [演示](#演示)
- [这是什么](#这是什么)
- [与官方 Excalidraw MCP 的区别](#与官方-excalidraw-mcp-的区别)
- [更新日志](#更新日志)
- [快速开始（本地）](#快速开始本地)
- [快速开始（Docker）](#快速开始docker)
- [使用教程](#使用教程)
  - [教程一：从零创建流程图](#教程一从零创建流程图)
  - [教程二：Mermaid 转 Excalidraw](#教程二mermaid-转-excalidraw)
  - [教程三：迭代式精调闭环](#教程三迭代式精调闭环)
  - [教程四：Obsidian 双向同步](#教程四obsidian-双向同步)
  - [教程五：导出与分享](#教程五导出与分享)
- [功能架构](#功能架构)
- [配置 MCP 客户端](#配置-mcp-客户端)
  - [Claude Desktop](#claude-desktop)
  - [Claude Code](#claude-code)
  - [Cursor](#cursor)
  - [Codex CLI](#codex-cli)
  - [OpenCode](#opencode)
  - [Antigravity (Google)](#antigravity-google)
- [Agent Skill（可选）](#agent-skill可选)
- [图表模板系统](#图表模板系统)
- [MCP 工具（共 30 个）](#mcp-工具共-30-个)
- [测试](#测试)
- [故障排查](#故障排查)
- [已知问题 / TODO](#已知问题--todo)
- [开发](#开发)

## 这是什么

本仓库包含两个独立进程：

- 画布服务器：Web UI + REST API + WebSocket 实时推送（默认 `http://127.0.0.1:3000`）
- MCP 服务器：通过 stdio 暴露 MCP 工具；通过 `EXPRESS_SERVER_URL` 与画布同步

## 与官方 Excalidraw MCP 的区别

Excalidraw 现已推出[官方 MCP](https://github.com/excalidraw/excalidraw-mcp) — 它擅长快速生成图表并内联渲染在聊天中。我们解决的是不同的问题。

| | 官方 Excalidraw MCP | 本项目 |
|---|---|---|
| **方式** | 输入提示词，输出图表（一次性） | 元素级编程控制（30 个工具） |
| **状态** | 无状态 — 每次调用独立 | 持久化实时画布，支持实时同步 |
| **元素 CRUD** | 不支持 | 完整的增删改查，颗粒度到单个元素 |
| **AI 能看到画布** | 不能 | `describe_scene`（结构化文本）+ `get_canvas_screenshot`（图片） |
| **迭代精调** | 不支持 — 只能重新生成整张图 | 画 → 看 → 调 → 再看，逐元素精调 |
| **布局工具** | 无 | `align_elements`、`distribute_elements`、`group / ungroup` |
| **文件读写** | 不支持 | `export_scene` / `import_scene`（.excalidraw JSON） |
| **快照与回滚** | 不支持 | `snapshot_scene` / `restore_snapshot` |
| **Mermaid 转换** | 不支持 | `create_from_mermaid` |
| **分享链接** | 支持 | 支持 — `export_to_excalidraw_url` |
| **设计指南** | `read_me` 速查表 | `read_diagram_guide`（颜色、尺寸、布局、反模式） |
| **视口控制** | 摄像头动画 | `set_viewport`（自适应缩放、元素居中、手动缩放） |
| **实时画布 UI** | 聊天内联渲染 | 独立 Excalidraw 应用，WebSocket 同步 |
| **多智能体** | 单用户 | 多个智能体可同时在同一个画布上绘图 |
| **脱离 MCP 使用** | 不可以 | 可以 — 通过 Agent Skill 自动降级到 REST API |

**一句话总结** — 官方 MCP 生成图表。我们给 AI 智能体一套完整的画布工具箱，让它们能构建、检查和迭代精调图表 — 包括能看到自己画了什么。

## 更新日志

### v2.1 — 架构重构 & Obsidian 集成

- **新增 4 个 MCP 工具**（共 30 个）：`get_selection`、`get_element_context`、`export_to_obsidian`、`import_from_obsidian`
- **Obsidian 双向同步**：在 Obsidian 中选中元素 → AI 编辑 → 导出回去。包含 Templater/QuickAdd EA 脚本和用于解析 `.excalidraw` 文件的 LZString 桥接层。
- **选中反馈闭环**（Phase 2-3）：AI 通过 WebSocket 实时获知你在画布上选中了什么。`get_selection` 返回结构化元素数据；`get_element_context` 提供空间邻近分析（"哪些元素在旁边 / 重叠？"）。
- **图表模板系统**：7 种图表类型专属设计指南（流程图、架构图、ER 图、时序图、思维导图、组织架构图、数据流图），采用 YAML-frontmatter Markdown 文件。`read_diagram_guide` 现支持可选 `template` 参数，按图表类型返回针对性指导。
- **大规模代码重构**（7 阶段计划）：
  - `src/index.ts`：2,451 → 186 行（缩减 92%）— MCP 工具拆分为 30 个独立 handler 文件，Map 路由分发
  - `src/server.ts`：1,237 → 56 行（缩减 95%）— Express 路由拆分为 10 个聚焦模块
  - `frontend/src/App.tsx`：1,071 → 650 行（缩减 39%）— 提取类型、工具函数、hooks
  - 消除 5 处重复代码；零循环依赖
- **47 个单元测试**（vitest）：覆盖 schema、模板、元素转换、文本规范化、空间分析、路径清洗 — 从零开始建立。
- **REST API 全覆盖**：全部 30 个 MCP 工具有对应的 HTTP 端点；Agent Skill 自动检测并降级到 REST API 模式。

### v2.0 — 画布工具箱

- 新增 13 个 MCP 工具（共 26 个）：`get_element`、`clear_canvas`、`export_scene`、`import_scene`、`export_to_image`、`duplicate_elements`、`snapshot_scene`、`restore_snapshot`、`describe_scene`、`get_canvas_screenshot`、`read_diagram_guide`、`export_to_excalidraw_url`、`set_viewport`
- **闭环反馈**：AI 现在可以检查画布（`describe_scene`）并看到它（`get_canvas_screenshot` 返回图片）— 实现迭代精调
- **设计指南**：`read_diagram_guide` 返回最佳实践色板、尺寸规则、布局模式和反模式 — 大幅提升 AI 生成图表质量
- **分享链接**：`export_to_excalidraw_url` 加密场景并上传至 excalidraw.com，返回可分享链接
- **视口控制**：`set_viewport` 支持 `scrollToContent`、`scrollToElementId`、手动缩放/偏移 — 智能体可在创建后自适应图表
- **文件读写**：完整导出/导入 `.excalidraw` JSON 文件
- **快照**：保存和恢复命名的画布状态
- **Skill 降级**：Agent Skill 自动检测 MCP 与 REST API 模式，在 MCP 服务未配置时优雅降级到 HTTP
- 修复全部已知问题：`align_elements` / `distribute_elements` 完整实现、points 类型规范化、移除无效 `label` 类型、移除 HTTP transport 死代码、`ungroup_elements` 失败时报错

### v1.x

- Agent Skill：`skills/excalidraw-skill/`（可移植指令 + 导出/导入及可重复 CRUD 的辅助脚本）
- 更好的测试循环：MCP Inspector CLI 示例 + 浏览器截图检查（`agent-browser`）
- Bug 修复：批量创建现保留元素 ID（修复批量后更新/删除失败）；前端入口修复（`main.tsx`）

## 快速开始（本地）

前置条件：Node >= 18、npm

```bash
npm ci
npm run build
```

终端 1：启动画布
```bash
PORT=3000 npm run canvas
```

> **安全提示：** 服务器默认仅绑定 `127.0.0.1`。如需暴露到网络接口（如 Docker、远程访问），设置 `HOST=0.0.0.0` — 但请确保有网络层访问控制，因为 API 无内置身份验证。

在浏览器中打开 `http://127.0.0.1:3000`。

终端 2：运行 MCP 服务器（stdio）
```bash
EXPRESS_SERVER_URL=http://127.0.0.1:3000 node dist/index.js
```

## 快速开始（Docker）

画布服务器：
```bash
docker run -d -p 3000:3000 --name mcp-excalidraw-canvas ghcr.io/yctimlin/mcp_excalidraw-canvas:latest
```

MCP 服务器（stdio）通常由 MCP 客户端（Claude Desktop / Cursor 等）启动。如需本地容器运行，使用镜像 `ghcr.io/yctimlin/mcp_excalidraw:latest` 并设置 `EXPRESS_SERVER_URL` 指向画布。

## 使用教程

以下教程模拟真实用户与 AI 的交互过程。每一步都展示了 AI 智能体底层调用的 MCP 工具序列。

### 教程一：从零创建流程图

**用户提示词**：*"画一张用户登录流程图：开始 → 输入账号密码 → 校验 → 成功进仪表盘 / 失败显示错误 → 结束"*

**AI 工具调用序列**：

```
步骤1：读取流程图设计指南，获取最佳实践
  → read_diagram_guide(template="Flowchart")
  ← 返回：流程图专用色板、尺寸规则、布局模式

步骤2：清空画布（可选，从头开始）
  → clear_canvas()

步骤3：批量创建全部形状节点
  → batch_create_elements({
      elements: [
        { type: "ellipse", x: 170, y: 20, width: 160, height: 60, text: "开始",
          backgroundColor: "#e3f2fd", strokeColor: "#1976d2" },
        { type: "rectangle", x: 120, y: 130, width: 260, height: 65,
          text: "输入账号\n和密码", backgroundColor: "#fff3e0",
          strokeColor: "#f57c00" },
        { type: "diamond", x: 145, y: 245, width: 210, height: 100,
          text: "账号密码\n是否正确？", backgroundColor: "#fce4ec",
          strokeColor: "#d32f2f" },
        { type: "rectangle", x: 130, y: 395, width: 240, height: 65,
          text: "跳转到\n仪表盘" },
        { type: "rectangle", x: 410, y: 255, width: 190, height: 70,
          text: "显示错误\n信息" },
        { type: "ellipse", x: 170, y: 510, width: 160, height: 60, text: "结束" }
      ]
    })

步骤4：创建连接箭头
  → create_element({ type: "arrow", x: 250, y: 80, points: [[0,0],[0,50]],
      endArrowhead: "arrow" })
  → create_element({ type: "arrow", x: 250, y: 195, points: [[0,0],[0,50]],
      endArrowhead: "arrow" })
  → create_element({ type: "arrow", x: 250, y: 345, points: [[0,0],[0,50]],
      endArrowhead: "arrow", label: { text: "是" } })
  → create_element({ type: "arrow", x: 355, y: 293, points: [[0,0],[55,0]],
      endArrowhead: "arrow", label: { text: "否" } })
  → create_element({ type: "arrow", x: 250, y: 460, points: [[0,0],[0,50]],
      endArrowhead: "arrow" })
  → create_element({ type: "arrow", x: 370, y: 162, points: [[135,123],[0,0]],
      endArrowhead: "arrow", label: { text: "重试" } })

步骤5：检查并精调
  → describe_scene()           // 检查元素数量和位置
  → get_canvas_screenshot()    // 截图查看布局效果

步骤6：导出分享
  → export_scene(filePath="./flowchart.excalidraw")
  → export_to_image(format="png", filePath="./flowchart.png")
```

**最终结果**：一张颜色编码、布局合理的登录流程图，同时保存为 `.excalidraw` 和 `.png`。

---

### 教程二：Mermaid 转 Excalidraw

**用户提示词**：*"把这段 Mermaid 转成 Excalidraw 画布"*

```mermaid
flowchart TD
    A[用户] --> B[负载均衡器]
    B --> C[应用服务器 1]
    B --> D[应用服务器 2]
    C --> E[(数据库)]
    D --> E
```

**AI 工具调用序列**：

```
步骤1：提交 Mermaid 进行转换
  → create_from_mermaid({
      mermaidDiagram: "flowchart TD\n  A[用户] --> B[负载均衡器]...",
      config: { fontSize: 16 }
    })
  ← 前端通过 WebSocket 接收 → 用 @excalidraw/mermaid-to-excalidraw 转换
    → 将元素同步回服务器

步骤2：自适应视口
  → set_viewport({ scrollToContent: true })

步骤3：润色（可选）
  → align_elements(...)        // 对齐同排节点
  → distribute_elements(...)   // 均匀分布间距
  → update_element(id="A", backgroundColor="#e3f2fd", ...) // 统一配色
```

**最终结果**：Mermaid 代码渲染为原生 Excalidraw 元素，可手动编辑或由 AI 进一步精调。

---

### 教程三：迭代式精调闭环

这是本项目独有的"闭环"工作流 — AI 能看到自己画了什么。

**用户提示词**：*"我图中的箭头重叠了，帮我修复。"*

```
步骤1：AI 检查场景
  → describe_scene()
  ← 返回：所有元素的结构化列表，含位置和尺寸

步骤2：AI 获取问题区域的空间上下文
  → get_element_context(elementId="arr-3", radius=200)
  ← 返回：按距离排序的邻近元素列表，带方向标签
    [
      { elementId: "rect-A", distance: 15, direction: "left" },
      { elementId: "rect-B", distance: 50, direction: "bottom" },
      { elementId: "arr-5",  distance: 8,  direction: "right" }
    ]

步骤3：AI 截图可视化判断
  → get_canvas_screenshot()
  ← 返回：base64 PNG 图片 — AI 能"看到"重叠情况

步骤4：AI 提出并应用修复方案
  → update_element(id="arr-3", points=[[0,0],[120,0]])  // 重新路由箭头
  → update_element(id="rect-A", x=350)                    // 移动节点

步骤5：验证修复效果
  → get_canvas_screenshot()  // 确认不再重叠
  → get_element_context(elementId="arr-3", radius=200)  // 重新检查邻近关系
```

**核心价值**：没有 `describe_scene` + `get_canvas_screenshot`，AI 就像闭着眼画图。有了它们，AI 可以像人类一样迭代 — 画 → 看 → 调 → 重复。

---

### 教程四：Obsidian 双向同步

**前置条件**：已安装 Obsidian + Excalidraw 插件、Templater 或 QuickAdd、EA 脚本（配置详见 `skills/excalidraw-skill/references/cheatsheet.md`）。

**用户提示词**：*"把我 Obsidian 画布里选中的元素改成蓝色主题，然后保存回去。"*

```
步骤1：AI 读取你在 Obsidian 中选中的元素
  → get_selection()
  ← 返回：选中元素的完整属性列表
    [
      { id: "elem-1", type: "rectangle", backgroundColor: "#ff0000", ... },
      { id: "elem-2", type: "ellipse", backgroundColor: "#00ff00", ... }
    ]

步骤2：AI 在内存中编辑（此时尚未写入文件）
  → update_element(id="elem-1", backgroundColor="#e3f2fd", strokeColor="#1976d2")
  → update_element(id="elem-2", backgroundColor="#e8f5e9", strokeColor="#388e3c")

步骤3：AI 导出回 Obsidian 文件
  → export_to_obsidian({
      vaultName: "MyVault",
      filePath: "Diagrams/system-architecture.excalidraw",
      elements: [...editedElements],
      mode: "replace-selected"   // 仅替换选中的元素，保留其余部分
    })
  ← Obsidian 文件已更新 — 打开即可看到修改效果
```

**数据流向**：
```
Obsidian EA 脚本               MCP 服务器              Obsidian .excalidraw
      │                             │                          │
      │── POST /api/selection ─────→│                          │
      │   (选中的元素 ID)          │                          │
      │                             │── 读取文件 ─────────────→│
      │                             │←── LZString 解码 ───────│
      │←── 返回选中元素 ──────────│                          │
      │                             │                          │
      │   [AI 编辑元素]            │                          │
      │                             │                          │
      │── POST /api/obsidian/export→│                          │
      │   (编辑后的元素)          │── LZString 编码 ────────→│
      │                             │   写入文件               │
```

---

### 教程五：导出与分享

**用户提示词**：*"把这张图导出为 PNG，再给我一个分享链接。"*

```
步骤1：导出渲染图片
  → export_to_image(format="png", filePath="./architecture.png")
  ← 画布 → 前端渲染 PNG → base64 数据写入磁盘

步骤2：创建可分享的 Excalidraw URL
  → export_to_excalidraw_url()
  ← 前端加密场景 → 上传至 excalidraw.com
  ← 返回：https://excalidraw.com/#json=...

步骤3：保存可编辑场景文件
  → export_scene(filePath="./architecture.excalidraw")
  ← 完整 JSON 场景写入磁盘（可在 Excalidraw 中重新打开或后续导入）
```

---

## 功能架构

### 系统总览

```
┌──────────────────────────────────────────────────────────┐
│                  MCP 客户端（AI 智能体）                  │
│             Claude Desktop / Cursor / Codex               │
└─────────────┬────────────────────────────────────────────┘
              │ stdio (JSON-RPC)
              ▼
┌─────────────────────────────────────────────────────────┐
│                  MCP Server (index.ts)                    │
│  ┌─────────────────────────────────────────────────────┐ │
│  │             Tool Router（Map 路由分发）              │ │
│  │  create_element → handler.ts                        │ │
│  │  update_element → handler.ts                        │ │
│  │  ...（共 30 个 handler）                            │ │
│  └──────────┬──────────────────────────────────────────┘ │
│             │ HTTP (localhost:3000)                       │
└─────────────┼────────────────────────────────────────────┘
              │
              ▼
┌─────────────────────────────────────────────────────────┐
│                 Canvas Server (server.ts)                 │
│  ┌─────────────────────────────────────────────────────┐ │
│  │                Express REST API                      │ │
│  │  /api/elements     元素 CRUD + 批量操作             │ │
│  │  /api/elements/from-mermaid   Mermaid 转换          │ │
│  │  /api/elements/search         空间搜索              │ │
│  │  /api/export       图片导出                         │ │
│  │  /api/snapshots    状态保存/恢复                    │ │
│  │  /api/selection    Obsidian 桥接                    │ │
│  │  /api/viewport     视口控制                         │ │
│  │  /api/sync         实时同步                         │ │
│  │  /api/files        二进制资源                       │ │
│  │  /api/obsidian     EA 脚本导入/导出                 │ │
│  └──────────┬──────────┬───────────────────────────────┘ │
│             │          │                                  │
│     ┌───────▼──┐  ┌────▼──────────┐                      │
│     │ 内存存储 │  │  WebSocket    │                      │
│     │ elements │  │  Server (ws)  │                      │
│     │  files   │  │  broadcast()  │                      │
│     │ snapshots│  │  clients Set  │                      │
│     └──────────┘  └──────┬────────┘                      │
└───────────────────────────┼──────────────────────────────┘
                            │ ws://127.0.0.1:3000
                            ▼
┌─────────────────────────────────────────────────────────┐
│               前端（React + Excalidraw）                  │
│  ┌─────────────────────────────────────────────────────┐ │
│  │  App.tsx                                            │ │
│  │  ├── useWebSocket（重连、心跳）                     │ │
│  │  ├── useAutoSync（防抖同步 → REST API）             │ │
│  │  ├── useSelectionFeedback（选中推送 → 服务器）      │ │
│  │  ├── WebSocket 消息处理                             │ │
│  │  │   ├── mermaid_convert → Excalidraw 元素          │ │
│  │  │   ├── export_image_request → 画布转 PNG/SVG      │ │
│  │  │   ├── element_created/updated/deleted（同步）    │ │
│  │  │   └── initial_elements（全量状态初始化）         │ │
│  │  └── Excalidraw Component                           │ │
│  └─────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

### 数据流：元素创建（端到端）

```
AI 调用 create_element
  │
  ▼
MCP Server (stdio) 接收 JSON-RPC "tools/call"
  │
  ▼
Tool Router 分发到 create-element handler
  │
  ├── 1. Zod schema 校验输入
  ├── 2. 规范化 text → label（绑定文本分离）
  ├── 3. 规范化 fontFamily（5 → "Excalifont, Segoe UI Emoji"）
  ├── 4. 解析箭头绑定（如果是 arrow/line 类型）
  ├── 5. 生成 ID（或使用传入的 ID）
  ├── 6. 存入 Map<string, ServerElement>
  │
  ▼
WebSocket 广播 { type: "element_created", element }
  │
  ▼
前端收到 WS 消息 → 更新 Excalidraw 画布
  │
  ▼
前端自动同步（1.2s 防抖）→ PUT /api/elements/:id
  │   （规范化属性，补充 versionNonce、updated 时间戳）
  │
  ▼
再次广播 → 所有客户端看到规范化后的元素
```

### 目录结构（重构后）

```
src/
├── index.ts                      MCP 服务入口（~180 行）
├── server.ts                     画布服务入口（~56 行）
├── schemas/                      Zod 校验 schema
│   ├── element.schema.ts         CreateElementSchema, UpdateElementSchema
│   ├── operation.schema.ts       编组、对齐、分布 schema
│   └── query.schema.ts           搜索/查询 schema
├── tools/                        MCP 工具定义 + 处理器
│   ├── index.ts                  工具注册表、re-export
│   ├── router.ts                 Map<string, handler> 路由分发
│   ├── context.ts                HandlerContext（依赖注入容器）
│   ├── definitions.ts            全部 30 个工具定义
│   ├── local-crud.ts             共享 CRUD 逻辑
│   └── handlers/                 30 个 handler 文件（每个工具一个）
├── templates/                    图表设计指南模板
│   ├── index.ts                  TemplateRegistry 模板注册中心
│   ├── template-interface.ts     ITemplate 接口
│   ├── guide-base.md             通用设计规范
│   └── *.template.md             7 种图表类型专属指南
├── server/                       Express + WebSocket
│   ├── app.ts                    Express 应用创建 + 中间件
│   ├── websocket.ts              WebSocket 服务器配置
│   ├── store.ts                  共享状态（clients、selection、broadcast）
│   ├── startup.ts                环回保护 + 端口监听
│   └── routes/                   10 个路由模块
├── types/                        TypeScript 类型定义
│   ├── elements.ts               Excalidraw 元素接口
│   ├── server-element.ts         ServerElement、ExcalidrawFile、Snapshot
│   ├── websocket.ts              WebSocket 消息类型
│   ├── api.ts                    API 响应类型
│   └── selection.ts              选中反馈类型
├── utils/                        共享工具函数
│   ├── element-conversion.ts     convertTextToLabel、normalizePoints
│   ├── text-normalize.ts         normalizeLineBreakMarkup
│   ├── spatial.ts                findNearby、方向标签
│   ├── file-path.ts              sanitizeFilePath（防路径穿越）
│   ├── font-normalize.ts         normalizeFontFamily
│   ├── id-generator.ts           generateId
│   ├── arrow-utils.ts            resolveArrowBindings
│   ├── lzstring-bridge.ts        Obsidian .excalidraw 解析/序列化
│   └── logger.ts                 Winston 日志
└── __tests__/                    6 个测试套件，47 个测试用例
```

## 配置 MCP 客户端

MCP 服务器通过 stdio 运行，可配置到任何兼容 MCP 的客户端。以下提供**本地**（需 clone 并构建）和 **Docker**（拉取即用）两种配置方式。

### 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `EXPRESS_SERVER_URL` | 画布服务器的 URL | `http://127.0.0.1:3000` |
| `ENABLE_CANVAS_SYNC` | 启用实时画布同步 | `true` |

---

### Claude Desktop

配置文件位置：
- macOS：`~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows：`%APPDATA%\Claude\claude_desktop_config.json`
- Linux：`~/.config/Claude/claude_desktop_config.json`

**本地（node）**
```json
{
  "mcpServers": {
    "excalidraw": {
      "command": "node",
      "args": ["/absolute/path/to/mcp_excalidraw/dist/index.js"],
      "env": {
        "EXPRESS_SERVER_URL": "http://127.0.0.1:3000",
        "ENABLE_CANVAS_SYNC": "true"
      }
    }
  }
}
```

**Docker**
```json
{
  "mcpServers": {
    "excalidraw": {
      "command": "docker",
      "args": [
        "run", "-i", "--rm",
        "-e", "EXPRESS_SERVER_URL=http://host.docker.internal:3000",
        "-e", "ENABLE_CANVAS_SYNC=true",
        "ghcr.io/yctimlin/mcp_excalidraw:latest"
      ]
    }
  }
}
```

---

### Claude Code

使用 `claude mcp add` 命令注册 MCP 服务器。

**本地（node）** - 用户级（所有项目可用）：
```bash
claude mcp add excalidraw --scope user \
  -e EXPRESS_SERVER_URL=http://127.0.0.1:3000 \
  -e ENABLE_CANVAS_SYNC=true \
  -- node /absolute/path/to/mcp_excalidraw/dist/index.js
```

**本地（node）** - 项目级（通过 `.mcp.json` 共享）：
```bash
claude mcp add excalidraw --scope project \
  -e EXPRESS_SERVER_URL=http://127.0.0.1:3000 \
  -e ENABLE_CANVAS_SYNC=true \
  -- node /absolute/path/to/mcp_excalidraw/dist/index.js
```

**Docker**
```bash
claude mcp add excalidraw --scope user \
  -- docker run -i --rm \
  -e EXPRESS_SERVER_URL=http://host.docker.internal:3000 \
  -e ENABLE_CANVAS_SYNC=true \
  ghcr.io/yctimlin/mcp_excalidraw:latest
```

**管理服务器：**
```bash
claude mcp list              # 列出已配置的服务器
claude mcp remove excalidraw # 移除服务器
```

---

### Cursor

配置位置：项目根目录的 `.cursor/mcp.json`（或 `~/.cursor/mcp.json` 全局配置）

**本地（node）**
```json
{
  "mcpServers": {
    "excalidraw": {
      "command": "node",
      "args": ["/absolute/path/to/mcp_excalidraw/dist/index.js"],
      "env": {
        "EXPRESS_SERVER_URL": "http://127.0.0.1:3000",
        "ENABLE_CANVAS_SYNC": "true"
      }
    }
  }
}
```

**Docker**
```json
{
  "mcpServers": {
    "excalidraw": {
      "command": "docker",
      "args": [
        "run", "-i", "--rm",
        "-e", "EXPRESS_SERVER_URL=http://host.docker.internal:3000",
        "-e", "ENABLE_CANVAS_SYNC=true",
        "ghcr.io/yctimlin/mcp_excalidraw:latest"
      ]
    }
  }
}
```

---

### Codex CLI

使用 `codex mcp add` 命令注册 MCP 服务器。

**本地（node）**
```bash
codex mcp add excalidraw \
  --env EXPRESS_SERVER_URL=http://127.0.0.1:3000 \
  --env ENABLE_CANVAS_SYNC=true \
  -- node /absolute/path/to/mcp_excalidraw/dist/index.js
```

**Docker**
```bash
codex mcp add excalidraw \
  -- docker run -i --rm \
  -e EXPRESS_SERVER_URL=http://host.docker.internal:3000 \
  -e ENABLE_CANVAS_SYNC=true \
  ghcr.io/yctimlin/mcp_excalidraw:latest
```

**管理服务器：**
```bash
codex mcp list              # 列出已配置的服务器
codex mcp remove excalidraw # 移除服务器
```

---

### OpenCode

配置位置：`~/.config/opencode/opencode.json` 或项目级 `opencode.json`

**本地（node）**
```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "excalidraw": {
      "type": "local",
      "command": ["node", "/absolute/path/to/mcp_excalidraw/dist/index.js"],
      "enabled": true,
      "environment": {
        "EXPRESS_SERVER_URL": "http://127.0.0.1:3000",
        "ENABLE_CANVAS_SYNC": "true"
      }
    }
  }
}
```

**Docker**
```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "excalidraw": {
      "type": "local",
      "command": ["docker", "run", "-i", "--rm", "-e", "EXPRESS_SERVER_URL=http://host.docker.internal:3000", "-e", "ENABLE_CANVAS_SYNC=true", "ghcr.io/yctimlin/mcp_excalidraw:latest"],
      "enabled": true
    }
  }
}
```

---

### Antigravity (Google)

配置位置：`~/.gemini/antigravity/mcp_config.json`

**本地（node）**
```json
{
  "mcpServers": {
    "excalidraw": {
      "command": "node",
      "args": ["/absolute/path/to/mcp_excalidraw/dist/index.js"],
      "env": {
        "EXPRESS_SERVER_URL": "http://127.0.0.1:3000",
        "ENABLE_CANVAS_SYNC": "true"
      }
    }
  }
}
```

**Docker**
```json
{
  "mcpServers": {
    "excalidraw": {
      "command": "docker",
      "args": [
        "run", "-i", "--rm",
        "-e", "EXPRESS_SERVER_URL=http://host.docker.internal:3000",
        "-e", "ENABLE_CANVAS_SYNC=true",
        "ghcr.io/yctimlin/mcp_excalidraw:latest"
      ]
    }
  }
}
```

---

### 注意事项

- **Docker 网络**：使用 `host.docker.internal` 访问宿主机上运行的画布服务器。在 Linux 上可能需要 `--add-host=host.docker.internal:host-gateway` 或使用 `172.17.0.1`。
- **画布服务器**：必须先于 MCP 服务器启动。本地用 `npm run canvas` 启动，Docker 用 `docker run -d -p 3000:3000 ghcr.io/yctimlin/mcp_excalidraw-canvas:latest`。
- **绝对路径**：本地 node 配置中，将 `/absolute/path/to/mcp_excalidraw` 替换为实际 clone 并构建的路径。
- **内存存储**：画布服务器将元素存储在内存中。重启服务器会清空全部元素。如需持久化请使用导出/导入脚本。

## Agent Skill（可选）

本仓库在 `skills/excalidraw-skill/` 中包含一个 Skill，提供：

- **工作流手册**（`SKILL.md`）：绘图、精调和导出图表的逐步指导
- **速查表**（`references/cheatsheet.md`）：MCP 工具和 REST API 参考
- **辅助脚本**（`scripts/*.cjs`）：导出、导入、清空、健康检查、CRUD 操作

Skill 通过为 AI 智能体提供结构化工作流来补充 MCP 服务器。

### 安装 Skill（以 Codex CLI 为例）

```bash
mkdir -p ~/.codex/skills
cp -R skills/excalidraw-skill ~/.codex/skills/excalidraw-skill
```

更新已有安装时，先删除旧目录（`rm -rf ~/.codex/skills/excalidraw-skill`）再重新拷贝。

### 安装 Skill（Claude Code）

**用户级**（所有项目可用）：
```bash
mkdir -p ~/.claude/skills
cp -R skills/excalidraw-skill ~/.claude/skills/excalidraw-skill
```

**项目级**（限定特定项目，可提交到仓库）：
```bash
mkdir -p /path/to/your/project/.claude/skills
cp -R skills/excalidraw-skill /path/to/your/project/.claude/skills/excalidraw-skill
```

在 Claude Code 中通过 `/excalidraw-skill` 调用。

### 使用 Skill 脚本

所有脚本遵循 `EXPRESS_SERVER_URL`（默认 `http://127.0.0.1:3000`）或接受 `--url` 参数。

```bash
EXPRESS_SERVER_URL=http://127.0.0.1:3000 node skills/excalidraw-skill/scripts/healthcheck.cjs
EXPRESS_SERVER_URL=http://127.0.0.1:3000 node skills/excalidraw-skill/scripts/export-elements.cjs --out diagram.elements.json
EXPRESS_SERVER_URL=http://127.0.0.1:3000 node skills/excalidraw-skill/scripts/import-elements.cjs --in diagram.elements.json --mode batch
```

### Skill 适用场景

- 仓库工作流：导出元素为 JSON，提交到仓库，后续重新导入
- 可靠重构：清空 + 以 `sync` 模式重新导入，使画布与文件匹配
- 自动化冒烟测试：创建/更新/删除已知元素来验证部署
- 可重复图表：维护元素 JSON 片段库并导入

详见 `skills/excalidraw-skill/SKILL.md` 和 `skills/excalidraw-skill/references/cheatsheet.md`。

## 图表模板系统

模板系统为 AI 智能体提供图表类型专属设计指南，帮助生成样式统一、布局合理的图表。每个模板用带 YAML frontmatter 的 Markdown 文件编写，非开发人员也可轻松贡献新图表类型。

### 工作原理

```
AI 调用 read_diagram_guide(template="Flowchart")
  │
  ▼
TemplateRegistry 从 src/templates/ 加载全部 .template.md 文件
  │
  ├── 解析 YAML frontmatter 获取元数据（名称、描述、分类）
  ├── 拼接 guide-base.md（通用规范）+ 具体模板
  └── 返回组合后的指南文本
```

### 可用模板

| 模板 | 分类 | 说明 |
|------|------|------|
| `General Design Guide` | 通用 | 通用规范：色板、尺寸、布局、反模式 |
| `Flowchart` | 流程图 | 判定菱形、处理矩形、开始/结束终止符 |
| `Architecture Diagram` | 架构图 | 分层、服务框、数据存储、网络边界 |
| `ER Diagram` | ER 图 | 实体、属性、关系、基数符号 |
| `Sequence Diagram` | 时序图 | 生命线、激活条、同步/异步消息 |
| `Mind Map` | 思维导图 | 放射性布局、层级、颜色分组、分支 |
| `Org Chart` | 组织架构图 | 层级节点、汇报线、部门分组 |
| `Data Flow Diagram` | 数据流图 | 外部实体、处理过程、数据存储、数据流 |

### 模板文件格式

```markdown
---
name: "Flowchart"
description: "流程图专用布局、节点类型、颜色和路由指南"
category: "flowchart"
---

# 流程图设计指南

## 节点类型
- **开始/结束**：ellipse, 160×60, 蓝色 (#e3f2fd / #1976d2)
- **处理步骤**：rectangle, 240×65, 橙色 (#fff3e0 / #f57c00)
- **判定**：diamond, 200×100, 粉色 (#fce4ec / #d32f2f)
...
```

### 添加新模板

1. 创建 `src/templates/<your-template>.template.md`，填入 YAML frontmatter
2. 重新构建：`npm run build`（自动将 .md 文件拷贝到 `dist/templates/`）
3. AI 智能体即可调用 `read_diagram_guide(template="Your Template")`

## MCP 工具（共 30 个）

| 分类 | 工具 |
|------|------|
| **元素 CRUD** | `create_element`、`get_element`、`update_element`、`delete_element`、`query_elements`、`batch_create_elements`、`duplicate_elements` |
| **布局** | `align_elements`、`distribute_elements`、`group_elements`、`ungroup_elements`、`lock_elements`、`unlock_elements` |
| **场景感知** | `describe_scene`、`get_canvas_screenshot`、`get_selection`、`get_element_context` |
| **文件读写** | `export_scene`、`import_scene`、`export_to_image`、`export_to_excalidraw_url`、`create_from_mermaid` |
| **状态管理** | `clear_canvas`、`snapshot_scene`、`restore_snapshot` |
| **视口** | `set_viewport` |
| **设计指南** | `read_diagram_guide` |
| **Obsidian 集成** | `export_to_obsidian`、`import_from_obsidian` |
| **资源** | `get_resource` |

完整 schema 可通过 `tools/list` 发现，或查看 `skills/excalidraw-skill/references/cheatsheet.md`。

## 测试

### 单元测试（vitest）

```bash
npm test                # 运行全部 47 个测试
npm run test:watch      # 开发监听模式
```

| 测试套件 | 覆盖范围 |
|----------|----------|
| `schemas.test.ts` | Zod 校验：CreateElementSchema（7 个）、UpdateElementSchema（5 个） |
| `templates.test.ts` | TemplateRegistry：加载、查询、fallback、字段校验（7 个） |
| `spatial.test.ts` | `findNearby`：邻近搜索、方向标签、排序、边界情况（6 个） |
| `element-conversion.test.ts` | `normalizePoints` + `convertTextToLabel`：9 个测试 |
| `text-normalize.test.ts` | `<br>` 转换、大小写不敏感、边界情况：8 个测试 |
| `file-path.test.ts` | `sanitizeFilePath`：路径穿越拦截、合法路径：5 个测试 |

### 画布冒烟测试（HTTP）

```bash
curl http://127.0.0.1:3000/
curl http://127.0.0.1:3000/api/elements
```

### 本地绑定回归测试

```bash
npm run test:bind
```

### MCP 冒烟测试（MCP Inspector）

列出工具：
```bash
npx @modelcontextprotocol/inspector --cli \
  -e EXPRESS_SERVER_URL=http://127.0.0.1:3000 \
  -e ENABLE_CANVAS_SYNC=true -- \
  node dist/index.js --method tools/list
```

创建矩形：
```bash
npx @modelcontextprotocol/inspector --cli \
  -e EXPRESS_SERVER_URL=http://127.0.0.1:3000 \
  -e ENABLE_CANVAS_SYNC=true -- \
  node dist/index.js --method tools/call --tool-name create_element \
  --tool-arg type=rectangle --tool-arg x=100 --tool-arg y=100 \
  --tool-arg width=300 --tool-arg height=200
```

### 前端截图（agent-browser）

如果你使用 `agent-browser` 进行 UI 检查：
```bash
agent-browser install
agent-browser open http://127.0.0.1:3000
agent-browser wait --load networkidle
agent-browser screenshot /tmp/canvas.png
```

## 故障排查

- 画布不更新：确认 `EXPRESS_SERVER_URL` 指向正在运行的画布服务器
- 批量创建后更新/删除失败：确保构建版本包含批量 ID 保留修复（PR #34 合并）

## 已知问题 / TODO

v2.0 已修复全部此前列出的 bug。剩余事项：

- [ ] **持久化存储**：元素存储在内存中 — 重启服务器会清空全部内容。可使用 `export_scene` / snapshots 作为变通方案
- [ ] **图片导出需要浏览器**：`export_to_image` 和 `get_canvas_screenshot` 依赖前端进行实际渲染。画布 UI 必须在浏览器中打开

欢迎贡献！

## 开发

```bash
npm run type-check    # 类型检查（零错误）
npm run build         # 构建前端 + 后端
npm test              # 47 个单元测试
npm run test:watch    # 监听模式
npm run dev           # 热重载开发模式（concurrently tsc --watch + vite）
```

### 项目统计（重构后）

| 指标 | 重构前 | 重构后 |
|------|--------|--------|
| `src/index.ts` | 2,451 行 | 186 行 |
| `src/server.ts` | 1,237 行 | 56 行 |
| `frontend/src/App.tsx` | 1,071 行 | 650 行 |
| 重复代码位置 | 5 处 | 0 处 |
| 单元测试 | 0 | 47 |
| 循环依赖 | 0 | 0 |
| MCP 工具数 | 26 | 30 |
| 图表模板数 | 0 | 8（1 份通用 + 7 种类型） |
