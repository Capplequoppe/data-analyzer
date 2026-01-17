# Task 8.2: Grid Layout System

## Summary

Implement the grid layout system for arranging charts on dashboards with drag-drop and resize capabilities.

## Type

`ui`

## Priority

**Critical** - Required for dashboard composition

## Description

Build the grid layout system that allows users to arrange charts visually. The layout should support drag-and-drop positioning and resize handles, with real-time preview of changes.

### Technology Choice

Use **react-grid-layout** for its mature feature set:
- Drag-and-drop positioning
- Resize handles
- Collision detection
- Responsive breakpoints
- Proven in production

## Acceptance Criteria

- [ ] Install `react-grid-layout` package
- [ ] `DashboardGrid` component:
  - Renders charts in grid layout
  - Accepts layout configuration
  - Emits layout changes
- [ ] Grid configuration:
  - 12 columns
  - Configurable row height (default 100px)
  - Margin/padding between items
  - Bounded to container width
- [ ] Drag-and-drop:
  - Drag charts to reposition
  - Visual feedback during drag
  - Snap to grid
  - Collision prevention
- [ ] Resizing:
  - Resize handles on corners/edges
  - Minimum size enforcement
  - Visual feedback during resize
  - Maintain grid alignment
- [ ] Layout change handling:
  - `onLayoutChange(layout: LayoutItem[])` callback
  - Debounce rapid changes
  - Convert react-grid-layout format to domain format
- [ ] Edit mode vs view mode:
  - View mode: Static layout, no interactions
  - Edit mode: Drag, resize enabled
  - Visual indicator of current mode
- [ ] `GridItem` wrapper component:
  - Wraps chart with grid item container
  - Header with chart name
  - Edit mode controls (remove, configure)
  - Loading state
  - Error boundary
- [ ] Responsive behavior:
  - Breakpoints for different screen sizes
  - Single column on mobile
  - Adjusted columns on tablet
- [ ] Empty slots visualization:
  - Show grid when in edit mode
  - Drop zone indicators
- [ ] Unit/integration tests:
  - Layout rendering
  - Drag-drop behavior
  - Resize behavior
  - Layout conversion

## DashboardGrid Props

```typescript
interface DashboardGridProps {
  layout: DashboardLayout
  charts: Map<ChartId, Chart>
  chartData: Map<ChartId, QueryResult>
  editMode: boolean
  onLayoutChange?: (layout: DashboardLayout) => void
  onChartRemove?: (chartId: ChartId) => void
  onChartConfigure?: (chartId: ChartId) => void
}
```

## Grid Layout View Mode

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│  ┌─────────────────────────────┐  ┌─────────────────────────────────────┐  │
│  │ MRR by Country              │  │ Revenue Trend                       │  │
│  │ ┌─────────────────────────┐ │  │ ┌─────────────────────────────────┐ │  │
│  │ │ ██                      │ │  │ │     ╭──●                        │ │  │
│  │ │ ██  ██                  │ │  │ │    ╱    ╲                       │ │  │
│  │ │ ██  ██  ██              │ │  │ │   ●      ●──●                   │ │  │
│  │ └─────────────────────────┘ │  │ └─────────────────────────────────┘ │  │
│  └─────────────────────────────┘  └─────────────────────────────────────┘  │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │ Customer Distribution                                                │  │
│  │ ┌───────────────────────────────────────────────────────────────┐   │  │
│  │ │            ╱╲                                                 │   │  │
│  │ │           ╱  ╲                                                │   │  │
│  │ │          ╱ A  ╲                                               │   │  │
│  │ └───────────────────────────────────────────────────────────────┘   │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Grid Layout Edit Mode

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│  ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐ │
│                                                                           │ │
│  │ ┌─────────────────────────────┐  ┌─────────────────────────────────┐ │ │
│    │ MRR by Country         [✕] │  │ Revenue Trend              [✕] │   │
│  │ │ ┌─────────────────────────┐│  │ ┌─────────────────────────────┐│ │ │
│    │ │ ██                      ││  │ │     ╭──●                    ││   │
│  │ │ │ ██  ██                  ││  │ │    ╱    ╲                   ││ │ │
│    │ │ ██  ██  ██              ││  │ │   ●      ●──●               ││   │
│  │ │ └─────────────────────────┘│  │ └─────────────────────────────┘│ │ │
│    │                          ⌟│  │                               ⌟│   │
│  │ └─────────────────────────────┘  └─────────────────────────────────┘ │ │
│       ↑ Drag handle                        ↑ Resize handle             │ │
│  │                                                                      │ │
│    ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐   │
│  │                                                                   │ │ │
│         Drop zone (add chart here)                                       │
│  │                                                                   │ │ │
│    └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘   │
│  │                                                                      │ │
│  └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘ │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

## GridItem Component

```
┌───────────────────────────────────────────────────────────────┐
│ ⋮⋮ Chart Title                              [⚙️] [✕]         │ ← Header (drag handle, actions)
├───────────────────────────────────────────────────────────────┤
│                                                               │
│                     Chart Content                             │
│                                                               │
│                                                               │
│                                                               │
│                                                             ⌟ │ ← Resize handle
└───────────────────────────────────────────────────────────────┘
```

## react-grid-layout Mapping

```typescript
// Convert domain layout to react-grid-layout format
function toRGLLayout(layout: DashboardLayout): RGLLayout[] {
  return layout.items.map(item => ({
    i: item.chartId,  // unique identifier
    x: item.x,
    y: item.y,
    w: item.width,
    h: item.height,
    minW: 2,
    minH: 1,
  }))
}

// Convert back to domain format
function fromRGLLayout(rglLayout: RGLLayout[]): LayoutItem[] {
  return rglLayout.map(item => ({
    chartId: item.i,
    x: item.x,
    y: item.y,
    width: item.w,
    height: item.h,
  }))
}
```

## Out of Scope

- Layout animations
- Undo/redo for layout changes
- Layout templates

## Dependencies

- Task 8.1 (Dashboard Domain Model)
- Task 7.3 (Chart components to render in grid)

## Labels

`phase-8`, `ui`, `layout`, `critical`
