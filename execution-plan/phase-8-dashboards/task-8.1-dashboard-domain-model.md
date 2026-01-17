# Task 8.1: Dashboard Domain Model

## Summary

Define the domain model for dashboards, including the Dashboard entity, layout structures, and validation rules.

## Type

`domain`

## Priority

**Critical** - Foundation for dashboard functionality

## Description

Create the domain entities and value objects that represent dashboards and their layouts. Dashboards contain references to charts and specify how those charts should be arranged visually.

## Acceptance Criteria

- [ ] `Dashboard` entity in `src/domain/dashboard/entities/`:
  - `id: DashboardId`
  - `name: string`
  - `description: string | null`
  - `layout: DashboardLayout`
  - `createdAt: Date`
  - `updatedAt: Date`
- [ ] `DashboardId` extends base Identifier
- [ ] `DashboardLayout` value object:
  - `columns: number` (grid columns, default 12)
  - `rowHeight: number` (pixels per row unit)
  - `items: LayoutItem[]`
  - `addItem(item: LayoutItem): DashboardLayout`
  - `removeItem(chartId: ChartId): DashboardLayout`
  - `updateItem(chartId: ChartId, updates: LayoutItemUpdates): DashboardLayout`
  - `getItem(chartId: ChartId): LayoutItem | null`
- [ ] `LayoutItem` value object:
  - `chartId: ChartId`
  - `x: number` (column start, 0-indexed)
  - `y: number` (row start)
  - `width: number` (columns spanned, 1-12)
  - `height: number` (rows spanned, >= 1)
- [ ] Factory methods:
  - `Dashboard.create(props)` - create new dashboard
  - `Dashboard.reconstitute(props)` - hydrate from storage
  - `DashboardLayout.empty()` - empty layout with defaults
- [ ] Dashboard methods:
  - `addChart(chartId: ChartId, position?: LayoutPosition): Dashboard`
  - `removeChart(chartId: ChartId): Dashboard`
  - `updateChartPosition(chartId: ChartId, position: LayoutPosition): Dashboard`
  - `rename(name: string): Dashboard`
  - `updateDescription(description: string | null): Dashboard`
  - `getChartIds(): ChartId[]` - all charts in dashboard
- [ ] Layout validation:
  - Items cannot overlap
  - Items must be within grid bounds (x + width <= columns)
  - Width and height must be positive
  - Position coordinates must be non-negative
- [ ] Auto-positioning:
  - `findNextAvailablePosition(width, height): LayoutPosition`
  - Places new chart in first available slot
- [ ] Domain errors:
  - `ChartAlreadyInDashboardError`
  - `ChartNotInDashboardError`
  - `LayoutOverlapError`
  - `LayoutOutOfBoundsError`
- [ ] Unit tests for:
  - Dashboard CRUD operations
  - Layout item management
  - Overlap detection
  - Auto-positioning

## Domain Model

```
Dashboard (Entity)
├── id: DashboardId
├── name: string
├── description: string | null
├── layout: DashboardLayout
│   ├── columns: number
│   ├── rowHeight: number
│   └── items[]: LayoutItem
│       ├── chartId: ChartId
│       ├── x: number
│       ├── y: number
│       ├── width: number
│       └── height: number
├── createdAt: Date
└── updatedAt: Date
```

## Grid System

12-column grid with arbitrary rows:

```
      0   1   2   3   4   5   6   7   8   9   10  11
    ┌───┬───┬───┬───┬───┬───┬───┬───┬───┬───┬───┬───┐
  0 │   │   │   │   │   │   │   │   │   │   │   │   │
    ├───┼───┼───┼───┼───┼───┼───┼───┼───┼───┼───┼───┤
  1 │   │   │   │   │   │   │   │   │   │   │   │   │
    ├───┼───┼───┼───┼───┼───┼───┼───┼───┼───┼───┼───┤
  2 │   │   │   │   │   │   │   │   │   │   │   │   │
    └───┴───┴───┴───┴───┴───┴───┴───┴───┴───┴───┴───┘

LayoutItem example:
{ chartId: "...", x: 0, y: 0, width: 6, height: 2 }
→ Occupies columns 0-5, rows 0-1
```

## Layout Item Constraints

| Property | Min | Max | Default |
|----------|-----|-----|---------|
| x | 0 | columns - 1 | auto |
| y | 0 | unlimited | auto |
| width | 1 | 12 | 6 |
| height | 1 | unlimited | 2 |

## Overlap Detection

Two items overlap if their rectangles intersect:

```typescript
function overlaps(a: LayoutItem, b: LayoutItem): boolean {
  return !(
    a.x + a.width <= b.x ||
    b.x + b.width <= a.x ||
    a.y + a.height <= b.y ||
    b.y + b.height <= a.y
  )
}
```

## Auto-Positioning Algorithm

When adding a chart without explicit position:
1. Scan rows from top to bottom
2. For each row, scan columns left to right
3. Check if item fits without overlap
4. Return first valid position

## Out of Scope

- Layout templates (predefined arrangements)
- Locked/pinned charts
- Min/max size constraints per chart

## Dependencies

- Task 2.1 (Base Domain Primitives)
- Task 7.1 (ChartId for reference)

## Labels

`phase-8`, `domain`, `entity`, `critical`
