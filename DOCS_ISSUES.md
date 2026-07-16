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

### 已完成（P1–P5 + R0–R3 + V0–V3 + O1–O3）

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
| O1 | ListTools + capabilities 同源隐藏 5 废 tool | ✅ |
| O2 | `lookup_style_tokens` + `activePresetName`；guide-base 说明 | ✅ |
| O3 | `describe_scene`：preset / checklist / 改图提示 | ✅ |

```bash
cd vendors/mcp_excalidraw && npm run smoke:all      # 结构 QA（简化场景）
cd vendors/mcp_excalidraw && npm run soak:faithful # 模板忠实压测
cd vendors/mcp_excalidraw && npm run soak:vault    # 仓库语义压测
```

产物：`wip-soak-*`、`wip-vault-architecture.excalidraw.md`、`wip-vault-sequence.excalidraw.md`、`VAULT_PAIN_LOG.md`

**smoke ≠ 模板忠实 ≠ 语义压测**：smoke=结构 QA；`soak:faithful`=模板形状；`soak:vault`=`.mcp.json`/`DOCS_*` 真实组件名 + sequence-diagram preset 色。

**V 主题说明**：vault 散文不足（`逻辑图测试/` 多为旧图）；主题锚定仓库权威文档，不复刻旧测试图。

**V2 证据**：时序 `dy=0`；色均在 clean-tech / sequence-diagram；checklist 无误报 → **未加**色板并集 / 水平箭头规则；**未改**模板。

### P6 — Obsidian 界面集成 — 远期搁置

### 下一优先（功能）

1. **真用改图** — 真实主题出图后用 `describe_scene` + `update`/`align` 迭代；观感仍以 Obsidian 目视为准  
2. **Live MCP 同主题手搓**（可选）  
3. **checklist 色板并集 / 模板微调** — 有乱色或漏结构证据再加  
4. P6 / Mermaid 真实现 / 截图 — 搁置  

隐藏的废 tool（仍可误调得错误文案）：`create_from_mermaid`、`export_to_image`、`get_canvas_screenshot`、`get_selection`、`set_viewport`。配色：`apply_style_preset` → `lookup_style_tokens` → `batch_create`。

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

---

## 五、文档地图

| 路径 | 角色 |
|------|------|
| 本文件 | 待办 / Phase |
| [`DOCS_BUILD_RUN.md`](DOCS_BUILD_RUN.md) | 构建运行与暂存调试 |
| [`CLAUDE.md`](CLAUDE.md) | AI 红线 |
| [`README.md`](README.md) | 入口 |
| [`archive/`](archive/README.md) | 历史（非现役） |
