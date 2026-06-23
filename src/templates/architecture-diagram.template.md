---
name: "Architecture Diagram"
description: "System architecture with service layers, zones, and data flow. Vertical stack or horizontal grouping."
category: "diagram"
---

## Architecture Diagram Template

### Shape Specifications
- **Service rectangles**: 180×80, light-blue fill (#a5d8ff), blue stroke (#1971c2), 16pt font
- **Component/module rectangles**: 120×60, light-purple fill (#eebefa), purple stroke (#9c36b5), 14pt font
- **Data stores (DB, cache, queue)**: 160×80, light-cyan fill (#99e9f2), cyan stroke (#0c8599), 14pt font
- **External systems**: 160×80, light-gray fill (#e9ecef), gray stroke (#868e96), 14pt font
- **Zone/group backgrounds**: large rectangle, very light fill, low opacity (30-40%), labeled

### Layout Rules
- **Vertical stack**: frontend top → services middle → data bottom
- **Horizontal grouping**: related services at same Y level, 80px horizontal gap
- **Zones**: draw background rectangles FIRST (Drawing Order step 1), label at top-left with 20pt text
- **Layers**: distinct Y bands for presentation / business logic / data tiers
- Minimum 60px vertical gap between layers, 80px between services in a layer

### Arrow Guidelines
- **Sync calls (HTTP/RPC)**: solid arrows, `strokeColor: #1e1e1e`
- **Async/events (message queue)**: dashed arrows, `strokeColor: #e8590c`, `text: "publishes"` or `text: "consumes"`
- **Database queries**: dotted arrows, `strokeColor: #0c8599`, `text: "reads/writes"`
- **External API calls**: solid arrows with `strokeColor: #868e96`, `text: "HTTPS"`

### Example
```
Zone: "Frontend" (gray bg rect)
  [Web App] [Mobile App]

Zone: "Services" (blue bg rect)
  [API Gateway] → [Auth Service] → [User Service]
                      ↓ dashed
                [Message Queue] → [Notification Service]

Zone: "Data" (cyan bg rect)
  [PostgreSQL]  [Redis Cache]  [S3 Storage]
```
