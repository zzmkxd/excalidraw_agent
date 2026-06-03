# Phase 4: Obsidian 原生集成

> `.excalidraw` JSON ←→ `.excalidraw.md` 格式转换桥。Canvas 画布内嵌进 Obsidian，不依赖独立浏览器。

## 4.1 目标

- 实现双向格式转换：标准 `.excalidraw` JSON ↔ Obsidian `.excalidraw.md`（LZString 压缩 + Markdown 壳）
- 新增 2 个 MCP 工具：`export_to_obsidian` 和 `import_from_obsidian`
- 集成 ExcalidrawAutomate API — 在 Obsidian 内部选中元素后一键触发 Claude 编辑
- **用 Custom Frames 插件将 Canvas 画布（localhost:3000）内嵌到 Obsidian 中**，实现单窗口工作流
- 设计端到端工作流：Obsidian 一站式完成"看图 → 选中 → Claude 修改 → 写回"

**产出物**：不需要独立浏览器。Obsidian 左侧编辑 `.excalidraw.md`，右侧嵌入 Canvas 画布实时预览。

## 4.2 输入与依赖

**前置依赖**：Phase 1 + Phase 2 + Phase 3 全部完成

**新增 Obsidian 插件依赖**：

| 插件 | 用途 | 安装方式 |
|------|------|---------|
| **Custom Frames** | 在 Obsidian 内嵌 iframe 面板显示 `http://127.0.0.1:3000` | Obsidian Community Plugin 搜索 "Custom Frames" |
| Excalidraw（已有） | 编辑 `.excalidraw.md` | 已有 |

**可复用源码参照**：

| 来源 | 文件（本地路径） | 行号 | 借鉴内容 |
|------|------|------|---------|
| 已有调研 | Python `lzstring` 验证脚本 | — | LZString 压缩/解压在调研阶段已验证通过 |
| ExcalidrawAutomate | `obsidian-excalidraw-plugin/src/shared/ExcalidrawAutomate.ts` | ~4500 | `getViewSelectedElements()` (L3275)、`copyViewElementsToEAforEditing()` (L3552)、`addElementsToView()` (L3774) |
| ExcalidrawAutomate docs | `obsidian-excalidraw-plugin/docs/API/ExcalidrawAutomate.d.ts` | L695/L739/L799 | 完整 TypeScript 类型声明 |
| EA Scripts Engine | `obsidian-excalidraw-plugin/docs/ExcalidrawScriptsEngine.md` | — | 脚本触发机制：Command Palette 自动注册 + 快捷键绑定 |
| EA 示例脚本 | `obsidian-excalidraw-plugin/ea-scripts/Box Selected Elements.md` | — | copy→modify→commit 的完整工作示例 |
| **ExcaliAI**（已有 AI 集成）| `obsidian-excalidraw-plugin/ea-scripts/ExcaliAI.md` | — | 插件内已内置 AI 调用能力！`postOpenAI()` 方法，支持多 Provider |
| mcp_excalidraw | `src/index.ts` | — | 复用 `export_scene` / `import_scene` 的 JSON 导出/导入逻辑 |

**研究文档**：
- [`../02-mcp-architecture-design.md`](../notes/excalidraw-ai-plan/02-mcp-architecture-design.md) 第七节"待讨论"中的格式转换桥
- [`../06-source-code-patterns.md`](../notes/excalidraw-ai-plan/06-source-code-patterns.md) 第 11.10 节 ExcalidrawAutomate

## 4.3 设计思路

**核心改变**：Phase 1-3 需要独立浏览器打开 `localhost:3000` 来看画布。Phase 4 用 Custom Frames 插件把这个画布**内嵌进 Obsidian**，实现单窗口工作流：

```
┌───────────────────────┬──────────────────────────┐
│  Obsidian 左面板       │  Custom Frame 右面板      │
│  .excalidraw.md 编辑   │  http://127.0.0.1:3000    │
│                        │  实时画布                  │
│  选中元素 → Ctrl+Shift+E │  Claude 画的实时显示      │
│  → EA 脚本 → MCP       │  点击元素 → 选中回传       │
│  → Claude 修改 → 写回  │                           │
└───────────────────────┴──────────────────────────┘
```

用户永远不需要离开 Obsidian。左边编辑 `.excalidraw.md`，右边实时看到 Claude 在画布上的操作。选中元素、触发 AI 编辑、验证结果——全在一个窗口里。

**格式转换问题**：mcp_excalidraw 的 `export_scene` 输出的是标准 Excalidraw JSON：

```json
{ "type": "excalidraw", "version": 2, "elements": [...], "appState": {...} }
```

Obsidian Excalidraw 插件有两种 Markdown 嵌入格式：

| 格式 | 代码块类型 | 使用方 | 说明 |
|------|-----------|--------|------|
| **LZString 压缩** | ````compressed-json` | Obsidian Excalidraw 插件 v2.x（新版） | `LZString.compressToBase64(JSON.stringify(json))` |
| **纯 JSON** | ````json` | axton-obsidian-visual-skills、旧版 Excalidraw 插件 | 直接嵌入 JSON，不压缩 |

我们**优先实现 LZString 压缩格式**（当前 Obsidian 插件默认格式），纯 JSON 作为 fallback。

```markdown
---
excalidraw-plugin: parsed
tags: [excalidraw]
---
# Excalidraw Data
## Text Elements
%%
## Drawing
`\`\`\`compressed-json
N4KAkARALgngDgUwgLgAQQQDwMYEMA2AlgCYBOuA7hADTgQBuCpAzoQPYB2KqA...
`\`\`\`
%%
```

**转换桥需要做两件事**：
1. **export 方向**：`export_scene` JSON → `JSON.stringify` → `LZString.compressToBase64` → 包装 Markdown frontmatter + `%%` 块 → 写入 `.excalidraw.md`
2. **import 方向**：读取 `.excalidraw.md` → 解压 `compressed-json` 块 → `JSON.parse` → `import_scene` → 浏览器画布

## 4.4 实现步骤

### 4.4.0 配置 Custom Frames — 将画布嵌入 Obsidian

- **操作**：
  1. Obsidian Community Plugin 搜索 "Custom Frames" → 安装启用
  2. 打开 Custom Frames 设置 → 添加一个 Frame：
     ```
     Display Name: Excalidraw Canvas
     URL: http://127.0.0.1:3000
     ```
  3. 在 Obsidian 中 `Ctrl+P` → 搜 "Excalidraw Canvas" → 打开为右侧面板
  4. 右键面板标签 → "Pin" 钉住，确保启动后自动打开

- **效果**：Obsidian 启动后右侧自动显示 Canvas 画布。启动合并 Server（`npm run canvas`）后画布自动连接。**无需打开独立浏览器**。

- **备选方案**：如果 Custom Frames 不可用，可以用 [Surfing](https://github.com/PKM-er/Obsidian-Surfing) 插件在 Obsidian 标签页中打开 `http://127.0.0.1:3000`。效果类似，但 Surfing 是独立标签页而非侧面板。

- **参照**：Custom Frames GitHub `Ellpeck/ObsidianCustomFrames` 的 README
- **产出**：Obsidian 内的 Canvas 面板

### 4.4.1 实现 LZString 压缩/解压工具函数

- **操作**：在 `src/utils/` 下新建 `lzstring-bridge.ts`，实现两个函数：

```typescript
import LZString from 'lz-string'

export function compressToBase64(json: string): string {
  return LZString.compressToBase64(json)
}

export function decompressFromBase64(compressed: string): string {
  return LZString.decompressFromBase64(compressed)
}
```

- **操作**：`npm install lz-string`（如果 mcp_excalidraw 未自带）
- **参照**：Python `lzstring` 库已在调研阶段验证压缩/解压正确性
- **产出**：`src/utils/lzstring-bridge.ts`
- **日志**：记录 lz-string 版本号

### 4.4.2 实现 `export_to_obsidian` MCP 工具

- **操作**：在 `src/index.ts` 中新增工具定义和处理逻辑：

```typescript
{
  name: 'export_to_obsidian',
  description: 'Export the current canvas to an Obsidian-compatible .excalidraw.md file. Wraps the scene JSON with LZString compression and Markdown frontmatter.',
  inputSchema: {
    type: 'object',
    properties: {
      filePath: { type: 'string', description: 'Full path to save the .excalidraw.md file in your Obsidian vault' },
      tags: { type: 'array', items: { type: 'string' }, description: 'Tags to add to frontmatter (default: ["excalidraw"])' }
    },
    required: ['filePath']
  }
}
```

- **处理逻辑**：
  1. 调用 `export_scene` 的内部逻辑获取 elements JSON
  2. 提取 Text Elements（从 elements 中筛选 type='text' 的元素）
  3. 构建 Excalidraw JSON 对象（标准格式）
  4. `JSON.stringify` → `compressToBase64` → 组装 Markdown
  5. `fs.writeFileSync(filePath, mdContent, 'utf-8')`

- **生成的 Markdown 格式**：

```typescript
function buildExcalidrawMd(json: ExcalidrawScene, tags: string[]): string {
  const textElements = json.elements.filter(e => e.type === 'text')
  const textSection = textElements.map(e => `${e.text} ^${e.id}`).join('\n\n')
  const jsonString = JSON.stringify(json)
  const compressed = compressToBase64(jsonString)

  return `---
excalidraw-plugin: parsed
tags: [${tags.join(', ')}]
---
==⚠  Switch to EXCALIDRAW VIEW in the MORE OPTIONS menu of this document. ⚠== You can decompress Drawing data with the command palette: 'Decompress current Excalidraw file'. For more info check in plugin settings under 'Saving'

# Excalidraw Data

## Text Elements
${textSection}

%%
## Drawing
\`\`\`compressed-json
${compressed}
\`\`\`
%%`
}
```

- **参照**：已有的 `.excalidraw.md` 文件作为格式模板
- **产出**：可用的 `export_to_obsidian` MCP 工具

### 4.4.3 实现 `import_from_obsidian` MCP 工具

- **操作**：新增工具定义：

```typescript
{
  name: 'import_from_obsidian',
  description: 'Import a diagram from an Obsidian .excalidraw.md file onto the canvas. Extracts and decompresses the LZString-compressed JSON data.',
  inputSchema: {
    type: 'object',
    properties: {
      filePath: { type: 'string', description: 'Path to the .excalidraw.md file in your Obsidian vault' },
      mode: { type: 'string', enum: ['replace', 'merge'], description: '"replace" clears canvas first, "merge" appends to existing elements' }
    },
    required: ['filePath', 'mode']
  }
}
```

- **处理逻辑**：
  1. `fs.readFileSync(filePath, 'utf-8')` 读取 `.excalidraw.md`
  2. 正则提取 `compressed-json` 代码块内容
  3. `decompressFromBase64` 解压
  4. `JSON.parse` 得到 elements
  5. 调用内部 `import_scene` 逻辑（shared from server.ts）加载到画布

- **正则**：`content.match(/```compressed-json\n([\s\S]*?)```/)` 提取压缩数据

- **产出**：可用的 `import_from_obsidian` MCP 工具

### 4.4.4 实现路径安全校验

- **操作**：复用 `src/index.ts` 已有的 `sanitizeFilePath` 函数（搜索 `function sanitizeFilePath` 定位，Phase 1 后约在第 54-64 行），限制文件读写范围：

```typescript
// 已有函数（14行代码，直接复用）
function sanitizeFilePath(filePath: string): string {
  const resolved = path.resolve(filePath)
  const allowedDir = path.resolve(ALLOWED_EXPORT_DIR)
  if (!resolved.startsWith(allowedDir + path.sep) && resolved !== allowedDir) {
    throw new Error(`Path traversal blocked: "${filePath}" resolves outside "${allowedDir}"`)
  }
  return resolved
}
```

- 对于 `export_to_obsidian`，将 `EXCALIDRAW_EXPORT_DIR` 环境变量默认设置为 Obsidian vault 路径
- **参照**：next-ai-draw-io 的安全实践（`SINGLE_SYSTEM_PROVIDERS` 防 SSRF）
- **产出**：路径安全约束

### 4.4.5 Obsidian 侧：EA 脚本触发 Claude

- **操作**：编写 Obsidian Excalidraw 脚本，放在 Excalidraw 插件配置的 scripts 文件夹中（`.md` 格式），自动注册为 Obsidian Command Palette 命令，可通过快捷键触发。

- **关键发现**：obsidian-excalidraw-plugin **已经内置了 AI 调用能力**（`ExcaliAI` 脚本 + `ea.postOpenAI()` 方法）。这意味着 Phase 4 的 Obsidian 侧不需要从零构建 AI bridge——可以在现有 ExcaliAI 架构上扩展，或者在 EA 脚本中直接 `fetch()` 到我们的 MCP Canvas Server。

- **脚本引擎自动注入的对象**：
  - `ea` — 预初始化的 ExcalidrawAutomate 实例，`targetView` 已设为当前打开的图
  - `utils` — 含 `inputPrompt()`（输入弹窗）和 `suggester()`（下拉选择）

- **完整脚本示例**（保存为 `ea-scripts/AI Edit Selected.md`）：

```javascript
// AI Edit Selected — 将选中元素数据发送给 MCP / AI 服务
const elements = ea.getViewSelectedElements()
if (elements.length === 0) {
  new Notice("No element selected")
  return
}

// 1. 获取选中元素的结构化数据（精简版，只保留 AI 需要的字段）
const selectedData = elements.map(e => ({
  id: e.id, type: e.type,
  x: e.x, y: e.y, width: e.width, height: e.height,
  text: e.text, fontSize: e.fontSize, fontFamily: e.fontFamily,
  strokeColor: e.strokeColor, backgroundColor: e.backgroundColor,
  strokeWidth: e.strokeWidth, strokeStyle: e.strokeStyle,
  fillStyle: e.fillStyle, roughness: e.roughness, opacity: e.opacity,
  boundElements: e.boundElements, groupIds: e.groupIds,
  startBinding: e.startBinding, endBinding: e.endBinding
}))

// 2. 通过 MCP Canvas Server 的 REST API 发送选中数据
// （也可以用 ea.postOpenAI() 直接调 AI，但 MCP 走的是 Claude Code 的完整工具链）
const response = await fetch('http://127.0.0.1:3000/api/selection', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ elements: selectedData })
})

// 3. 提示用户在 Claude Code 中调用 get_selection
const result = await response.json()
if (result.success) {
  new Notice(`Selection sent. Use get_selection in Claude Code.`)
} else {
  new Notice(`Failed: ${result.error}`)
}
```

- **快捷键绑定**：在 Obsidian Hotkeys 设置中搜索脚本名 "AI Edit Selected"，分配快捷键（建议 `Ctrl+Shift+E`）

- **参照**：
  - ExcalidrawAutomate `ea.getViewSelectedElements()` — `src/shared/ExcalidrawAutomate.ts` 第 3275 行
  - EA 脚本引擎自动注册机制 — `docs/ExcalidrawScriptsEngine.md`
  - 完整的 copy→modify→commit 示例 — `ea-scripts/Box Selected Elements.md`
  - 已有的 AI 集成 ExcaliAI — `ea-scripts/ExcaliAI.md`（可作为 `ea.postOpenAI()` 的参照）

- **产出**：Obsidian vault 的 Excalidraw scripts 文件夹中的脚本文件

### 4.4.6 端到端验证

- **操作**：
  1. 在 Canvas 画布上创建一个测试图（3 矩形 + 2 箭头 + 文本）
  2. `export_to_obsidian(filePath="{OBSIDIAN_VAULT}/Excalidraw/test-ai.md")`（`{OBSIDIAN_VAULT}` 替换为你的 Obsidian vault 实际路径）
  3. 在 Obsidian 中打开 `test-ai.md` → 切换到 Excalidraw 视图 → 确认图完整
  4. `import_from_obsidian(filePath=".../test-ai.md", mode="replace")` → 确认画布加载正确
  5. 选中一个元素 → Obsidian 快捷键触发脚本 → Claude 收到 `get_selection` → 返回修改 → EA `addElementsToView()` 提交

- **产出**：通过的端到端验证日志

## 4.5 错误与回退

| 步骤 | 可能失败 | 检测方式 | 补救措施 |
|------|---------|---------|---------|
| 4.4.1 | `lz-string` npm 包版本不兼容 | `npm install` 报错 | 检查 mcp_excalidraw 已有的 `package.json` 中是否已包含 lz-string（Excalidraw 依赖项）|
| 4.4.2 | 生成的 `.excalidraw.md` 在 Obsidian 中打不开 | Obsidian "Switch to Excalidraw view" 后白屏 | 对比手动画的 `.excalidraw.md` 格式 → 检查 frontmatter、`%%` 标记、压缩 JSON 格式 |
| 4.4.2 | Text Elements 部分格式不对 | Obsidian 报 "Cannot decompress" | 检查 `text ^id` 格式是否与插件版本匹配（不同版本可能有差异） |
| 4.4.3 | `compressed-json` 正则提取失败 | 返回空字符串 | 检查 Markdown 中是否有多个代码块 → 用更精确的正则定位 `## Drawing` 后的那个 |
| 4.4.4 | 路径穿越检测过于严格 | 无法写入 Obsidian vault | 设置 `EXCALIDRAW_EXPORT_DIR` 为 vault 根路径或 `/` 关闭限制 |
| 4.4.5 | EA 脚本无法访问 MCP Server | HTTP 连接被拒 | 确保 Canvas Server 运行在 `127.0.0.1:3000`，Obsidian 能访问本地端口 |

**回退策略**：
- **L1 单步**：`git checkout -- <file>`
- **L2 阶段**：回到 Phase 3 完成后的 commit
- **L3**：重新解压

## 4.6 验证标准

1. `export_to_obsidian` 生成的文件能在 Obsidian Excalidraw 视图中正常打开
2. 导出的图中所有元素（矩形/菱形/箭头/文本）完整保留
3. `import_from_obsidian` 能将同一个文件正确加载回画布
4. 导入后再导出 → 两次生成的 `.excalidraw.md` 内容一致（idempotent）
5. Obsidian 中选中元素 → 快捷键触发 EA 脚本 → HTTP POST 到 Canvas Server
6. 安全：`sanitizeFilePath` 阻止路径穿越写入非允许目录
