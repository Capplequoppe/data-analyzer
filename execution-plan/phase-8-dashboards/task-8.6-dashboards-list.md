# Task 8.6: Dashboards List Page

## Summary

Create the dashboards list page showing all saved dashboards with management capabilities.

## Type

`ui`

## Priority

**Medium** - Navigation hub for dashboards

## Description

Build the page that lists all dashboards, serving as the main entry point for the dashboard section. Users can view, create, edit, and delete dashboards from this page.

## Acceptance Criteria

- [ ] `DashboardsPage` at route `/dashboards` (or `/`)
- [ ] Dashboard list display:
  - Card or list view for each dashboard
  - Dashboard name (linked to viewer)
  - Description (truncated)
  - Chart count
  - Last updated timestamp
  - Thumbnail preview (optional)
- [ ] Actions per dashboard:
  - View: Navigate to viewer
  - Edit: Navigate to builder
  - Duplicate: Create copy with "(Copy)" suffix
  - Delete: Confirmation dialog
- [ ] Bulk actions:
  - Multi-select dashboards via checkboxes
  - "Select All" / "Deselect All" toggle
  - Bulk delete with single confirmation
  - Bulk export selected dashboards
- [ ] Create new dashboard:
  - Prominent "Create Dashboard" button
  - Quick-start: Empty dashboard or from template
- [ ] Search and filter:
  - Search by name
  - Sort by: Name, Created, Updated
  - Filter by: Recently viewed (future)
- [ ] Empty state:
  - "No dashboards yet"
  - "Create your first dashboard" button
  - Brief explanation of dashboards
- [ ] Quick actions:
  - Hover actions on cards
  - Context menu (right-click or button)
- [ ] Grid or list view toggle (optional)
- [ ] Responsive layout:
  - Responsive card grid
  - Stack on mobile

## Dashboards List UI

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ Dashboards                                                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│ [🔍 Search dashboards...____________]                [+ Create Dashboard]   │
│                                                                             │
│ ┌─────────────────────────────────────────────────────────────────────────┐ │
│ │ ┌─────────────────────┐  ┌─────────────────────┐  ┌─────────────────┐   │ │
│ │ │  ┌───────────────┐  │  │  ┌───────────────┐  │  │  ┌───────────┐  │   │ │
│ │ │  │ ▪▪ ▪▪ ▪▪     │  │  │  │     ╱╲        │  │  │  │           │  │   │ │
│ │ │  │ ▪▪ ▪▪        │  │  │  │    ╱  ╲       │  │  │  │  📊 📊 📊 │  │   │ │
│ │ │  │ ▪▪           │  │  │  │   ╱    ╲      │  │  │  │  📊 📊    │  │   │ │
│ │ │  └───────────────┘  │  │  └───────────────┘  │  │  └───────────┘  │   │ │
│ │ │                     │  │                     │  │                 │   │ │
│ │ │ Sales Overview      │  │ Customer Insights   │  │ Q1 Report       │   │ │
│ │ │ 4 charts • Updated  │  │ 3 charts • Updated  │  │ 6 charts • Up..│   │ │
│ │ │ 2 hours ago    [⋯]  │  │ 1 day ago      [⋯]  │  │ 3 days ago [⋯] │   │ │
│ │ └─────────────────────┘  └─────────────────────┘  └─────────────────┘   │ │
│ │                                                                         │ │
│ │ ┌─────────────────────┐  ┌─────────────────────┐                        │ │
│ │ │  ┌───────────────┐  │  │  ┌───────────────┐  │                        │ │
│ │ │  │   ●─────●     │  │  │  │ ██ ██ ██ ██   │  │                        │ │
│ │ │  │  ╱       ╲    │  │  │  │ ██ ██ ██      │  │                        │ │
│ │ │  │ ●         ●   │  │  │  │ ██ ██         │  │                        │ │
│ │ │  └───────────────┘  │  │  └───────────────┘  │                        │ │
│ │ │                     │  │                     │                        │ │
│ │ │ Trend Analysis      │  │ Regional Breakdown  │                        │ │
│ │ │ 2 charts • Updated  │  │ 5 charts • Updated  │                        │ │
│ │ │ 1 week ago     [⋯]  │  │ 2 weeks ago    [⋯]  │                        │ │
│ │ └─────────────────────┘  └─────────────────────┘                        │ │
│ └─────────────────────────────────────────────────────────────────────────┘ │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Dashboard Card

```
┌─────────────────────────────────────┐
│  ┌─────────────────────────────┐   │
│  │     [Thumbnail Preview]     │   │  ← Mini preview of layout
│  │      📊  📈                 │   │
│  │      🥧                     │   │
│  └─────────────────────────────┘   │
│                                    │
│  Sales Overview                    │  ← Dashboard name (clickable)
│  Key sales metrics and trends      │  ← Description (truncated)
│                                    │
│  4 charts • Updated 2 hours ago    │  ← Metadata
│                            [⋯]     │  ← Actions menu
└────────────────────────────────────┘
```

## Actions Menu

```
[⋯] ▼
┌──────────────────┐
│ 👁️ View          │
│ ✏️ Edit          │
│ 📋 Duplicate     │
│ ─────────────── │
│ 🗑️ Delete        │
└──────────────────┘
```

## Delete Confirmation

```
┌─────────────────────────────────────────────────────────────────┐
│ Delete Dashboard?                                        [✕]    │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Are you sure you want to delete "Sales Overview"?              │
│                                                                 │
│  This dashboard contains 4 charts. The charts themselves        │
│  will not be deleted.                                           │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                              [Cancel]    [Delete Dashboard]     │
└─────────────────────────────────────────────────────────────────┘
```

## Empty State

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│                         📊                                       │
│                                                                 │
│              No dashboards yet                                  │
│                                                                 │
│   Dashboards let you combine multiple charts into               │
│   cohesive analytical views. Create your first dashboard        │
│   to get started!                                               │
│                                                                 │
│                [+ Create Your First Dashboard]                  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Out of Scope

- Dashboard categories/folders
- Dashboard favoriting
- Dashboard sharing

## Dependencies

- Task 8.3 (Dashboard Persistence)
- Task 8.4 (Dashboard Builder - for navigation)
- Task 8.5 (Dashboard Viewer - for navigation)

## Labels

`phase-8`, `ui`, `page`, `medium-priority`
