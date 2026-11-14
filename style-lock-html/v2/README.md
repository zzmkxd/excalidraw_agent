# Quiet Spec · HTML v2 · Hybrid Light

主色冷静蓝灰偏 IBM；角色色够用、描边浅；唯一实色强调 = highlight。  
改某一张图 → `diagrams/<slug>.html`。

## 文件地图

| 路径 | 作用 |
|------|------|
| `index.html` | 目录：原理 + 色板 + 跳转 |
| `tokens.css` | Hybrid Light 令牌 |
| `layout.css` | 页壳 |
| `nav.js` | 目录 / 顶栏 / 上下页 |
| `diagrams/<slug>.html` | 单图 SVG |
| `gate.ps1` | 结构 + 色板断言 |

## 色板

| 角色 | stroke / fill |
|------|----------------|
| primary | `#94A3B8` / `#FFF` |
| highlight | `#5B9F9A` / `#EAF6F4` |
| data | `#8FA0B3` / `#F2F5F8` |
| decision | `#6FAE8E` / `#F0F5F2` |
| start | `#9AA1A6` / `#F5F6F7` |
| error | `#D08080` / `#FBF2F2` |
| zone active / muted | `#D5DCE3/#F4F7FA` · `#E4E6EA/#F8F8F6` |
| ink / page | `#1D2430` · `#F6F7F9` |

规则：白底为主；中饱和色不全图描边；禁止回退到 `#2F6F9F` 深主色。

## 单图自检

见 `DIAGRAM-RULES.md`（比例 / 字色×框 / 连线 / 图类逻辑）。
