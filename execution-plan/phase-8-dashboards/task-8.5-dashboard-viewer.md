# Task 8.5: Dashboard Viewer

## Summary

Create the dashboard viewer page for displaying dashboards in read-only mode with automatic data refresh.

## Type

`ui`

## Priority

**High** - Primary way users consume dashboards

## Description

Build the dashboard viewer that displays a dashboard with all its charts. This is the consumption view—focused on presenting data cleanly without editing capabilities.

## Acceptance Criteria

- [ ] `DashboardViewerPage` at route `/dashboards/:id`
- [ ] Page header:
  - Dashboard name
  - Description (collapsible if long)
  - Last updated timestamp
  - Actions: Edit, Refresh, Fullscreen, Export
- [ ] Dashboard grid (view mode):
  - Static layout, no drag/resize
  - Charts rendered at specified positions
  - Clean, minimal chrome
- [ ] Chart loading:
  - Each chart loads its data independently
  - Loading state per chart
  - Error state per chart (doesn't break others)
  - Progressive loading (render as available)
- [ ] Data refresh:
  - Manual refresh button
  - Optional auto-refresh interval (configurable)
  - Visual indicator when refreshing
- [ ] Fullscreen mode:
  - Hides navigation/header
  - Dashboard fills screen
  - ESC or button to exit
- [ ] Chart interactions:
  - Hover shows tooltip
  - Click to expand chart (optional modal)
  - Chart-specific interactions preserved
- [ ] Global date range filter:
  - Date range picker in dashboard header
  - Filter applies to all charts with date dimensions
  - Charts without dates are unaffected
  - Persist filter in URL for sharing
- [ ] Drill-down interactions:
  - Click chart segment to filter other charts
  - "Filter by: USA" appears when clicking USA bar
  - "Clear filters" button to reset
  - Cross-filtering between related charts
- [ ] Quick edit access:
  - "Edit Chart" button on chart hover
  - Opens Chart Builder with chart loaded
  - Return to dashboard after save
- [ ] Breadcrumb navigation:
  - Dashboards > [Dashboard Name]
  - Click to return to dashboard list
- [ ] Export functionality:
  - Export dashboard as PDF
  - Export dashboard as PNG image
  - Include all charts at current state
- [ ] Error handling:
  - Chart query fails: Show error in chart area
  - Dashboard not found: 404 page
  - All charts fail: General error message
- [ ] Responsive behavior:
  - Single column on mobile
  - Charts stack vertically
  - Maintain aspect ratios where sensible
- [ ] Loading state:
  - Skeleton layout while loading dashboard
  - Skeleton charts while loading data
- [ ] Performance:
  - Virtualize if many charts (future)
  - Debounce refresh requests
  - Cancel pending requests on unmount

## Dashboard Viewer Layout

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ Sales Overview                                                              │
│ Key sales metrics and trends • Updated 2 minutes ago                        │
│                                                    [🔄] [⛶] [✏️ Edit]      │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌───────────────────────────────────┐  ┌───────────────────────────────┐  │
│  │ MRR by Country                    │  │ Revenue Trend                 │  │
│  │                                   │  │                               │  │
│  │    ██                             │  │       ╭──●                    │  │
│  │    ██  ██                         │  │      ╱    ╲                   │  │
│  │    ██  ██  ██                     │  │     ●      ●──●               │  │
│  │    USA UK  DE                     │  │     J  F  M  A                │  │
│  │                                   │  │                               │  │
│  └───────────────────────────────────┘  └───────────────────────────────┘  │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │ Customer Distribution by Region                                      │  │
│  │                                                                      │  │
│  │                    ╱╲                                                │  │
│  │                   ╱  ╲                                               │  │
│  │                  ╱ NA ╲                                              │  │
│  │                 │      │                                             │  │
│  │                 │ EMEA │                                             │  │
│  │                                                                      │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Chart Loading States

```
┌───────────────────────────────────────┐
│ MRR by Country                        │
│                                       │
│                                       │
│           ⏳ Loading...               │
│                                       │
│                                       │
└───────────────────────────────────────┘

┌───────────────────────────────────────┐
│ MRR by Country                        │
│                                       │
│           ⚠️ Failed to load           │
│           Query execution error       │
│                                       │
│           [Retry]                     │
└───────────────────────────────────────┘
```

## Expanded Chart View

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ MRR by Country                                                       [✕]   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│                                                                             │
│                    ██                                                       │
│                    ██                                                       │
│                    ██      ██                                               │
│                    ██      ██                                               │
│                    ██      ██      ██                                       │
│                    ██      ██      ██      ██                               │
│                    ██      ██      ██      ██      ██                       │
│                    USA     UK      DE      FR      ES                       │
│                                                                             │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Auto-Refresh Configuration

```
┌───────────────────────────────────────┐
│ Refresh Settings                [✕]   │
├───────────────────────────────────────┤
│                                       │
│ Auto-refresh: ☑ Enabled               │
│                                       │
│ Interval:                             │
│ ○ 30 seconds                          │
│ ● 1 minute                            │
│ ○ 5 minutes                           │
│ ○ 15 minutes                          │
│                                       │
│ Last refresh: 10:32:15 AM             │
│                                       │
│              [Apply] [Cancel]         │
└───────────────────────────────────────┘
```

## Out of Scope

- Dashboard sharing via public link
- Annotation/comments (notes on dashboard)
- Real-time streaming updates

## Dependencies

- Task 8.1 (Dashboard Domain Model)
- Task 8.2 (Grid Layout System)
- Task 8.3 (Dashboard Persistence)
- Task 7.3 (Chart components)

## Labels

`phase-8`, `ui`, `page`, `high-priority`
