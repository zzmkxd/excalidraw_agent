# excalidraw-ai · 模板定式（Style Lock）

> 权威源：`vendors/mcp_excalidraw/src/templates/`  
> 视觉锁：`style-lock-html/tokens.css` + `index.html`  
> MCP 回流：`template-catalog.template.md` · `draw-playbook.template.md` + 各图类「附录·配方」  
> 规则：出图只消费令牌，禁止硬编码随机 hex / 自造像素。

## 通用定式

| 项 | 定式 |
|----|------|
| 字体 | Helvetica（fontFamily=2） |
| 线粗糙度 | roughnessness=0（锐利，非手绘） |
| 默认描边 | `#495057` / 2px |
| 正文 | 16px；标题 22；箭头标签 12 |
| 形状优先 | 形状+布局区分角色；颜色只作语义补充 |
| 线型语义 | solid=同步 · dashed=异步/事件 · dotted=数据/弱依赖 |

## 模板 × 预设

| 模板 | 预设 | 布局定式 | 角色令牌 |
|------|------|----------|----------|
| architecture-diagram | clean-tech | 垂直分层 / 水平管道 / hub-spoke；分区先画 | surface light→mid→warm 循环；node primary/accent/muted/highlight |
| flowchart | flowchart | 垂直或水平主路径；判定扁长菱形 | start/process/decision/end/error |
| sequence-diagram | sequence-diagram | 参与者横排；生命线竖虚线；每线一条长激活条 | client/gateway/service/infra；sync/return |
| mind-map | mind-map | 中心辐射；角度=360/分支数 | center + branch1..6 循环 |
| er-diagram | clean-tech | 实体矩形+头部分隔线；关系连线 | primary/secondary/highlight/muted |
| org-chart | clean-tech | 自上而下正交树；无色编码靠尺寸/线宽 | 全 primary；空缺 muted |
| data-flow | clean-tech | 处理=椭圆；存储=accent 矩形；外部=muted | primary/accent/muted |

## 硬约束（出图自查）

1. 跨层优先同列竖直；禁止对角交叉弦  
2. 扇出仅同一源；标签用 labelOffset 错开  
3. 反馈走右侧/下方回路，不斜穿节点群  
4. 入口/边界 → roundness type 3；处理 → type 1  
5. 分区/泳道最先创建（底层）

## 多样覆盖清单

| id | 基于模板 | 内容 | 状态 |
|----|----------|------|------|
| arch-3tier | architecture | 经典三层（接入/应用/数据） | ✅ |
| arch-himes | architecture | HiMES 五层结构（业务样例） | ✅ |
| arch-hub | architecture | hub-spoke 中心辐射 | ✅ |
| arch-pipeline | architecture | 水平管道 | ✅ |
| flow-approve | flowchart | 审批流（含判定/拒绝） | ✅ |
| flow-horizontal | flowchart | 水平发布流 | ✅ |
| legend-lines | guide-base | 线型/角色语义图例 | ✅ |
| seq-order | sequence | 下单支付 | ✅ |
| mm-product | mind-map | 产品主题辐射 | ✅ |
| er-shop | er | 订单域实体 | ✅ |
| org-eng | org-chart | 工程组织 | ✅ |
| dfd-ingest | data-flow | 数据入库流水线 | ✅ |
| smoke-font | guide-base | 字号阶梯 | ✅ |
| smoke-shape | guide-base | 形状×角色 | ✅ |

## 推进阶段

| 阶段 | 内容 | 状态 |
|------|------|------|
| P0 | `gate.ps1` 令牌↔preset 对账 + section 齐全 | ✅ |
| P1 | hub-spoke / 水平架构 / 水平流程 / 线型图例 | ✅ |
| P2 | font·shape smoke + README/Skill 回链 | ✅ |
| P3 | SVG 组件化 / MCP 自动预览 / 截图 CI | 另槽 |

回归：`powershell -NoProfile -File style-lock-html\gate.ps1`

## Obsidian 效果图集

路径：`E:\Learn_zone\Mark_down\Ob_Responsity\Coding_Responsity\Excalidraw\新版\`  
重生成：`node style-lock-html/export-obsidian-gallery.mjs`（需先 `vendors/mcp_excalidraw` build）
