---
name: "Mind Map"
description: "Radial hierarchical diagram with a central topic and branching subtopics. Use radiating connections from center."
category: "diagram"
---

## Mind Map Template

### Shape Specifications
- **Central topic**: 180×80 ellipse or rounded rectangle, bold stroke (3px), prominent color, 20pt font, centered
- **Primary branches**: 140×50 rounded rectangles, 16pt font, distinct fill color per branch
- **Sub-branches**: 120×40 rectangles, 14pt font, same color family as parent branch (lighter fill)
- **Leaf nodes**: standalone text elements, 14pt font, no background

### Layout Rules
- Center node at origin (0, 0) or (400, 300)
- Primary branches at 60° intervals around center (or 45° for 8 branches)
- Sub-branches extend radially from primary branches
- Use `startElementId`/`endElementId` for all connecting lines
- Radial spacing: primary branches 150-200px from center, sub-branches 120px from primary

### Arrow/Line Guidelines
- Connecting lines from center to primary: use `line` or `arrow` elements with `endArrowhead: null`
- Primary to sub-branch: thinner lines (`strokeWidth: 1`)
- Use curved paths for organic look: set `points` for the line to create a slight curve

### Color Coding
- Each primary branch gets a unique color family
- Children inherit parent's hue with lighter shade
- Alternating warm/cool colors around the circle helps visual separation

### Example
```
              [Topic A]
                /|\
               / | \
         [A1] [A2] [A3]
         
    CENTER TOPIC
         
              [Topic B]
                /|\
               / | \
         [B1] [B2] [B3]
```
