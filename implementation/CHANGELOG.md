# 开发日志

> 每次代码改动的唯一真相源。按日期降序排列（最新在前）。
>
> **规则**：
> - 每完成一步**立即**记录，不堆积
> - 每个 entry 必须包含**回退命令**
> - 每个 Phase 开始前标注分隔线 `--- Phase N 开始 ---`

## 回退体系速查

| 级别 | 触发条件 | 命令 |
|------|---------|------|
| **L1** 单文件 | 一步改坏了一个文件 | `git checkout -- <file>` |
| **L2** 阶段 | 连锁改动致多文件受损 | `git stash` → `git reset --hard <phase_start_commit>` |
| **L3** 完全重置 | 架构性错误 | `rm -rf <workdir>` → `unzip mcp_excalidraw-main.zip` |

## 日志格式模板

```markdown
## [YYYY-MM-DD] Phase N: 简短标题

### 步骤 N.4.1 — 描述改了什么
- **文件**：`路径` 第 X-Y 行
- **操作**：做了什么改动
- **参照**：引用了哪个开源项目代码（或"无"）
- **验证**：如何验证改动正确
- **回退**：`git checkout -- <file>`
```

---

<!--
    日志内容从下面开始，按日期降序追加。
    每次改动完成一行就把这个注释替换为实际条目。
-->

## [2026-05-30] 项目初始化

### 初始状态
- **文件**：全部
- **操作**：创建 `implementation/` 目录结构，编写 4 Phase 文件 + README + CHANGELOG
- **参照**：6 个研究文档（`../notes/excalidraw-ai-plan/01-*.md` ~ `../notes/excalidraw-ai-plan/06-*.md`）
- **验证**：git status 确认目录存在
- **回退**：`rm -rf implementation/` 删除整个目录
