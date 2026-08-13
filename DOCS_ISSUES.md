# mcp_excalidraw — 开发问题与规划

> 最后更新：2026-08-14  
> **唯一待办源。** 历史调研见 [`archive/`](archive/README.md)，勿读 archive 内 TODO。

---

## 一、已知 Bug

### BUG-4：选中桥路径翻倍 — ✅ 已修复（2026-07-30）

现象：Obsidian「确认传入」成功，但 MCP `get_selection` 读不到文件。

原因：真实 Obsidian vault 根是 `.../Coding_Responsity`（有 `.obsidian`），EA 脚本却把 `Ob_Responsity/Coding_Responsity/暂存/...` 当 vault 相对路径写入，落盘变成翻倍目录 `.../Coding_Responsity/Ob_Responsity/Coding_Responsity/暂存/...`。MCP（`EXPORT_DIR=Mark_down`）仍读正确的单层路径。

修复：EA 脚本改为 vault 相对 `暂存/插件开发测试/.ai-selection.json`；payload.`filePath` 自动加 `Ob_Responsity/Coding_Responsity/` 供 MCP。须重新拷贝 Scripts。

### BUG-1：形状内文字导出后消失 — ✅ 已修复

见 Phase 10。

### BUG-2 / BUG-3：Mermaid / 截图 — 本阶段不做（DOM）

---

## 二、待办（按优先级）

### 已完成（P1–P5 + R0–R3 + V0–V3 + O1–O3 + MCP 连接 + S0–S1.1）

| ID | 项 | 状态 |
|----|-----|------|
| P1 | 形状文字 bound text | ✅ |
| P2 | `set_canvas_font` 全类型冒烟（`smoke-font`） | ✅ |
| P3 | checklist MVP（`runSceneChecklist` → `checklistWarnings`） | ✅ |
| P4 / P4b | labelOffset 建议 + 同对自动 gap（STAGGER=10） | ✅ |
| P5 | 简化 smoke + `smoke:verify` **结构 QA** 全绿（≠模板忠实） | ✅ |
| R0 | checklist 豁免 surface / activation；line 生命线不要求绑定 | ✅ |
| R1 | `soak:faithful` 架构+时序两图（表面/生命线/激活条） | ✅ |
| R2 | 按 R1 证据扩规则 — **无缺口可扩** | ✅ |
| R3 | 文档同步（smoke ≠ 模板忠实；`soak:faithful`） | ✅ |
| V0–V1 | 语义主题锁定 + `soak:vault` 两图 | ✅ |
| V2 | 痛点清单 — **无**（见 `VAULT_PAIN_LOG.md`） | ✅ |
| V3 | 无证据 → 未改 checklist/模板；仅 docs | ✅ |
| O1 | ListTools + capabilities 同源隐藏废 tool | ✅ |
| O2 | `lookup_style_tokens` + `activePresetName`；guide-base 说明 | ✅ |
| O3 | `describe_scene`：preset / checklist / 改图提示 | ✅ |
| MCP | Cursor `.cursor/mcp.json` 绝对路径；`capabilities.tools: {}` | ✅ |
| S0 | neat-freak 文档/记忆同步 | ✅ |
| S1 | EA 选中梗概 Modal + `.ai-selection.json` 文件桥；`get_selection` 重开 | ✅ |
| S1.1 | 选中桥补强：import/STALE 提示、清除传入、bound-text chip、手测清单 | ✅ |

```bash
cd vendors/mcp_excalidraw && npm run smoke:all      # 结构 QA（简化场景）
cd vendors/mcp_excalidraw && npm run soak:faithful # 模板忠实压测
cd vendors/mcp_excalidraw && npm run soak:vault    # 仓库语义压测
```

产物：`wip-soak-*`、`wip-vault-architecture.excalidraw.md`、`wip-vault-sequence.excalidraw.md`、`VAULT_PAIN_LOG.md`

**smoke ≠ 模板忠实 ≠ 语义压测**：smoke=结构 QA；`soak:faithful`=模板形状；`soak:vault`=Cursor `.cursor/mcp.json` / Claude Code `.mcp.json` + `DOCS_*` 真实组件名 + sequence-diagram preset 色。

**V 主题说明**：vault 散文不足（`逻辑图测试/` 多为旧图）；主题锚定仓库权威文档，不复刻旧测试图。

**V2 证据**：时序 `dy=0`；色均在 clean-tech / sequence-diagram；checklist 无误报 → **未加**色板并集 / 水平箭头规则；**未改**模板。

**S1 ≠ P6**：Obsidian EA FloatingModal + vault 文件桥；不恢复 REST/WS/canvas；P6（内嵌 Claude）仍搁置。S1.1：`get_selection` 含 import 提示与 30m STALE；Modal「清除传入」清磁盘桥。

### P6 — Obsidian 界面集成 — 远期搁置

### 开源发布 — ✅（2026-08-12）

- 对外仓库：[zzmkxd/excalidraw-mcp-obsidian](https://github.com/zzmkxd/excalidraw-mcp-obsidian)（`v0.1.0`）
- 子模块 `origin` → 上述仓库；`upstream` → `yctimlin/mcp_excalidraw`

### 路线图（2026-08-14）

```
P8 MCP 真用 → P8b 第二张真图 → Q 脚本归档提质 → A 包装 → C 分发
```

原则：出图只走 MCP；脚本先不动，要动则「先归档再提质」；有观感证据再改 checklist/模板。偏 B（真用），A/C 不抢主线。

### 下一优先 — P8 真用验证（图已出，⏳ 人目视）

**主题**：「本 MCP 工作流说明图」+ 配套时序/架构真图  
**产物（暂存）**：

- `mcp-workflow-guide.excalidraw.md`（flowchart 预设，扁长菱形）
- `mcp-sequence-bridge.excalidraw.md`
- `mcp-architecture.excalidraw.md`（中文 + 跨层同列）

**合法路径**：仅 MCP → Obsidian 目视。禁止 scripts 代画。

**待领导**：Obsidian 打开上述三文件验收；痛点记 `VAULT_PAIN_LOG.md`。认可后勾 P8/P8b。

**Agent 下一刀**：见根目录 [`goal.md`](goal.md)（Phase Q 脚本债）。

### P8 观感修补 — 架构图交叉 + 图内中文（2026-08-14，✅）

**证据**：`mcp-architecture.excalidraw.md` Client→MCP 左→右与右→左斜穿；图内大量英文。排查：`assignParallelGaps` 只管同端点对；英文来自委派样例 + 约定偏软。

**已落地**：

| 步 | 内容 | 状态 |
|----|------|------|
| **A** | 架构模板「跨层同列」硬约束；`.cursor/rules/diagram-language-zh.mdc` + Skill/Subagent | ✅ |
| **重导出** | 同列 + 中文覆盖 `mcp-architecture.excalidraw.md` | ✅ 待 Obsidian 目视 |
| **B** | `scene-checklist` → `arrows_cross_layer` 警告（不改线） | ✅ 单测通过 |

**不做**：通用线段相交求解 / 正交自动绕线 / MCP locale 参数。

### P8 流程图同族描边（2026-08-14，预设✅ / 重导⏳）

- `flowchart` 预设：填色仍用 clean-tech 语义色；**节点/分支描边统一 `#495057`**；扁长菱形保留；模板与单测已对齐；`npm test` 91 绿、已 build。
- 覆盖导出 `mcp-workflow-guide.excalidraw.md`：需**新开 Agent 会话**（本会话 MCP Not connected）按同族描边 hex 重导后目视。

### 随后（未开工）

| Phase | 内容 |
|-------|------|
| **Q（当前 agent 目标）** | 脚本债：`export-*` 归档；smoke/soak 迁 `scripts/qa/` 或归档并注明仅 CI；skills 去掉误导 canvas 叙事。先归档再提质。任务书：根 [`goal.md`](goal.md) |
| **P8b** | 第二张真图 — 时序/架构已有一版；人目视后勾选或补一刀 |
| **A** | 包装：P8 定稿截图、GitHub Release/描述、选中桥路径可配置（去硬编码 vault） |
| **C** | 分发：npm、Cursor 目录/Smithery、英文 README（可选） |

### 文档卫生 — ✅（2026-08-14，仅文档）

- 根 `CLAUDE.md` / `README` / `.cursor/rules/excalidraw-mcp.mdc`：写明 MCP 唯一出图路径
- `DOCS_BUILD_RUN`：脚本降级为回归；增加 MCP 排障
- **脚本文件未动**；若日后整改：先归档，再提高质量，勿直接当产品路径迭代

**搁置**：checklist 色板并集（无证据）、P6 / Mermaid / 截图 MCP / canvas·REST·WS。

隐藏的废 tool（仍可误调得错误文案）：`create_from_mermaid`、`export_to_image`、`get_canvas_screenshot`、`set_viewport`。配色：`apply_style_preset` → `lookup_style_tokens` → `batch_create`。选中：`get_selection` 读暂存 `.ai-selection.json`。

---

## 三、不做

- REST / WebSocket / 完整 CI / 截图 E2E / Mermaid DOM  
- 把 `archive/` 或子模块上游 README 当现役手册  

---

## 四、已完成（记录）

| Phase | 内容 |
|-------|------|
| 1–9 | 见 git log / `archive/` |
| 10 | 形状 bound text + 暂存冒烟 + labelOffset 建议 |
| 11 | 同节点对自动 gap（STAGGER=10；3 条+往返） |
| 12 | 硬化：smoke 结构 QA + font 冒烟；checklist MVP |
| 13 | 文档清理：历史迁 `archive/`；根目录权威三角；子模块 LOCAL 横幅 |
| R0 | checklist：surface/activation 豁免；生命线 line 不报 unbound；嵌套不报 overlap |
| R1 | `scripts/soak-template-faithful.mjs` + `npm run soak:faithful` |
| R2 | R1 无误报/无乱色/时序已水平 → 未扩色板与水平箭头规则 |
| R3 | DOCS_*：smoke≠模板忠实；`soak:faithful`；下一优先真实 vault 图 |
| V0–V3 | `soak:vault` 语义两图；痛点无 → 未扩规则；主题锚定仓库文档 |
| O1–O3 | 隐藏废 tool；`lookup_style_tokens`；describe_scene 改图辅助 |
| MCP | Cursor MCP 绝对路径 + 标准 `capabilities.tools: {}` |
| S0–S1 | 文档同步；EA 选中梗概 Modal；`get_selection` 文件桥 |
| S1.1 | import/STALE 提示；清除传入；bound-text chip；手测清单；edit-skill LOCAL 横幅 |

---

## 五、文档地图

| 路径 | 角色 |
|------|------|
| 本文件 | 待办 / Phase |
| [`DOCS_BUILD_RUN.md`](DOCS_BUILD_RUN.md) | 构建运行与暂存调试 |
| [`CLAUDE.md`](CLAUDE.md) | AI 红线 |
| [`README.md`](README.md) | 入口 |
| [`archive/`](archive/README.md) | 历史（非现役） |
