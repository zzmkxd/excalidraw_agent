# 作图审美 · 第一性原理

> 目标：先把 **HTML 视觉母版**做成「看起来像成熟产品文档里的图」，再回头修 MCP 作图对母版的忠实度。  
> 本稿回答：向谁学、学什么、我们旧版差在哪、新母版定什么。

---

## 1. 问题拆解（为什么「正确」仍难看）

技术图的信息正确 ≠ 视觉可信。旧 `index.html` 的失败不在令牌表，而在：

| 维度 | 旧版症状 | 观者感受 |
|------|----------|----------|
| 密度 | 节点过大、空隙碎、分区描边抢戏 | 像线框原型，不像定稿 |
| 线权 | 处处 2px 实线同权 | 没有主次，眼不知道跟哪条 |
| 色 | Bootstrap 语义色硬贴（黄/绿/红/蓝灰） | 「组件库 demo」感，非品牌文档感 |
| 字 | 系统默认栈 + 处处居中 | 廉价、无秩序 |
| 路由 | 斜线/直连混用、缺肘线 | 业余 CAD |
| 页框 | 灰卡片墙 + pill tag | 典型 AI 仪表盘味 |

**第一性：**图要先被当成「专业制品」接受，读者才愿意信里面的结构。保真度研究也表明：更高视觉 fidelity 提升满意度与「专业感」（即便草图更利于早期探索）。我们出到 Obsidian / 手册的图，默认走 **高 fidelity / roughness=0**。

---

## 2. 向谁借鉴（高认可度源）

只借**可复述的规则**，不抄品牌皮肤。

### A. IBM Design Language · Technical diagrams（硬规范）

来源：https://www.ibm.com/design/language/infographics/technical-diagrams/design/

可复用原则：

1. **8px 网格**：节点、拐点、间距都咬网格  
2. **节点高度节奏 ≈ 48px 基准**（大节点可倍增）  
3. **描边默认 1px**；圆角 **8px**  
4. **连接默认正交 + 肘线**（方肘/圆肘），少用对角线  
5. **字体 IBM Plex Sans**：主标签 ~14 semibold，副文 ~14 regular，连线标签 ~12  
6. **色不单独承载语义**：线型 / 标签 / 形状必须可灰度阅读  
7. **主色勾边、淡色填心**；文字保持近黑，不乱改字色  
8. **图例必需**（用了线型或色就要解释）

### B. Stripe Docs 图示气质（氛围）

来源：Stripe docs / Markdoc+React Flow 实践、公开设计评论

可复用原则：

1. **白底 + 深墨字**：自信靠克制，不靠炫彩  
2. **单一强调色**，其余中性；阴影若有，偏品牌冷色而非纯黑脏影  
3. **把复杂流程做成「可扫读」**：少节点、多留白、标签短  
4. 页级排版：轻字重标题、宽边距——图是内容英雄，UI 壳不抢戏

### C. draw.io / 架构可视化共识

来源：draw.io consistency；IBM AoT 架构可视化

1. **同概念同形状同样式**（全程不换造型语言）  
2. **单层抽象**：一张图不要混「战略盒子」和「端口号」  
3. **对齐与等距**本身就是语义（对称降低认知负荷）

### D. Excalidraw 专业用法（工具层）

1. `roughness: 0`、非 Virgil 手绘字（正式文档）  
2. 线宽分层：连接 1 · 形状 1–1.5 · 强调主路径偶发 2  
3. 先关系后摆位：结构对了再整理构图

### E. 明确不学什么

- 暗黑赛博 + 霓虹描边（Linear 产品 UI ≠ 技术说明书附图）  
- 多语义彩虹填色、每层一种荧光  
- 紫→靛渐变壳、奶油底+衬线+陶土强调（AI 默认皮）  
- 手绘 roughness 当「亲切」却用在交付验收图

---

## 3. 合成方向：**Quiet Spec（安静规格）**

一句话：**Hybrid Light** — 骨架 IBM 冷静蓝灰 + 皮肤轻阴影/浅圆角；**角色色齐备，描边浅一档**；全图仅 highlight（+ error 支路）可偏实。

| 变量 | 取值（见 `v2/tokens.css`） |
|------|-----------------|
| 画布 / 页 | `#FFFFFF` · 页 `#F6F7F9` 冷浅灰（偏 IBM） |
| 墨色 | `#1D2430` / `#5B6570` / mute `#8B939C` |
| 气氛 | violet mist 仅页背景（不上节点描边） |
| node · primary | `#94A3B8` / `#FFF`（浅石板，非中饱和海军） |
| node · highlight | `#5B9F9A` / `#EAF6F4`（唯一实色强调） |
| node · data | `#8FA0B3` / `#F2F5F8` |
| node · decision | `#6FAE8E` / `#F0F5F2` |
| node · start | `#9AA1A6` / `#F5F6F7` |
| node · error | `#D08080` / `#FBF2F2` |
| zone · active / muted | `#D5DCE3/#F4F7FA` · `#E4E6EA/#F8F8F6` |
| 圆角 | 4–8px（默认 6）；起止胶囊；禁止 Carbon 0 圆角 |
| 字体 | IBM Plex Sans 轻字重；页品牌 Syne |
| 连接 | 正交圆肘；主线浅 primary；标签 11–12px |

语义仍映射旧令牌角色（primary/accent/…），但 **hex 与线权全面换皮**——后续再回写 preset JSON（第二阶段）。

---

## 4. 优化顺序（你定的优先级）

```
① HTML v2 母版审美（本目录 v2/）     ← 当前
② 冻结 Quiet Spec 令牌表 / 对照旧 clean-tech  
   （母版已拆：`v2/index.html` 目录 · `v2/diagrams/<slug>.html` 单图 · `layout.css`/`nav.js`）
③ 再改 MCP 出图：忠实度、布局引擎、肘线
④ 最后重导出 Obsidian「新版」图集验收
```

**验收标准（HTML）：**  
拿掉所有标签文字后，只靠形状+线型+留白，仍能看出主路径；放到 Stripe/IBM 文档旁不显得「像生成器吐的」。

---

## 5. 参考链接（便于你自己扫）

- IBM Technical diagrams：https://www.ibm.com/design/language/infographics/technical-diagrams/design/  
- draw.io consistency：https://www.drawio.com/docs/best-practice/consistent-diagrams/  
- Stripe Markdoc diagrams：https://stripe.dev/blog/markdoc  
- 意见向 style guide：https://github.com/arivictor/diagram-style-guide  
