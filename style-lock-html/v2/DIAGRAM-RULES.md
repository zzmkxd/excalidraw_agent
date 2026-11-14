# Quiet Spec · 单图自检规则（Hybrid Light）

改任何 `diagrams/*.html` 前过一遍。

## 真源与回流

- **视觉真源**：本目录 `diagrams/*.html`（Quiet Spec v2 · Hybrid Light）
- **回流目标**：`vendors/mcp_excalidraw` 的 `*.template.md` 附录 + `presets/*.json` + `templates/fixtures/*.json`
- **约定**：先改 HTML 出效果并过 `v2/gate.ps1`，再回流 MCP；用 Excalidraw/MCP 对照对齐
- **出图外壳（强制）**：每图外框圆角矩形（偏大 padding）+ 标题（ink）；见 `diagram-chrome` / fixture `chrome.title`
- **图内图例**：元素类型说明画在图内（如 DFD「外部/处理/存储/数据流/反馈」），写入 fixture `phase1`；**不是** HTML 页脚 `<p class="note">`
- **字色**：形状内文 = ink `#1D2430`；连线标签 = ink-soft `#5B6570` — **禁止**用描边色当字色

## 比例（IBM）

| 项 | 定式 |
|----|------|
| 网格 | 8px；节点/拐点对齐 |
| 节点高 | 基准 **48px**（±8） |
| 节点宽 | 标签字宽 + ≥24px 左右内边距；同列等宽优先 |
| 组内间距 | ≈ 16–24px |
| 组间间距 | ≈ 2× 组内 |
| 判定菱形 | **扁**：宽≈高×2.2，勿正方形巨钻 |
| 描边 | 形状 1–1.25；连接 1.15；分区发丝 1 |
| 圆角 | 6（盒）/ 胶囊仅起止 |

## 字色 × 框（配对）

| 元素 | fill | stroke | **文字** |
|------|------|--------|----------|
| 默认节点 | `#FFF` | primary `#94A3B8` | **ink `#1D2430`** |
| highlight | `#EAF6F4` | `#5B9F9A` | **ink**（不跟描边色） |
| data / start / decision / error | 对应 soft | 对应 stroke | **ink** |
| 分区名 | — | — | mute `#8B939C` |
| 连线标签 | — | — | ink-soft `#5B6570` |
| 图标题 | — | — | ink 14/500 |

禁止：用角色色当字色「染色标签」（可读性差、显脏）。  
禁止：图内非必要外文（专有品牌名除外）；标签默认中文。

## 连线

1. 正交肘线；禁止斜穿节点群  
2. 主路径 solid primary；返回/异步 dashed mute；数据 dotted data  
3. 反馈短回路（右/下），禁止绕整图的巨型回路  
4. 标签坐空白，不压线、不压框  

## 线合并（总线 / 竖脊）是否规范

**符合常见规范**（IBM technical diagrams、draw.io 组织/架构图惯例）：

- **扇入**：多源先汇到同一竖/横脊，再进网关（如网页端+移动端 → 加密传输脊 → 接口网关）  
- **扇出**：父节点下落到横梁，再分到子节点（组织图标准画法）  
- **条件**：合并的必须是**同一语义通道**；不同语义不要画成一根线  

避免：斜穿合并、无拐弯点的“粘连”、合并后看不出谁连谁。

### Excalidraw 里怎么做组织图线合并

Excalidraw **没有**真正的 bus 组件，靠网格对齐“长得像合并”：

1. 开网格 / 吸附  
2. 父 → 子：先画父节点向下的箭头，停在子节点上方的公共高度  
3. 画一条**水平线**（或无箭头直线）作横梁  
4. 从横梁各点再向下画到每个子节点（或子箭头的起点对齐横梁）  
5. 需要可拖：用 `bind_arrows` 把段绑到形状；肘线拐点 x/y 取相同值就会视觉合并  

MCP 路径同理：fixture / `bind_arrows` 传 **`path`（SVG M/H/V）或 `absPoints`**；`resolveArrowBindings` 不得塌成两点斜线。Gate：`vendors/mcp_excalidraw/scripts/gate-fixture-geometry.mjs`。  


## 图类逻辑

| 图 | 必须对 |
|----|--------|
| sequence | 生命线居中；激活条窄（≤8px）且只盖活跃段；请求→返回成对；消息接到生命线/激活边 |
| flowchart | 判定两出口；否支路短；起止胶囊 |
| dfd | 外方 / 处理椭圆 / 存储矩形；线型有语义 |
| architecture | 分区底层；跨层同列竖线优先 |
| er | 头部分隔；基数靠近目标端 |
| org | 正交树；无箭头；尺寸分层 |
| mind-map | 中心唯一；分支等角或四象限对齐 |
