# 备选方案记录

> 每个 Phase 步骤的备选思路、选择原因、放弃理由。保留供后续讨论时回溯。

---

## Phase 1：基础连通验证

### 1.4.1 克隆与安装方式

| 方案 | 做法 | 选否原因 |
|------|------|---------|
| **✅ 从本地 zip 解压** | `unzip mcp_excalidraw-main.zip` | 当前方案。GitHub 直连被墙，zip 是最可靠的获取方式 |
| 从 git clone | `git clone https://github.com/yctimlin/mcp_excalidraw.git` | 网络不可用 |
| npx 直接运行 | `npx mcp-excalidraw-server` | npm 包可能不是最新版，且我们需要修改源码，不能走 npx |

### 1.4.2 HTTP 调用链分析方法

| 方案 | 做法 | 选否原因 |
|------|------|---------|
| **✅ 手动 grep + 列表** | 搜索 `fetch(` / `syncToCanvas` / 6 个辅助函数位置 | ~50 行变动量，手动列表足够清晰 |
| 自动 grep 脚本 | 写脚本提取所有 HTTP 调用位置 | 为 50 行改动写自动化过度 |
| 运行时 mock 捕获 | Mock HTTP 层，运行时发现遗漏调用 | 兜底方案。可以等改动完成后跑一次验证 |

### 1.4.3 合并双进程——这是最关键的选择点

| 方案 | 做法 | 选否原因 |
|------|------|---------|
| **✅ 进程内合并** | `index.ts` 直接 import `elements` Map 和 `resolveArrowBindings`，HTTP 调用变函数调用 | **首选**。改动量最小（~50行），消除跨进程序列化开销，保留 REST 端点做 fallback |
| HTTP keep-alive | 保持双进程，但用 `http.Agent({keepAlive: true})` 减少 TCP 握手 | **可作为 L1 回退**。如果合并遇到循环依赖等 TS 编译难题，这是零架构变动的降级方案 |
| Unix domain socket | 双进程走 Unix socket 而非 TCP loopback | Windows 不支持 Unix socket（需 Named Pipes），跨平台复杂 |
| shared memory（LMDB） | 双进程共享 LMDB 或 mmap 存储 | 为单一 Map 引入数据库完全过度，且双 Node 进程的同步是个坑 |
| **换 agent-canvas 做基座** | 用 WHQ25/agent-canvas 替代 mcp_excalidraw | **放弃**。agent-canvas 已经是单进程（省了合并工作），但缺少 26 个 MCP 工具、箭头绑定、快照回滚、设计指南。重建这些需要 500-1000+ 行，比合并多 10 倍工作量 |

### 1.4.4 WebSocket 降级策略

| 方案 | 做法 | 选否原因 |
|------|------|---------|
| **✅ 按需同步** | 删除 create/update/delete 中的 `broadcast()`，只保留截图/导出前的全量推送 | 改动最小，满足当前需求（不需要实时预览） |
| 节流广播 | 保持 broadcast 但用 100ms throttle 合并消息 | 如果未来需要"人看着画布实时见证 AI 画图"，改为这个方案即可 |
| Server-Sent Events (SSE) | 用 SSE 替代 WS 做浏览器单向推送 | SSE 更简单，但没有双向能力——Phase 2 需要浏览器→服务器的选中回传，WS 仍是必需的 |
| 轮询 | 浏览器 `setInterval` 500ms GET `/api/elements` | 浪费带宽，不推荐 |

---

## Phase 2：结构化选中反馈

### 2.4.1 浏览器端选中事件监听

| 方案 | 做法 | 选否原因 |
|------|------|---------|
| **✅ Excalidraw 原生 `onSelectionChange`** | Excalidraw React 组件暴露的专用回调，只在选中变化时触发 | **首选**。无需过滤，无冗余计算，零误触发 |
| `onChange` + 手动过滤 | 监听通用 `onChange`，手动检测 `appState.selectedElementIds` 是否变化 | **备选**。如果 `onSelectionChange` 在 mcp_excalidraw 用的 Excalidraw 版本中不可用，回退到此方案。需要 300ms debounce |
| 指针事件 + hit-test | 监听 canvas DOM 的 `pointerdown`，手动判断点击位置命中哪个元素 | 移植性好（不依赖 Excalidraw API），但需要自己实现 hit-test 逻辑。仅当上面两个都不行时考虑 |
| 定时轮询 | `setInterval` 100ms 检查选中状态 | 浪费资源，基本不推荐 |
| **参照 tldraw**：`TargetShapeTool.tsx` 用 `editor.getShapeAtPoint()` 做 hit-test，这是不同的 API 体系 | | |

### 2.4.2 元素类型定义方式

| 方案 | 做法 | 选否原因 |
|------|------|---------|
| **✅ TypeScript interface** | `interface SimpleExcalidrawElement { ... }` | 轻量，类型检查在编译期完成 |
| Zod schema | 参照 tldraw `FocusedShape.ts` 用 Zod 定义，有运行时校验 | **备选增强**。如果浏览器发的数据格式不稳定，加 Zod 可以在 Server 端拦截脏数据。当前先 interface，需要时再套 Zod |
| JSON Schema | 用 JSON Schema 定义，不依赖 Zod | 多一层工具依赖，不如直接用 TS 或 Zod |

### 2.4.3 渲染信息计算——textOverflow 测量

| 方案 | 做法 | 选否原因 |
|------|------|---------|
| **✅ Canvas `ctx.measureText()`** | 创建隐藏 `<canvas>`，设置 `ctx.font`，调用 `measureText()` | 简单，浏览器原生 API，大多数情况下足够准确 |
| SVG `getComputedTextLength()` | 创建隐藏 `<svg><text>`，读取长度 | 字体回落（fallback）更准确，但需 DOM 插入。如果 Excalidraw 手写字体的 `measureText` 和实际渲染偏差大，切换到这个方案 |
| Excalidraw 内部 API | 调用 `@excalidraw/excalidraw` 的 `getLineWidth()` / `calculateTextWidth()` | **最准确**（和 Excalidraw 自己的渲染一致），但 API 不一定是 public，版本升级可能断裂。仅当前两个方案都有偏差时考虑 |

### 2.4.3 碰撞检测算法

| 方案 | 做法 | 选否原因 |
|------|------|---------|
| **✅ AABB（轴对齐包围盒）** | 矩形相交公式，O(n²) 遍历 | 针对未旋转元素完全精确。Excalidraw 大部分图不旋转，AABB 即可 |
| SAT（分离轴定理） | 对旋转元素做精确碰撞检测 | 更精确，但计算量大。Excalidraw 极少有旋转元素，目前不需要 |
| 空间索引 + AABB | 先用网格/四叉树做空间划分，再对候选做 AABB | 元素 > 100 时防卡顿。Phase 2 先用朴素 AABB，后期量大时加索引 |

### 2.4.4 选中数据回传通道

| 方案 | 做法 | 选否原因 |
|------|------|---------|
| **✅ WebSocket** | 浏览器 → WS 发送 `element_selected` → Server 缓存 `lastSelection` | 已有机房（Phase 1 保留了 WS），直接用 |
| HTTP POST `/api/selection` | 浏览器 → HTTP POST → Server | **备选/fallback**。更易调试（curl 可直接测），已在 Phase 2.5 错误表中列为 WS 断开时的 fallback |

---

## Phase 3：闭环编辑 + 质检

### 3.4.1 工作流编排方式

| 方案 | 做法 | 选否原因 |
|------|------|---------|
| **✅ SKILL.md 文本指导** | 在 Skill 文件中写步骤流程，Claude 自行遵循 | 零代码，灵活调整，适合 v1 |
| LangGraph 状态机 | 参照 yu-ai-code-mother 的 `CodeQualityCheckNode`，用状态机强制执行顺序 | 更可靠（不会跳过步骤），但增加 Java/LangGraph 依赖。v1 先用 SKILL.md，如果 Claude 频繁跳过步骤再升级 |
| MCP 工具链强制 | 在 MCP 工具中嵌入状态机（如 `check_quality` 返回 `next_action: "update_element"`） | 介于上述两者之间的方案。可以考虑作为 v1.5 增强 |

### 3.4.2 质检方式

| 方案 | 做法 | 选否原因 |
|------|------|---------|
| **✅ 结构化检查** | textOverflow / overlaps / spacing / readability 四项规则 | 确定性、快速、无 API 成本 |
| 纯 VLM 截图检查 | 参照 next-ai-draw-io，截图发给视觉模型判断 | 能捕获结构化检查遗漏的问题（箭头视觉效果差、布局奇怪），但有 API 成本和不准确性 |
| **混合方案** | 结构化检查 + 截图 Claude 目视确认 | **当前实际方案**。结构化检查做第一道过滤，截图做最终确认。VLM 全自动目前还不可靠 |
| **参照 Open Canvas**：6 级优先级路由 + LLM 动态回落（`generate-path/index.ts` 第 56-117 行）— 先检查布尔标志（highlightedCode / highlightedText 等），都不命中才调 LLM | | |

### 3.4.3 修改前的校验深度

| 方案 | 做法 | 选否原因 |
|------|------|---------|
| **✅ Zod + ID 存在性** | 已有 Zod schema 校验类型 + 手动检查 `elements.get(id)` 是否存在 | 满足基本需求 |
| **完整 sanitize pipeline** | 参照 tldraw `UpdateActionUtil.sanitizeAction()`，增加坐标取整、负值裁剪、未知 key 过滤 | **建议作为 Phase 2 补充**。对防御 LLM 输出不稳定的边界情况很有价值。当前 Phase 只做了 ID 存在性检查 |

### 3.4.4 修改失败后的重试机制

| 方案 | 做法 | 选否原因 |
|------|------|---------|
| **✅ Skill 级重试** | Claude 自己判断是否重试、何时停止（≤3 次） | 灵活，可以基于语义判断（而非简单计数） |
| 程序级重试 | 参照 next-ai-draw-io `MAX_VALIDATION_RETRIES = 3`，代码强制 3 次 | 更可靠（不依赖 Claude 遵循规则），但硬编码上限缺乏灵活性 |
| 混合 | Skill 级指导 + MCP 工具返回 `retriesRemaining` 字段 | 比纯 Skill 级更可靠，比纯程序级更灵活。值得在 v1.5 考虑 |

### 3.4.5 快照存储方式

| 方案 | 做法 | 选否原因 |
|------|------|---------|
| **✅ 命名快照** | 已有 `snapshot_scene(name)` / `restore_snapshot(name)` | 语义清晰，Claude 可以按场景命名 |
| 环形缓冲区 | 参照 next-ai-draw-io `diagramHistory`，自动保留最近 20 条 | 自动化（不需要每次手动命名），但语义不如命名清晰 |
| 两者叠加 | 手动命名快照 + 自动环形缓冲区 | 最终方案。Phase 3 先用命名快照，后续加自动缓冲 |

---

## Phase 4：Obsidian 原生集成

### 4.4.0 Canvas 画布嵌入方式

| 方案 | 做法 | 选否原因 |
|------|------|---------|
| **✅ Custom Frames 插件** | Obsidian 内嵌 iframe 面板显示 `http://127.0.0.1:3000`，左面板编辑 `.excalidraw.md`，右面板实时看 Canvas | **首选**。不需要独立浏览器，Obsidian 一站式。画布的点击选中回传（Phase 2）在 iframe 中正常工作 |
| Surfing 插件 | Obsidian 内完整浏览器标签页，打开 `http://127.0.0.1:3000` | 效果类似，但是独立标签而非侧面板。对比之下 Custom Frames 的面板模式更适合"边看图边编辑" |
| 独立浏览器窗口 | Chrome/Firefox 打开 `localhost:3000` | Phase 1-3 的默认方式，Phase 4 改为 Custom Frames 后不再需要 |

### 4.4.1 LZString 压缩库

| 方案 | 做法 | 选否原因 |
|------|------|---------|
| **✅ `lz-string` npm 包** | `npm install lz-string` | Obsidian Excalidraw 插件就是用的这个库，格式完全兼容 |
| `pako` (zlib) | `npm install pako` | 不同压缩算法，产物不兼容 Obsidian 格式 |

### 4.4.2-3 输出格式

| 方案 | 做法 | 选否原因 |
|------|------|---------|
| **✅ LZString 压缩格式** | ````compressed-json` 代码块 + LZString 压缩 | Obsidian Excalidraw 插件 v2.x 默认格式，打开即渲染 |
| 纯 JSON 格式 | ````json` 代码块 + 不压缩 | 人类可读，axton-obsidian-visual-skills 使用此格式。但需要插件配置才能渲染 |
| 两种都支持 | `export_to_obsidian(format="compressed"|"json")` | **建议最终方案**。Phase 4 优先实现 compressed 格式，JSON 作为 `format` 参数的可选项 |

### 4.4.5 Obsidian 侧触发 AI 编辑的方式

| 方案 | 做法 | 选否原因 |
|------|------|---------|
| **✅ EA 脚本 + `fetch()` 到 MCP Server** | 在 Excalidraw scripts 文件夹放 `.md` 脚本，`fetch()` 调 `POST /api/selection`，自动注册为 Obsidian 命令 | 最灵活，保留完整 MCP 工具链。脚本可用快捷键触发 |
| ExcaliAI `ea.postOpenAI()` | 用插件内置的 AI 调用能力，直接发 prompt 给 LLM（Claude/GPT） | **更简单但丢失 MCP 工具链**。AI 没有 `update_element`、`get_canvas_screenshot` 等工具，只能返回文本建议。适合纯 AI 问答场景，不适合画布操作 |
| Templater 插件 | 在 Templater 模板中手动调 Excalidraw 内部 API | Templater 没有 `ea` API（没有 `getViewSelectedElements`、`addElementsToView()`），需要绕过插件接口访问内部，脆弱 |
| 独立 Obsidian 插件 | 写完整的 Obsidian 插件，深度集成 MCP | 最大控制力，但开发量大（需要 `manifest.json`、`main.ts`、Obsidian API）。v1 不需要 |
| 纯命令行 | 在终端跑 Claude Code，通过 MCP 直接操作 | 不需要 Obsidian 参与。手动 copy `.excalidraw.md` 文件路径给 Claude。作为最低摩擦方案 |

---

## 全局级别选择

### 为什么不用 agent-canvas (WHQ25) 做基座？

| 维度 | mcp_excalidraw（已选） | agent-canvas（放弃） |
|------|----------------------|---------------------|
| 起步工作量 | ~50 行合并 | 0 行（已是单进程） |
| MCP 协议 | 26 个工具已实现 | **需从零构建** |
| 箭头自动绑定 | 内置 | **需从零构建** |
| 快照回滚 | 内置 | **需从零构建** |
| 设计指南 | 内置 | **需从零构建** |
| 场景描述 | `describe_scene` 已实现 | **需从零构建** |
| 截图 | `get_canvas_screenshot` 已实现 | **需从零构建** |
| 综合估算 | 净工作量 ~500 行（含新功能） | 净工作量 ~1500 行（重建 + 新功能） |

**结论**：agent-canvas 省了工序中的 1 步，但增加了 ~1000 行缺失功能的工程量。选择 mcp_excalidraw 是工作量最优解。

### 为什么不用 `@cuylabs/agent-excalidraw-toolkit`？

这个包在 6 个研究文档中均未被调研过。目前在 npm 上存在，是纯 TypeScript 库（无 MCP 协议、无运行中画布）。如果需要评估，需单独 clone 分析其 Zod schema 是否可以作为我们的类型定义基座。

### 备选方案的激活条件

| 备选 | 何时切换 |
|------|---------|
| HTTP keep-alive（替代进程合并） | 当 1.4.3 的 `import { elements } from './server.js'` 导致循环依赖无法解决时 |
| `onChange` + debounce（替代 `onSelectionChange`） | 当 mcp_excalidraw 的 Excalidraw 版本不暴露 `onSelectionChange` 时 |
| SVG text measurement（替代 Canvas measureText） | 当手写字体的 Canvas 测量和实际渲染偏差 > 5px 时 |
| Zod schema（替代 TypeScript interface） | 当浏览器发来的选中数据频繁出现格式问题时 |
| 程序级重试（替代 Skill 级重试） | 当 Claude 连续超过 3 次跳过了预期的重试步骤时 |
| HTTP POST `/api/selection`（替代 WS） | 当 WebSocket 连接频繁断开或调试困难时 |
