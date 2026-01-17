# Task 5.6: Schema Diagram Visualization

## Summary

Create a visual schema diagram that displays all tables and their relationships in an entity-relationship diagram style.

## Type

`ui`

## Priority

**Medium** - Enhances understanding but not blocking

## Description

Build an interactive diagram that visualizes the database schema as a graph. Tables are shown as nodes with their columns, and relationships are shown as edges connecting the related columns.

### Diagram Features

1. **Tables as nodes**: Boxes showing table name and columns
2. **Relationships as edges**: Lines connecting related columns
3. **Interactive**: Click to select, drag to move
4. **Navigation**: Click table to navigate to detail view
5. **Zoom/Pan**: Handle large schemas

## Acceptance Criteria

- [ ] `SchemaDiagram` component accessible from Tables page
- [ ] Table visualization:
  - Box with table name header
  - List of columns with type badges
  - Highlight primary/foreign key columns
  - Drag to reposition
- [ ] Relationship visualization:
  - Lines connecting related columns
  - Different line styles for relationship types:
    - Solid line with crow's foot for ONE_TO_MANY
    - Solid line for ONE_TO_ONE
  - Hover to highlight relationship
- [ ] Layout algorithm:
  - Automatic initial layout
  - Manual repositioning persisted
  - Option to reset layout
- [ ] Interaction:
  - Click table to select (highlight)
  - Double-click to navigate to table detail
  - Click relationship to see details
  - Drag to move tables
- [ ] Controls:
  - Zoom in/out buttons or scroll wheel
  - Pan by dragging background
  - Fit to view button
  - Minimap for large schemas (optional)
- [ ] Empty state:
  - Message when no tables exist
  - Link to import data
- [ ] Performance:
  - Handle 20+ tables smoothly
  - Lazy render off-screen elements
- [ ] Export:
  - Export diagram as PNG/SVG
  - Download button with format selector
- [ ] Search and filter:
  - Search box to find tables by name
  - Highlight matching tables in diagram
  - Auto-zoom to found table
  - Filter to show only tables with relationships
- [ ] Relationship creation from diagram:
  - Drag from column to column to create relationship
  - Visual feedback during drag (line follows cursor)
  - Opens relationship editor dialog with fields pre-filled
- [ ] Keyboard navigation:
  - Tab to move between tables
  - Arrow keys to navigate when table selected
  - Enter to open table detail
  - Space to start relationship drag
  - Escape to cancel
- [ ] Responsive behavior:
  - Auto zoom-to-fit when window resizes
  - Touch gestures for mobile (pinch zoom, pan)

## Diagram Layout

```
┌──────────────────────────────────────────────────────────────────────┐
│ Schema Diagram                              [Fit] [+] [-] [Reset]    │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│   ┌─────────────────┐                    ┌─────────────────┐         │
│   │   customers     │                    │     orders      │         │
│   ├─────────────────┤                    ├─────────────────┤         │
│   │ 🔑 customerId   │◄───────────────────│   orderId       │         │
│   │    name         │                    │   customerId ─┘─│         │
│   │    mrr          │                    │   amount        │         │
│   │    country      │                    │   orderDate     │         │
│   │    createdAt    │                    └─────────────────┘         │
│   └─────────────────┘                            │                   │
│          │                                       │                   │
│          │                                       │                   │
│          ▼                                       ▼                   │
│   ┌─────────────────┐                    ┌─────────────────┐         │
│   │ customerActivity│                    │   orderItems    │         │
│   ├─────────────────┤                    ├─────────────────┤         │
│   │   activityId    │                    │   itemId        │         │
│   │   customerId ───│─┘                  │   orderId   ────│─┘       │
│   │   activityType  │                    │   productId     │         │
│   │   score         │                    │   quantity      │         │
│   └─────────────────┘                    └─────────────────┘         │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

## Technology Options

Consider using one of these libraries:
- **React Flow**: Modern, React-native, great DX
- **D3.js**: Powerful but lower-level
- **dagre + custom rendering**: Layout algorithm with custom React rendering
- **mermaid**: Simple but less interactive

**Recommended**: React Flow for its React integration and built-in features.

## Table Node Component

```
┌─────────────────────┐
│ 📋 customers        │  ← Header (table name, icon)
├─────────────────────┤
│ 🔑 customerId  TEXT │  ← Primary key indicator
│    name        TEXT │
│    mrr      DECIMAL │
│    country     TEXT │
└─────────────────────┘
     ▲
     │ Connection point for relationships
```

## Relationship Edge Styles

```
One-to-One:
─────────── (simple line)

One-to-Many:
───────<─── (crow's foot)

Many-to-Many:
───<───>─── (crow's foot both ends)
```

## Saved Layout

- Table positions should be saved
- Stored in application metadata
- Restored on diagram open
- Reset option to use auto-layout

## Out of Scope

- Real-time collaboration
- Diagram editing (create tables from diagram)
- Multiple diagram views
- Printed documentation generation

## Dependencies

- Task 5.1 (Relationship Domain)
- Task 5.2 (Relationship Repository)
- Task 2.2 (Table Entity)

## Labels

`phase-5`, `ui`, `visualization`, `medium-priority`
