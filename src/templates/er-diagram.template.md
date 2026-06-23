---
name: "ER Diagram"
description: "Entity-Relationship diagram with entities as named rectangles, attributes listed inside, and relationship lines between them."
category: "diagram"
---

## ER Diagram Template

### Shape Specifications
- **Entity boxes**: width ≥ 180px (wider for more attributes), height auto-calculated from attribute count
- **Entity header**: top portion of the rectangle, bold text via larger font (18pt), separated from attributes by a horizontal line drawn as a separate element
- **Attributes**: listed in entity body, 14pt font, left-aligned
- **Primary key attributes**: underline by prefixing with * or marking with `fontSize: 14` and distinct style
- **Weak entities**: double-border effect using two overlapping rectangles

### Layout Rules
- 80px spacing between entities
- Arrange to minimize arrow crossing
- Parent entities above child entities when possible
- Stagger horizontal positions to avoid long diagonal arrows

### Relationship Arrows
- **One-to-one**: `startArrowhead: null`, `endArrowhead: null` (simple line connecting)
- **One-to-many**: arrow with `endArrowhead: "arrow"`
- **Many-to-many**: both ends with arrowheads
- **Optional relationships**: dashed arrows
- **Identifying relationships**: solid arrows
- Label arrows with relationship name (verb phrase), 12pt font: `text: "places"` or `text: "belongs to"`

### Color Coding (optional)
- Core entities: light-blue fill
- Lookup/reference entities: light-gray fill
- Junction/associative entities: light-purple fill
- Weak entities: light-orange fill

### Example
```
[User] ────has many──── [Order] ────contains──── [OrderItem]
  │                                                        │
  │ belongs to                                             │ references
  │                                                        │
[Company]                                            [Product]
```
