# Phase 8: Dashboard System

## Overview

This phase implements the dashboard system where users can compose multiple charts into cohesive analytical views. Dashboards provide a way to combine related visualizations, monitor key metrics, and tell data stories.

## Goals

- Create dashboard domain model
- Implement dashboard layout system (grid-based)
- Build dashboard builder interface
- Enable chart arrangement and sizing
- Support dashboard persistence and management

## Context

Dashboards are the culmination of the user's work—where imported data, queries, and charts come together to provide insights at a glance. A well-designed dashboard system should:

- Allow flexible chart arrangement
- Support responsive layouts
- Enable quick viewing and navigation
- Provide a focused viewing experience

### Dashboard Structure

```
Dashboard
├── Header (title, description, actions)
├── Layout Grid
│   ├── Cell (chart)
│   ├── Cell (chart)
│   ├── Cell (chart)
│   └── ...
└── Metadata (created, updated)
```

## Prerequisites

- Phase 7 completed (charts to place on dashboards)

## Tasks

| Task | Title | Priority |
|------|-------|----------|
| [8.1](./task-8.1-dashboard-domain-model.md) | Dashboard Domain Model | Critical |
| [8.2](./task-8.2-layout-system.md) | Grid Layout System | Critical |
| [8.3](./task-8.3-dashboard-persistence.md) | Dashboard Persistence | High |
| [8.4](./task-8.4-dashboard-builder.md) | Dashboard Builder UI | High |
| [8.5](./task-8.5-dashboard-viewer.md) | Dashboard Viewer | High |
| [8.6](./task-8.6-dashboards-list.md) | Dashboards List Page | Medium |

## Completion Criteria

Phase 8 is complete when:

- [ ] User can create new dashboards
- [ ] User can add existing charts to dashboard
- [ ] User can arrange charts in a grid layout
- [ ] User can resize charts
- [ ] User can remove charts from dashboard
- [ ] Dashboards are saved with layout
- [ ] Dashboard viewer shows all charts
- [ ] Charts in dashboard update with fresh data
- [ ] Dashboard list shows all dashboards
- [ ] Dashboard can be renamed, described, deleted

## Domain Model

### Dashboard Entity

```
Dashboard (Entity)
├── id: DashboardId
├── name: string
├── description: string | null
├── layout: DashboardLayout
├── createdAt: Date
└── updatedAt: Date

DashboardLayout (Value Object)
├── columns: number (grid columns, e.g., 12)
├── rowHeight: number (pixels per row unit)
└── items: LayoutItem[]

LayoutItem (Value Object)
├── chartId: ChartId
├── x: number (column position, 0-indexed)
├── y: number (row position)
├── width: number (columns spanned)
└── height: number (rows spanned)
```

## Layout System

Use a 12-column grid system (similar to Bootstrap/Tailwind):
- 12 columns provide good flexibility (2, 3, 4, 6 column layouts)
- Row height is fixed (e.g., 100px per row unit)
- Charts can span multiple columns and rows
- Items are positioned with x, y, width, height

### Example Layout

```
┌───────────────────────────────────────────────────────────────────┐
│ Col: 1   2   3   4   5   6   7   8   9   10  11  12              │
├───────────────────────────────────────────────────────────────────┤
│ ┌───────────────────┐ ┌───────────────────────────────────────┐  │
│ │                   │ │                                       │  │ Row 1
│ │  Chart A          │ │  Chart B                              │  │
│ │  (4 cols x 2 rows)│ │  (8 cols x 2 rows)                    │  │ Row 2
│ │                   │ │                                       │  │
│ └───────────────────┘ └───────────────────────────────────────┘  │
│ ┌───────────────────────────┐ ┌───────────────────────────────┐  │
│ │                           │ │                               │  │ Row 3
│ │  Chart C                  │ │  Chart D                      │  │
│ │  (6 cols x 2 rows)        │ │  (6 cols x 2 rows)            │  │ Row 4
│ │                           │ │                               │  │
│ └───────────────────────────┘ └───────────────────────────────┘  │
└───────────────────────────────────────────────────────────────────┘
```

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                   Dashboard Builder Page                         │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │ Chart Picker │ Grid Layout Editor │ Dashboard Settings      ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   Dashboard Domain Model                         │
│                 (Dashboard entity + layout)                      │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Layout Components                             │
│          (react-grid-layout or custom grid)                      │
└─────────────────────────────────────────────────────────────────┘
```

## Technology Options

For the grid layout, consider:
- **react-grid-layout**: Battle-tested, drag-drop, resize
- **Custom implementation**: More control, more work
- **CSS Grid + custom drag**: Simpler but less features

**Recommended**: react-grid-layout for its mature feature set.

## Notes for Implementers

- Test with various chart counts (1, 5, 20 charts)
- Consider performance with many charts rendering
- Handle responsive behavior carefully
- Charts should load progressively (not block dashboard)
- Consider empty dashboard state
