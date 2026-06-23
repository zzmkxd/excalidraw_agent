---
name: "Org Chart"
description: "Hierarchical organization chart with top-down tree layout. Manager nodes above, direct reports below."
category: "diagram"
---

## Organization Chart Template

### Shape Specifications
- **Executive/CEO**: 160×60 rectangle, bold border (3px), light-blue fill (#a5d8ff), 18pt font
- **VP/Director**: 140×50 rectangle, light-purple fill (#eebefa), 16pt font
- **Manager**: 120×45 rectangle, light-gray fill (#e9ecef), 14pt font
- **Individual contributor**: 100×40 rectangle, white fill (#ffffff), 14pt font
- **Team labels**: standalone text elements above groups, 16pt bold

### Layout Rules
- Top-down tree: root at top, each level 100px below
- Horizontal distribution: center parent over children
- Siblings: 40px horizontal gap
- Multiple teams: 120px gap between teams at same level
- Connector lines: orthogonal (elbow) lines using `points` or `elbowed: true`

### Connector Guidelines
- Use `line` type with `points` for L-shaped connectors
- Vertical then horizontal: from parent bottom-center to child top-center
- `strokeColor: #868e96`, `strokeWidth: 2`
- No arrowheads on connectors

### Example
```
              [CEO]
            /       \
      [VP Eng]     [VP Sales]
       /    \         |
  [Mgr A] [Mgr B]  [Mgr C]
    |        |        |
  [IC1]   [IC2]    [IC3]
```
