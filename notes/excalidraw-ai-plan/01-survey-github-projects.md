# Excalidraw AI 工具架构规划

> 2026-05-27 讨论记录，后续继续迭代

## 一、背景

使用 Obsidian + Excalidraw 插件做日常逻辑图/架构图，手绘效率瓶颈在"思路清晰后还需一步步鼠标拖拽"。目标：让 Claude 具备直接编辑 `.excalidraw.md` 文件的能力，或通过 MCP 工具操控画布。

## 二、三个 GitHub 项目深度对比

### 2.1 axton-obsidian-visual-skills

**仓库**：[axtonliu/axton-obsidian-visual-skills](https://github.com/axtonliu/axton-obsidian-visual-skills) · ⭐2,800+ · MIT

**原理**：纯 Prompt 工程，零代码。一个 Claude Code Skill（SKILL.md + 参考文档），Claude 根据 Prompt 指令手写完整的 Excalidraw JSON，然后套上 Markdown 壳（frontmatter + `%%` 标记块），用 Write 工具落到 Obsidian vault。

**产物格式**：`.excalidraw.md`，与 Obsidian Excalidraw 插件原生兼容。

**工作流**：描述需求 → Claude 算坐标写 JSON → 生成 `.excalidraw.md` → 在 Obsidian 里打开 → 手动修改。

**支持的图类型**（8种）：Flowchart、Mind Map、Hierarchy、Relationship、Comparison、Timeline、Matrix、Freeform。

**可取之处**：

1. **Obsidian 原生兼容**：这是它最独特的优势。产物直接是 `.excalidraw.md`，落在 vault 里就能用，不需要任何格式转换。对 Obsidian 用户来说是零摩擦的体验。

2. **Prompt 工程做得很细致**：
   - 坐标系统说明（原点左上角，x 右 y 下）
   - 文本居中公式：`estimatedWidth = text.length * fontSize * 0.5`（拉丁）/ `* 1.0`（CJK）
   - 图形最小尺寸、间距要求（20-30px）、画布边界（0-1200 × 0-800）
   - 中文字符替换规则（`"` → `『』`，`()` → `「」`）防止 JSON 解析错误
   - 明确的触发关键词（中文：`画图`/`流程图`/`思维导图`，英文：`Excalidraw`/`flowchart`）

3. **多输出模式**：Obsidian 模式（`.md`）、标准模式（`.excalidraw`）、动画模式（带 `customData.animate`）。

4. **配套完整**：同时提供 Mermaid 和 Canvas 两个 Skill，三件套覆盖 Obsidian 所有可视化需求。

5. **安装极简**：一行 `cp -r` 到 `~/.claude/skills/`，零依赖，不需要起服务。

**硬伤**：

1. **盲画**：Claude 心算坐标，没有视觉反馈。复杂的图大概率布局混乱。
2. **无修改能力**：不满意只能全部重新生成，不能针对单个元素调整。
3. **布局质量依赖模型版本**：不同模型的空间推理能力差异很大，没有算法兜底。
4. **文本居中是近似值**：手写字体不是等宽的，公式估算不可靠。

**适用场景**：快速画草图、简单流程图、一次性生成后手动调整的情况。

---

### 2.2 agent-canvas (WHQ25)

**仓库**：[WHQ25/agent-canvas](https://github.com/WHQ25/agent-canvas) · v0.13.0 · MIT

**原理**：TypeScript 单体仓库（Turborepo），三层架构：

```
CLI (Commander.js)  ←→  CLI Server (WebSocket relay)  ←→  Browser Excalidraw
```

Claude 通过 CLI 命令操控画布（`agent-canvas add-shape -t rectangle -x 100 -y 100 -w 200 -h 100 -l "Hello"`），每条命令约 30-80 tokens。CLI 通过 WebSocket 连接服务器，服务器中继到浏览器，浏览器用 `@excalidraw/excalidraw` 实际渲染。

**产物格式**：`.excalidraw`（纯 JSON），存储在浏览器 IndexedDB 中。

**Token 效率核心机制**：
- CLI 参数名极短（`-t`、`-x`、`-y`、`-w`、`-h`、`-l`）
- 服务器端自动补全 Excalidraw 内部字段（`version`、`seed`、`versionNonce`、`boundElements` 等），Claude 不需要生成这些
- TOON 格式读取：`read` 命令输出紧凑格式，约为完整 JSON 的 7%

**命令体系**：
- 绘图：`add-shape`、`add-text`、`add-line`、`add-arrow`、`add-polygon`、`add-image`
- 编辑：`delete-elements`、`rotate-elements`、`move-elements`、`resize-elements`
- 管理：`read`、`save`、`export`、`clear`、`list`、`new`、`use`
- 组织：`group-elements`、`ungroup-element`、`create-folder`、`delete-folder`

**可取之处**：

1. **Token 效率设计**：CLI 命令比手写 JSON 省约 90% Token。`add-shape -t rectangle -x 100 -y 100 -w 300 -h 200` 只需 ~20 tokens，而等效 JSON 需要 ~500 tokens。

2. **实时双向画布**：浏览器画布和 CLI 通过 WebSocket 双向同步。Claude 画的你立刻看到，你手动改的 Claude 也能读到。

3. **多画布管理**：支持 list/new/use/rename 多个画布，通过 IndexedDB + localStorage 管理。

4. **命令行链式操作**：`&&` 连接多条命令，适合批量操作。

5. **依赖注入架构**：每个命令函数接受 `deps` 对象，可以模拟 WebSocket 连接做测试。

6. **TOON 紧凑格式**：自定义的紧凑场景格式，比完整 JSON 小约 93%。

**硬伤**：

1. **不在 Obsidian 生态里**：独立的浏览器画布，产物需要手动 export 再导入 Obsidian。
2. **没有自动布局**：Claude 仍需手动算坐标，只是换成了 CLI 参数形式。
3. **浏览器必须一直开着**：没浏览器就画不了，服务器必须常驻。
4. **无设计指南**：没有类似 mcp_excalidraw 的 read_diagram_guide，Claude 缺少配色/排版参考。
5. **无快照/回滚**：不支持 snapshot/restore，实验性修改不可逆。
6. **无元素级上下文查询**：没有 `get_element_context` 或选中反馈。

**适用场景**：需要快速、省 Token 地画图，且浏览器可以一直开着的场景。更偏向 AI agent 自主绘图而非人机协作。

---

### 2.3 mcp_excalidraw (yctimlin)

**仓库**：[yctimlin/mcp_excalidraw](https://github.com/yctimlin/mcp_excalidraw) · v2.0 · MIT

**原理**：双进程架构：

```
Claude Code ──MCP stdio──→ MCP Server (index.ts)
                                │ HTTP REST
                                ▼
                          Canvas Server (server.ts)
                           Express + WebSocket
                                │ WS broadcast
                                ▼
                          浏览器 (React + @excalidraw/excalidraw)
```

- MCP Server 暴露 26 个工具，通过 Zod 校验参数，然后通过 HTTP 调用 Canvas Server
- Canvas Server 在内存中维护元素 Map，同时通过 WebSocket 广播变更给浏览器
- 浏览器加载 Excalidraw React 组件，支持实时渲染、手动编辑、截图导出、Mermaid 转换

**产物格式**：`.excalidraw`（纯 JSON），通过 `export_scene` 导出。

**26 个 MCP 工具全览**：

| 类别 | 工具 | 用途 |
|------|------|------|
| 元素 CRUD | `create_element`, `get_element`, `update_element`, `delete_element`, `query_elements`, `batch_create_elements`, `duplicate_elements` | 完整元素生命周期管理 |
| 布局 | `align_elements`, `distribute_elements`, `group_elements`, `ungroup_elements`, `lock_elements`, `unlock_elements` | 对齐/分布/分组 |
| 场景感知 | `describe_scene`, `get_canvas_screenshot` | 结构化文本 + PNG 截图双重反馈 |
| 文件 I/O | `export_scene`, `import_scene`, `export_to_image`, `export_to_excalidraw_url`, `create_from_mermaid` | 导入导出全格式 |
| 状态管理 | `clear_canvas`, `snapshot_scene`, `restore_snapshot` | 快照回滚 |
| 视口 | `set_viewport` | 自动缩放/居中/定位元素 |
| 设计指南 | `read_diagram_guide` | 配色/尺寸/布局规范 |
| 资源 | `get_resource` | 获取场景/库/主题 |

**可取之处**：

1. **反馈闭环最完整**：
   - `describe_scene` 返回结构化文本（元素 ID/类型/坐标/文字/颜色/连线），Claude 精确知道每个元素的位置和属性
   - `get_canvas_screenshot` 返回 PNG 图片，Claude 用视觉能力检查渲染效果
   - 两者结合形成"结构化定位 + 视觉验证"的双重反馈

2. **元素级精准编辑**：通过 ID 定位单个元素，`update_element(id, {width: 200})` 只改一个属性，不影响其他元素。`get_element(id)` 可以读取单个元素的完整状态。

3. **箭头自动绑定**：`resolveArrowBindings` 在服务端计算箭头与形状边缘的交点，支持矩形（边缘相交）、椭圆（参数方程）、菱形（旋转正方形几何）。Claude 只需传 `startElementId` / `endElementId`，箭头路径自动算。

4. **设计指南内置**：`read_diagram_guide` 返回完整的配色方案（stroke + fill 8 对）、尺寸规则、布局模式、反模式清单、各类型图模板（架构图/流程图/ER 图）。

5. **快照回滚**：`snapshot_scene` / `restore_snapshot` 支持命名快照，实验性修改可以随时回滚。

6. **批量创建**：`batch_create_elements` 一次调用创建整套图（形状 + 箭头 + 文本），减少 MCP 往返次数。

7. **Quality Checklist 机制**：Skill 文件中内置了 7 项质量检查清单（文字截断、重叠、箭头穿模、间距、可读性等），Claude 截图后逐项自查。

8. **Skill + MCP 双模式**：有 Skill 文件提供工作流指南和 cheatsheet，也有 MCP 工具提供编程接口。Skill 是给 Claude 看的"说明书"，MCP 是实际操作的工具套件。

**硬伤**：

1. **产物不是 `.excalidraw.md`**：导出的是标准 `.excalidraw`（纯 JSON），需要额外转换才能在 Obsidian 中使用。
2. **架构较重**：双进程 + 浏览器，配置门槛比 axton 高不少。
3. **内存存储**：Canvas Server 重启元素全丢，需要手动 export 持久化。
4. **截图依赖浏览器**：`get_canvas_screenshot` 和 `export_to_image` 都需要浏览器开着。

**适用场景**：需要迭代式精细绘图、人机协作白板、复杂架构图需要多次调整的情况。

---

### 2.4 三者关键决策对比

```
维度              axton              agent-canvas        mcp_excalidraw
─────────────────────────────────────────────────────────────────────────
输出产物          .excalidraw.md    .excalidraw         .excalidraw
                  ✅ Obsidian 原生   ❌ 需转换            ❌ 需转换

实现原理          纯 Prompt          CLI + WS 服务       MCP + HTTP + WS
                  零代码, 零依赖     独立服务器            双进程服务器

Token 效率        ❌ ~500/shape     ✅ ~30-80/cmd       ✅ batch 模式高效
                  手写全部 JSON      短 CLI 参数          一次调用全图

反馈闭环          ❌ 盲画            ⚠️ 可见但无结构化    ✅ 截图 + describe
                  无验证             画布上能看到          结构化 + 视觉双重

元素编辑          ❌ 全量重生成      ✅ CLI 命令          ✅ 完整 CRUD
                                                       ID 定位精准修改

设计规范          ⚠️ Prompt 内置     ❌ 无                ✅ read_diagram_guide
                  基础间距规则                            完整配色排版指南

快照回滚          ❌               ❌                   ✅ snapshot/restore

中文支持          ✅ 特化处理        ❌ 无                ❌ 无
                  公式/替换规则

入门门槛          ⭐ 极低            ⭐⭐ 中              ⭐⭐⭐ 较高
                  cp 一个目录       需起服务+浏览器       需配 MCP + 起服务

人机协作          ❌ 无              ⚠️ 被动可见          ✅ Skill 有完整
                                                       工作流指导
```

### 2.5 三国各取所长的融合构想

从三个项目中各取最好的部分，组合成最终方案：

| 来源 | 借鉴项 | 理由 |
|------|--------|------|
| **axton** | Obsidian `.excalidraw.md` 格式 | 最终产物必须是这个格式，原生兼容 Obsidian |
| **axton** | Prompt 中的中文处理规则 | 字符替换（`"`→`『』`）、CJK 宽度估算 |
| **axton** | Skill 触发关键词设计 | 中文自然语言触发 |
| **agent-canvas** | Token 效率思路（短参数 + 服务端补全字段） | MCP 的 `batch_create_elements` 已经做到类似效果 |
| **agent-canvas** | 多画布管理概念 | 同时支持多个图 |
| **mcp_excalidraw** | 26 个 MCP 工具体系 | 完整 CRUD + 布局 + 状态管理 |
| **mcp_excalidraw** | 反馈闭环（describe + screenshot） | 核心能力，保留并增强 |
| **mcp_excalidraw** | 箭头自动绑定 | 服务端算几何，Claude 只传 ID |
| **mcp_excalidraw** | Quality Checklist | Claude 自查机制 |
| **mcp_excalidraw** | 快照回滚 | 实验性修改的安全网 |
| **mcp_excalidraw** | 设计指南 `read_diagram_guide` | 内置配色/排版规范 |
| **新增方案** | 结构化选中反馈 | 取代截图为主反馈通道，精确到像素级 |
| **新增方案** | `.excalidraw` → `.excalidraw.md` 转换桥 | 填补 mcp_excalidraw 和 Obsidian 之间的缝隙 |

**选定基础：mcp_excalidraw**，理由：
- 反馈闭环最完整（截图 + 结构化描述）
- 元素级精准编辑能力最强
- MCP 协议 Token 效率优于手写全量 JSON
- 箭头自动绑定、快照回滚、设计指南是其他两个没有的护城河

