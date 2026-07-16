# mcp_excalidraw — 构建、启动与运行指南

> 最后更新：2026-07-16

---

## 一、项目概览

```
learn_git/                          # 主仓库（本仓库）
├── .cursor/mcp.json                # Cursor IDE / CLI agent MCP 配置（官方路径）
├── .mcp.json                       # Claude Code MCP 配置（Cursor 不读此文件）
├── .claude/settings.local.json     # Claude Code 权限等本地设置（非 MCP 入口）
├── DOCS_BUILD_RUN.md               # 本文件：构建启动运行指南
├── DOCS_ISSUES.md                  # 开发问题与规划
├── README.md                       # 仓库入口索引
└── vendors/mcp_excalidraw/         # MCP 服务器子模块（独立 git 仓库）
    ├── src/
    │   ├── index.ts                # 入口：MCP stdio 服务器
    │   ├── types.ts                # 核心类型定义
    │   ├── server/store.ts         # 内存场景状态（Map 存储）
    │   ├── config/canvas-config.ts # 画布配置持久化
    │   ├── tools/                  # 工具注册 + 路由
    │   │   ├── index.ts            # 工具列表 + dispatch
    │   │   ├── definitions.ts      # Tool 定义
    │   │   ├── local-crud.ts       # CRUD 操作（本地 Map）
    │   │   ├── context.ts          # HandlerContext 类型
    │   │   └── handlers/           # 每个 MCP tool 一个 handler 文件
    │   ├── utils/
    │   │   ├── element-conversion.ts  # 元素构建、文字绑定、标签生成
    │   │   ├── arrow-utils.ts         # 箭头几何计算 + snap 吸附
    │   │   ├── spatial.ts             # 空间计算
    │   │   └── file-path.ts           # 文件路径处理
    │   ├── templates/
    │   │   ├── guide-base.md          # 通用设计指南
    │   │   ├── *.template.md          # 7 种图类型模板
    │   │   └── presets/               # JSON 风格预设
    │   ├── schemas/                   # Zod schema 定义
    │   └── __tests__/                 # Vitest 单元测试
    ├── scripts/
    │   └── copy-templates.mjs         # 构建时复制模板到 dist/
    ├── dist/                          # TypeScript 编译输出
    ├── package.json
    └── tsconfig.json
```

- **语言**：TypeScript（编译到 ES2022 / Node16 模块）
- **MCP 传输**：stdio（标准输入输出 JSON-RPC）
- **运行时依赖**：`@modelcontextprotocol/sdk`、`zod`、`winston`、`lz-string`、`dotenv`
- **存储**：纯内存 Map（无持久化数据库）

---

## 二、环境要求

| 依赖 | 版本 |
|------|------|
| Node.js | >= 18.0.0 |
| npm | >= 9.x |
| TypeScript | 5.8.x（devDependency） |

验证：
```bash
node --version   # >= v18
npm --version
```

---

## 三、安装

```bash
cd E:\Learn_zone\Code_zone\learn_git\vendors\mcp_excalidraw
npm ci
```

`npm ci` 按 `package-lock.json` 精确安装，不会修改 lock 文件。

---

## 四、构建

```bash
npm run build
# 等价于: npm run build:server
# 等价于: npx tsc && node scripts/copy-templates.mjs
```

过程：
1. `npx tsc` — 编译 `src/` 下所有 `.ts` → `dist/`
2. `node scripts/copy-templates.mjs` — 复制 `src/templates/` 下的 `.md` 和 `.json` 到 `dist/templates/`

输出目录：`dist/`

### 仅类型检查（不生成文件）

```bash
npm run type-check
# 等价于: npx tsc --noEmit
```

---

## 五、运行

### 5.1 Cursor / Claude Code 中自动启动（推荐）

MCP 服务器由客户端按需拉起。**两套配置，客户端不同：**

| 客户端 | 配置文件 | 说明 |
|--------|----------|------|
| **Cursor IDE / CLI `agent`** | [`.cursor/mcp.json`](.cursor/mcp.json) | Cursor 官方路径；也可用全局 `~/.cursor/mcp.json` |
| **Claude Code** | [`.mcp.json`](.mcp.json) | Claude Code 读仓库根；Cursor **不读** 此文件 |

不要把 MCP 写进 `.claude/settings.local.json`。

Cursor 项目配置示例（`.cursor/mcp.json`）：

```json
{
  "mcpServers": {
    "excalidraw-ai": {
      "type": "stdio",
      "command": "E:\\Learn_zone\\Environment\\nodejs\\node.exe",
      "args": ["E:\\Learn_zone\\Code_zone\\learn_git\\vendors\\mcp_excalidraw\\dist\\index.js"],
      "env": {
        "EXCALIDRAW_EXPORT_DIR": "E:/Learn_zone/Mark_down",
        "NODE_DISABLE_COLORS": "1",
        "NO_COLOR": "1"
      }
    }
  }
}
```

Windows 要点：
- `command` 写 **node.exe 绝对路径**（GUI/IDE PATH 往往没有 `node`）
- `args` 也写 **绝对路径**；CLI 对 `${workspaceFolder}` 展开不可靠，展开失败会立刻 `Connection closed`
- 改配置后需 `agent mcp enable excalidraw-ai`（或 IDE 里重新批准），再重启会话
- 改源码后须 `npm run build`，再 **重启 Cursor / 新开 agent** 才加载新 `dist/`

CLI 自检：

```bash
cd E:\Learn_zone\Code_zone\learn_git
agent mcp list
agent mcp list-tools excalidraw-ai
```

无需手动启动，调用 MCP tool 时会自动拉起进程。工具名前缀为 `mcp__excalidraw-ai__*`。

### 5.2 手动启动（调试用）

```bash
cd E:\Learn_zone\Code_zone\learn_git\vendors\mcp_excalidraw
node dist/index.js
```

MCP 服务器通过 stdin/stdout 通信，手动启动后可在终端输入 JSON-RPC 请求进行调试。

### 5.3 开发模式（watch）

```bash
npm run dev
# 等价于: npx tsc --watch
```

修改源码后自动重新编译。注意：Claude Code 中的 MCP 进程不会自动重启，需手动触发。

---

## 六、测试

```bash
npm test
# 等价于: vitest run
```

watch 模式：
```bash
npm run test:watch
```

绑定测试（需先构建）：
```bash
npm run test:bind
# 等价于: npm run build:server && node scripts/check-local-bind.mjs
```

暂存目录冒烟（构建 + 导出 + 结构验收）：
```bash
npm run smoke:all
# = smoke:staging（导出含 font） + smoke:verify（结构 QA）
# 单套件: node scripts/smoke-export-staging.mjs font
```

模板忠实压测（架构 surface + 时序生命线/激活条；断言 + checklist 无误报）：
```bash
npm run soak:faithful
# = build:server + scripts/soak-template-faithful.mjs
# 产出: wip-soak-architecture.excalidraw.md / wip-soak-sequence.excalidraw.md
```

仓库语义压测（真实组件名 + sequence-diagram preset 色）：
```bash
npm run soak:vault
# = build:server + scripts/soak-vault-themes.mjs
# 产出: wip-vault-architecture.excalidraw.md / wip-vault-sequence.excalidraw.md
# 痛点: VAULT_PAIN_LOG.md
```

> **smoke ≠ 模板忠实 ≠ 语义压测**：smoke=结构 QA；`soak:faithful`=模板形状；`soak:vault`=工作区真实语义。

`batch_create_elements` / `bind_arrows` 响应含 `checklistWarnings`（告警不阻断）。

---

## 七、环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `EXCALIDRAW_EXPORT_DIR` | `.excalidraw.md` 导出目标目录 | 无（必填） |
| `NODE_ENV` | 运行环境 | `development` |
| `DEBUG` | 调试日志开关 | `false` |
| `NO_COLOR` | 禁用 ANSI 颜色（MCP JSON 解析兼容） | 代码内强制设为 `1` |

---

## 八、目录约定

| 目录 | 用途 |
|------|------|
| `E:\Learn_zone\Code_zone\learn_git\vendors\mcp_excalidraw\` | MCP 服务器源码 |
| `E:\Learn_zone\Mark_down\` | Obsidian vault（EXCALIDRAW_EXPORT_DIR） |
| `E:\Learn_zone\Mark_down\Ob_Responsity\Coding_Responsity\` | Obsidian 编码笔记 |
| `...\Coding_Responsity\暂存\插件开发测试\` | **MCP 调试导出暂存区**（见下节） |

---

## 八-b、插件开发测试 — 调试约定

调试闭环：MCP 生成 → `export_to_obsidian` → Obsidian 打开暂存文件目视验收。

### 导出路径

- 基目录：`EXCALIDRAW_EXPORT_DIR` = `E:/Learn_zone/Mark_down`
- 相对 `filePath`（推荐）：

```
Ob_Responsity/Coding_Responsity/暂存/插件开发测试/<name>.excalidraw.md
```

### 命名前缀

| 前缀 | 用途 |
|------|------|
| `smoke-` | 自动/回归冒烟（`npm run smoke:staging` 产出；简化结构 QA） |
| `wip-soak-` | 模板忠实压测（`npm run soak:faithful`） |
| `wip-vault-` | 仓库语义压测（`npm run soak:vault`） |
| `wip-` | 手工迭代中的草稿 |

### 出图写法（形状可直接带 text）

```
apply_style_preset / lookup_style_tokens — 令牌 → hex（支持 node:accent 或 nodes.accent）
batch_create_elements — 形状带 text（rectangle/diamond/ellipse）；颜色用上一步 hex
bind_arrows — 连接 + 箭头标签（同节点对自动 gap=10 平移；可手写 gap/snap 覆盖）
export_to_obsidian — filePath 指向暂存目录
# 改图定位可用 describe_scene；最终观感以 Obsidian 打开导出文件为准
```

无需再拆「形状 → 独立 text → 箭头」三阶段。同对 ≥2 条箭头会自动错开；≥3 条默认 `snap=false`。

ListTools **不展示**（MCP-only 不可用）：`create_from_mermaid`、`export_to_image`、`get_canvas_screenshot`、`get_selection`、`set_viewport`。

### 改代码后生效

```bash
cd vendors/mcp_excalidraw
npm run build
# 下次 MCP 调用会拉起新进程；或先跑 npm run smoke:all 做本地验收
```

---

## 九、常见问题

### Q: 修改源码后如何生效？
1. 运行 `npm run build` 重新编译
2. 下次 MCP tool 调用时 Claude Code 会自动拉起新进程

### Q: 如何确认 MCP 服务器已连接？
调用任意 MCP tool（如 `describe_scene`），若返回正常结果则连接正常。

### Q: 导出的 .excalidraw.md 在哪？
由 `EXCALIDRAW_EXPORT_DIR` 决定（当前 `E:/Learn_zone/Mark_down/`）。调试请写到 `Ob_Responsity/Coding_Responsity/暂存/插件开发测试/`。

### Q: 形状上的文字导出后不见了？
已修复（Phase 10）。请确认已 `npm run build` 且 MCP 进程已重启。形状请用 `text` 属性；导出后应有 bound text 元素。

### Q: npm ci 报错？
确认 Node >= 18，删除 `node_modules` 后重试：
```bash
rm -rf node_modules
npm ci
```

### Q: 如何添加新的 MCP Tool？
1. 在 `src/tools/handlers/` 创建 handler 文件
2. 在 `src/tools/definitions.ts` 注册 tool 定义
3. 在 `src/tools/index.ts` 的 `dispatchMap` 注册路由
4. `npm run build`

---

## 十、Git 操作注意

`vendors/mcp_excalidraw/` 是独立 git 子模块，有独立的 remote 和 commit 历史。

```bash
# 在主仓库提交
cd E:\Learn_zone\Code_zone\learn_git
git add vendors/mcp_excalidraw   # 记录子模块指针
git commit -m "chore: bump mcp_excalidraw submodule"

# 在子模块内提交（推送到 mcp_excalidraw 上游）
cd E:\Learn_zone\Code_zone\learn_git\vendors\mcp_excalidraw
git add -A
git commit -m "fix: ..."
git push origin main
```
