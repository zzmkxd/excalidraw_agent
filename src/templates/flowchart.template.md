---
name: "Flowchart"
description: "Step-by-step process flow with decision branches. Top-to-bottom layout with diamond decisions and labeled arrows."
category: "diagram"
---

## Flowchart Template

### Shape Specifications
- **Process steps**: 140×70 rectangles, light-blue fill (#a5d8ff), blue stroke (#1971c2), 16pt font
- **Decision diamonds**: 120×120 diamonds (width=120, height=120), light-orange fill (#ffd8a8), orange stroke (#e8590c), 14pt font
- **Start/End**: 140×70 rectangles with rounded corners (roundness: { type: 3 }), light-green fill (#b2f2bb) / light-red fill (#ffc9c9), matching stroke
- **Swimlane labels**: standalone text elements, 20pt font, bold color

### Layout Rules
- Vertical flow: 60px spacing between steps
- Decisions align to a grid — keep diamond centers on same X as rectangles
- Branch labels ("Yes"/"No") as arrow text, 14pt font
- Horizontal branches: 80px between diamond and next step
- Never route arrows over shapes — detour around

### Arrow Guidelines
- Process arrows: solid, with arrowhead, `strokeColor: #1e1e1e`
- Branch arrows from decisions: add `text: "Yes"` or `text: "No"` on the arrow
- Use `startElementId`/`endElementId` for all arrows
- Arrows should have `points` if routing around other shapes

### Color Coding (optional)
- Start: green fill
- End: red fill
- Error path: red stroke arrows
- Happy path: green stroke arrows
- Parallel branches: dashed arrows

### Example
```
Start (rounded rect, green) → Validate Input (rect, blue)
                                ↓
                         Valid? (diamond, orange)
                        ↙ Yes        No ↘
                  Process (rect)    Error (rect, red) → End (rounded rect, red)
                        ↓
                  End (rounded rect, green)
```
