# mcp_excalidraw — 开发问题与规划

> 最后更新：2026-07-16

---

## 一、已知 Bug

### BUG-1：形状内文字导出后消失 — ✅ 已修复（2026-07-16）

**修复**：`createLabelBoundElements()` 对 rectangle / diamond / ellipse 生成 bound text。  
**验收**：`npm run smoke:staging` → `smoke-shape-text.excalidraw.md`。形状可直接带 `text`。

---

### BUG-2：create_from_mermaid 不可用 — 本阶段不做

MCP-only 无 DOM。对策：`batch_create_elements` + `bind_arrows`。

---

### BUG-3：get_canvas_screenshot 不可用 — 本阶段不做

验收用 Obsidian 打开导出文件，或 `describe_scene`。

---

## 二、待办（按优先级）

### P1 — 形状文字绑定 — ✅ 已完成

见 BUG-1。

---

### P2 — 全局字体切换验证（#99）— 部分完成

- 冒烟默认 `fontFamily: 2` + 中文 bound text 已导出
- **仍待**：逐元素类型跑 `set_canvas_font` 后在 Obsidian 确认字体保留

---

### P3 — 模板 checklist 程序化校验（#106）— 下一候选

主线（导出正确性 + 平行箭头）已稳定；下一步可选增强。

---

### P4 — labelOffset 智能建议（#107）— ✅ 已完成

`bind_arrows` 响应含 `labelOffsetSuggestions`（`label-offset-suggest.ts`）。  
标签自动分布已兼容 `startBinding` / `endBinding`。

---

### P4b — 同节点对箭头自动 gap 平移 — ✅ 已完成（2026-07-16）

`assignParallelGaps()`（`arrow-utils.ts`，STAGGER=**10**）：

| 场景 | 行为 |
|------|------|
| 同向 2 条 | gap = -5, +5 |
| 同向 3+ 条 | gap = -10, 0, +10…；自动 `snap=false` |
| 往返（request/response） | 两侧同 gap=10（相反方向产生平行错开） |
| 显式 `gap` / `snap` | 不覆盖 |

Obsidian 目视：`smoke-sequence.excalidraw.md` 往返线已确认错开。

---

### P5 — 模板端到端冒烟

| 图类型 | flowchart | architecture | ER | data-flow | sequence | mind-map | org-chart |
|--------|-----------|-------------|-----|-----------|----------|----------|-----------|
| 程序化导出 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Obsidian 目视 | 待确认 | 待确认 | 待确认 | 待确认 | ✅ 已确认 | 待确认 | 待确认 |

```bash
cd vendors/mcp_excalidraw && npm run smoke:staging
```

暂存目录：`E:/Learn_zone/Mark_down/Ob_Responsity/Coding_Responsity/暂存/插件开发测试/smoke-*.excalidraw.md`

---

### P6 — Obsidian 界面集成（#95）— 远期搁置

---

## 三、不做

- REST / WebSocket / 完整 CI / 截图 E2E
- 恢复 Mermaid / canvas screenshot（DOM）

---

## 四、已完成（记录）

| Phase | 内容 |
|-------|------|
| 1-2 | MCP + Canvas 合并单进程，结构化选中反馈，闭环编辑 + 质检 |
| 3-4 | 项目精简：降级 REST/WS，MCP-only |
| 5 | 箭头标签防重叠：gap / labelOffset / 自动分布 |
| 6 | 中文本地化 + 字体 5 级体系 |
| 7-8 | 架构图与 7 种模板泛化，preset 令牌统一 |
| 9 | Snap + startBinding/endBinding |
| 10 | 形状文字 bound text + 暂存冒烟 + labelOffset 建议 |
| 11 | 同节点对自动 gap 平移（含 3 条、往返）；STAGGER=10 |

---

## 五、下一阶段建议顺序

1. **P5 余量** — Obsidian 打开其余 `smoke-*.excalidraw.md` 目视勾选  
2. **P2** — `set_canvas_font` 全类型导出验证  
3. **P3** — checklist 程序化校验（吞吐增强）  
4. **P6** — 仍搁置  
