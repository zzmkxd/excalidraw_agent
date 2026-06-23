---
name: "Data Flow Diagram"
description: "How data moves through a system: processes, data stores, external entities, and data flows. Left-to-right or top-to-bottom."
category: "diagram"
---

## Data Flow Diagram (DFD) Template

### Shape Specifications
- **Process bubbles**: 120×120 ellipses (or circles), 14pt font inside, light-blue fill (#a5d8ff), blue stroke (#1971c2)
- **Data stores**: 160×30 open-ended rectangles (two parallel horizontal lines or a rectangle with one open end), 12pt font label, light-cyan fill (#99e9f2)
- **External entities (terminators)**: 120×80 rectangles, light-gray fill (#e9ecef), gray stroke (#868e96), 14pt font — placed at diagram edges
- **Data flows**: arrows between processes/stores/entities with data description text

### Layout Rules
- **Data moves left-to-right**: sources on left, sinks on right
- Processes in the middle, data stores at bottom
- External entities at the diagram edges (left and right)
- 80px spacing between processes, 60px to data stores
- Number each process: `text: "1.0 Login"`, `text: "2.0 Process Order"`, etc.

### Arrow Guidelines
- **Data flows**: solid arrows, `strokeColor: #1e1e1e`
- Flow labels on arrows: describe WHAT data moves: `text: "user credentials"`, `text: "order details"`
- Arrow direction indicates data movement direction
- Bidirectional flows: two separate arrows, one each direction

### Rules for DFDs
- Every process must have at least one input and one output
- Data cannot move directly between two data stores (must go through a process)
- Data cannot move directly between two external entities
- Process names should be verb phrases: "Validate Order", "Generate Report"

### Example
```
[Customer] → "order form" → (1.0 Validate Order) → "validated order" → (2.0 Process Payment)
  (external)                                                     ↓ "payment status"
                                                          [Orders DB]
                                                             (data store)
```
