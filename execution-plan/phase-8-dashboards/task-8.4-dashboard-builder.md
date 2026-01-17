# Task 8.4: Dashboard Builder UI

## Summary

Create the dashboard builder interface for creating and editing dashboards, including chart selection and layout arrangement.

## Type

`ui`

## Priority

**High** - Main interface for building dashboards

## Description

Build the dashboard builder page where users create and edit dashboards. The interface combines a chart picker, layout editor, and settings panel to compose comprehensive analytical views.

## Acceptance Criteria

- [ ] `DashboardBuilderPage` at routes:
  - `/dashboards/new` - create new dashboard
  - `/dashboards/:id/edit` - edit existing dashboard
- [ ] Page sections:
  - Header: Dashboard name, save/cancel actions
  - Left panel: Chart picker
  - Center: Dashboard grid (edit mode)
  - Right panel: Dashboard settings
- [ ] Chart picker panel:
  - List of all saved charts
  - Search/filter
  - Chart preview on hover
  - Drag-to-add or click-to-add
  - Shows which charts are already on dashboard
- [ ] Add chart interaction:
  - Click: Add to next available position
  - Drag: Drop at specific position
  - Visual feedback during drag
- [ ] Dashboard grid (edit mode):
  - DashboardGrid component in edit mode
  - Drag to reposition charts
  - Resize handles
  - Remove button per chart
  - Shows drop zones
- [ ] Dashboard settings panel:
  - Dashboard name (editable)
  - Description (editable)
  - Layout settings (row height, optional)
- [ ] Actions:
  - "Save Dashboard" button
  - "Preview" toggle (switch to view mode)
  - "Cancel" / "Discard changes"
- [ ] Save flow:
  - Validate dashboard has name
  - Validate at least one chart (or allow empty?)
  - Save and navigate to viewer
- [ ] Edit mode:
  - Load existing dashboard
  - Show current charts and layout
  - "Save" vs "Save as New"
- [ ] Empty dashboard state:
  - Message: "Add charts to your dashboard"
  - Visual pointer to chart picker
- [ ] Auto-save draft:
  - Save work-in-progress to localStorage
  - Restore on return
- [ ] Undo/Redo support:
  - Track all layout changes (add, remove, move, resize)
  - Undo stack with 50+ action history
  - Ctrl+Z / Ctrl+Shift+Z keyboard shortcuts
  - Undo/redo buttons in toolbar
- [ ] Alignment guides:
  - Show alignment lines when dragging charts
  - Snap to other chart edges
  - Snap to grid lines
  - Visible grid toggle for precise placement
- [ ] Layout templates:
  - Pre-built layout presets (2x2, 3-across, sidebar)
  - "Apply template" overwrites current layout
  - Quick start for common dashboard structures
- [ ] Chart management:
  - Copy/paste charts within dashboard
  - Copy charts from other dashboards
  - "Lock layout" mode to prevent accidental changes
- [ ] Keyboard navigation:
  - Tab to select charts
  - Arrow keys to move selected chart
  - Delete to remove selected chart
  - Shift+Arrow to resize
  - Escape to deselect
- [ ] Breadcrumb navigation:
  - Dashboards > [Dashboard Name] > Edit
  - Click to navigate back to dashboard viewer or list

## Page Layout

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ Edit Dashboard: Sales Overview                    [Preview] [Cancel] [Save] │
├───────────────────────────┬─────────────────────────────────────────────────┤
│                           │                                                 │
│  Available Charts         │  Dashboard Layout                               │
│  ┌─────────────────────┐  │  ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐│
│  │ 🔍 Search charts... │  │                                               ││
│  └─────────────────────┘  │  │ ┌─────────────────┐ ┌─────────────────────┐││
│                           │    │ MRR by Country  │ │ Revenue Trend       │ │
│  ┌─────────────────────┐  │  │ │               ✕│ │                   ✕│││
│  │ 📊 MRR by Country ✓ │  │    │   [Chart]      │ │   [Chart]          │ │
│  │ Bar chart           │  │  │ │                │ │                    │││
│  └─────────────────────┘  │    └─────────────────┘ └─────────────────────┘ │
│  ┌─────────────────────┐  │  │                                            ││
│  │ 📈 Revenue Trend ✓  │  │    ┌──────────────────────────────────────┐   │
│  │ Line chart          │  │  │ │ Customer Distribution              ✕│  ││
│  └─────────────────────┘  │    │                                      │   │
│  ┌─────────────────────┐  │  │ │          [Chart]                    │  ││
│  │ 🥧 Customer Dist ✓  │  │    │                                      │   │
│  │ Pie chart           │  │  │ └──────────────────────────────────────┘  ││
│  └─────────────────────┘  │                                               │
│  ┌─────────────────────┐  │  │ ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐  ││
│  │ 📉 Score Trends     │  │         Drop chart here to add              │
│  │ Area chart          │  │  │ └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘  ││
│  └─────────────────────┘  │                                               │
│                           │  └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘│
│  [+ Create New Chart]     │                                                 │
│                           │                                                 │
└───────────────────────────┴─────────────────────────────────────────────────┘
```

## Chart Picker

```
┌─────────────────────────────────────────┐
│ Available Charts                         │
├─────────────────────────────────────────┤
│ 🔍 [Search charts...____________]       │
│                                         │
│ ┌─────────────────────────────────────┐ │
│ │ 📊 MRR by Country              ✓    │ │  ✓ = Already in dashboard
│ │ Bar chart • Source: customers       │ │
│ │                        [+ Add]      │ │
│ └─────────────────────────────────────┘ │
│ ┌─────────────────────────────────────┐ │
│ │ 📈 Revenue Trend               ✓    │ │
│ │ Line chart • Source: orders         │ │
│ │                        [Added]      │ │
│ └─────────────────────────────────────┘ │
│ ┌─────────────────────────────────────┐ │
│ │ 📉 Score Distribution               │ │
│ │ Histogram • Source: activities      │ │
│ │                        [+ Add]      │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ ─────────────────────────────────────── │
│                                         │
│ [+ Create New Chart]                    │
│                                         │
└─────────────────────────────────────────┘
```

## Dashboard Settings Panel

```
┌─────────────────────────────────────────┐
│ Dashboard Settings                       │
├─────────────────────────────────────────┤
│                                         │
│ Name *                                  │
│ [Sales Overview___________________]     │
│                                         │
│ Description                             │
│ [Key sales metrics and trends________] │
│ [________________________________]      │
│                                         │
│ ─────────────────────────────────────── │
│                                         │
│ Layout Options                          │
│                                         │
│ Row Height: [100] px                    │
│                                         │
│ ☐ Compact layout (remove gaps)          │
│                                         │
└─────────────────────────────────────────┘
```

## Empty Dashboard State

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│                         📊                                       │
│                                                                 │
│            Your dashboard is empty                              │
│                                                                 │
│   ← Drag charts from the sidebar or click "+ Add"               │
│      to add charts to your dashboard.                           │
│                                                                 │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Out of Scope

- Dashboard sharing via URL
- Real-time collaborative editing

## Dependencies

- Task 8.1 (Dashboard Domain Model)
- Task 8.2 (Grid Layout System)
- Task 8.3 (Dashboard Persistence)
- Task 7.6 (Charts for picker)

## Labels

`phase-8`, `ui`, `page`, `high-priority`
