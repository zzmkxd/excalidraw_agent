# mcp_excalidraw — 开发问题与规划

> 最后更新：2026-07-16

---

## 一、已知 Bug

### BUG-1：形状内文字导出后消失 — ✅ 已修复

见 Phase 10。

### BUG-2 / BUG-3：Mermaid / 截图 — 本阶段不做（DOM）

---

## 二、待办（按优先级）

### P1 — 形状文字绑定 — ✅

### P2 — 全局字体切换验证（#99）— ✅ 已完成（2026-07-16）

`npm run smoke:staging` → `smoke-font.excalidraw.md`：rectangle / diamond / ellipse / text / arrow 统一 `fontFamily=5` 后导出通过结构验收。

### P3 — 模板 checklist 程序化校验（#106）— ✅ MVP 已完成（2026-07-16）

`runSceneChecklist()`（`src/utils/scene-checklist.ts`），在 `batch_create_elements` / `bind_arrows` 响应中返回 `checklistWarnings`（不阻断）：

| code | 规则 |
|------|------|
| `shape_label_missing_bound_text` | 有 label 无 bound text |
| `shape_without_text` | 形状无文字 |
| `arrow_unbound` | 箭头无端点绑定 |
| `parallel_arrows_coincident` | 同对箭头 y 重合 |
| `font_size_too_small` | fontSize &lt; 12 |
| `shapes_overlap` | 形状 AABB 重叠 &gt;50% |

后续可再扩模板专用规则。

### P4 / P4b — labelOffset 建议 + 自动 gap — ✅

### P5 — 模板端到端冒烟 — ✅ 结构验收全绿（2026-07-16）

| 图类型 | 程序化导出 | 结构 QA（`smoke:verify`） |
|--------|-----------|---------------------------|
| flowchart | ✅ | ✅ |
| architecture | ✅ | ✅ |
| ER | ✅ | ✅ |
| data-flow | ✅ | ✅ |
| sequence | ✅ | ✅（含 Obsidian 目视确认 gap） |
| mind-map | ✅ | ✅ |
| org-chart | ✅ | ✅ |
| font（P2） | ✅ | ✅ |

```bash
cd vendors/mcp_excalidraw && npm run smoke:all
```

报告：`暂存/插件开发测试/SMOKE_VERIFY_REPORT.md`

### P6 — Obsidian 界面集成 — 远期搁置

---

## 三、不做

- REST / WebSocket / 完整 CI / 截图 E2E / Mermaid DOM

---

## 四、已完成（记录）

| Phase | 内容 |
|-------|------|
| 1–9 | 见历史 |
| 10 | 形状 bound text + 暂存冒烟 + labelOffset 建议 |
| 11 | 同节点对自动 gap（STAGGER=10；3 条+往返） |
| 12 | 硬化：smoke 结构 QA + font 冒烟；checklist MVP |

---

## 五、下一阶段建议

1. 用真实笔记图压 checklist / 模板（非 smoke）  
2. 按需扩展 checklist 规则（颜色令牌、图类型专用）  
3. P6 / Mermaid 仍搁置  
