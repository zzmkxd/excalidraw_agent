---
name: "Sequence Diagram"
description: "Time-ordered interactions between participants (lifelines). Vertical time axis, horizontal participant arrangement."
category: "diagram"
---

## Sequence Diagram Template

### Shape Specifications
- **Participant boxes**: 140×50 rectangles at the top of each lifeline, 16pt font, light-blue fill (#a5d8ff), blue stroke (#1971c2)
- **Lifelines**: vertical dashed lines (`strokeStyle: "dashed"`) extending down from each participant box, `strokeColor: #868e96`
- **Activation boxes**: narrow rectangles (20×height) on lifelines, `strokeColor: #1e1e1e`, `backgroundColor: #e9ecef`
- **Message arrows**: horizontal arrows between lifelines, 14pt font for labels
- **Notes/annotations**: rectangles with folded corner effect, light-gray fill, 12pt font, placed beside lifelines

### Layout Rules
- Participants arranged left-to-right with 120px spacing
- Time flows top-to-bottom: earliest interaction at top
- Lifelines extend to cover the full diagram height
- Activation boxes appear/disappear as control returns
- Self-calls: small loop arrows back to the same lifeline

### Arrow Guidelines
- **Synchronous messages**: solid arrow, filled arrowhead, `text: "method(args)"`
- **Return messages**: dashed arrow, open arrowhead (`endArrowhead: "arrow"`), `text: "return value"`
- **Asynchronous messages**: solid arrow, open arrowhead
- **Create messages**: arrow pointing to the created participant box

### Anti-Patterns
- Don't cross lifelines with arrows
- Keep message text short (method name + key args only)
- Don't draw arrows through other participant boxes
- Keep diagram to 5-8 participants max for readability
