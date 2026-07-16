# mcp_excalidraw — 开发问题与规划

> 最后更新：2026-07-16  
> **唯一待办源。** 历史调研见 [`archive/`](archive/README.md)，勿读 archive 内 TODO。

---

## 一、已知 Bug

### BUG-1：形状内文字导出后消失 — ✅ 已修复

见 Phase 10。

### BUG-2 / BUG-3：Mermaid / 截图 — 本阶段不做（DOM）

---

## 二、待办（按优先级）

### 已完成（P1–P5 + R0–R2）

| ID | 项 | 状态 |
|----|-----|------|
| P1 | 形状文字 bound text | ✅ |
| P2 | `set_canvas_font` 全类型冒烟（`smoke-font`） | ✅ |
| P3 | checklist MVP（`runSceneChecklist` → `checklistWarnings`） | ✅ |
| P4 / P4b | labelOffset 建议 + 同对自动 gap（STAGGER=10） | ✅ |
| P5 | 简化 smoke + `smoke:verify` **结构 QA** 全绿（≠模板忠实） | ✅ |
| R0 | checklist 豁免 surface / activation；line 生命线不要求绑定 | ✅ |
| R1 | `soak:faithful` 架构+时序两图（表面/生命线/激活条） | ✅ |
| R2 | 按 R1 证据扩规则 — **无缺口可扩**（见下） | ✅ |
| R3 | 文档同步（smoke ≠ 模板忠实；`soak:faithful`） | ✅ |

```bash
cd vendors/mcp_excalidraw && npm run smoke:all   # 结构 QA（简化场景）
cd vendors/mcp_excalidraw && npm run soak:faithful  # 模板忠实压测
```

报告 / 产物：`暂存/插件开发测试/SMOKE_VERIFY_REPORT.md`、`wip-soak-architecture.excalidraw.md`、`wip-soak-sequence.excalidraw.md`

**smoke ≠ 模板忠实**：`smoke-sequence` 仅 3 框+箭头（无生命线/激活条）；`smoke` architecture 无 surface。P5 验收语义是结构 QA，不是对照 template 全文。

**R2 证据（未加规则）**：时序消息已水平（`dy=0`）；色均在 clean-tech；架构跨层斜线属预期，不宜全局「箭头必须水平」。色板并集 / 时序水平规则等真实 vault 乱色或斜线再加。

**模板文案**：soak 效果可接受；**暂不改** `*.template.md`，有真实出图痛点再优化。

### P6 — Obsidian 界面集成 — 远期搁置

### 下一优先（功能）

1. **真实 vault 主题图** — 笔记内容走 guide → batch_create → bind_arrows → export（live MCP 可选；本地以 `soak:faithful` 为基线）  
2. **checklist 色板并集** — 仅当真实图出现随意 hex 时再加  
3. **模板优化** — 有痛点再说（非当前必做）  
4. P6 / Mermaid / 截图 — 仍搁置  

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

---

## 五、文档地图

| 路径 | 角色 |
|------|------|
| 本文件 | 待办 / Phase |
| [`DOCS_BUILD_RUN.md`](DOCS_BUILD_RUN.md) | 构建运行与暂存调试 |
| [`CLAUDE.md`](CLAUDE.md) | AI 红线 |
| [`README.md`](README.md) | 入口 |
| [`archive/`](archive/README.md) | 历史（非现役） |
