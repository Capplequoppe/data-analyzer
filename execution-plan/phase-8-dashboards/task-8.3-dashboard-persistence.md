# Task 8.3: Dashboard Persistence

## Summary

Implement repository for saving and loading dashboard definitions, including layout configurations.

## Type

`infrastructure`

## Priority

**High** - Required for saving dashboards

## Description

Create the repository layer for persisting dashboards. Dashboards reference charts and store layout information that defines how those charts are arranged.

## Acceptance Criteria

- [ ] `DashboardRepository` interface in `src/application/ports/`:
  - `save(dashboard: Dashboard): Promise<void>`
  - `findById(id: DashboardId): Promise<Dashboard | null>`
  - `findAll(): Promise<Dashboard[]>`
  - `delete(id: DashboardId): Promise<void>`
  - `exists(id: DashboardId): Promise<boolean>`
  - `findByChartId(chartId: ChartId): Promise<Dashboard[]>` - dashboards using a chart
- [ ] `DuckDBDashboardRepository` implementation:
  - Stores dashboards in `_data_lens_dashboards` table
  - JSON serialization for layout
- [ ] Metadata table schema:
  ```sql
  CREATE TABLE IF NOT EXISTS _data_lens_dashboards (
    id VARCHAR PRIMARY KEY,
    name VARCHAR NOT NULL,
    description VARCHAR,
    layout_json VARCHAR NOT NULL,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
  );
  ```
- [ ] Layout serialization:
  - `DashboardLayout` → JSON → `DashboardLayout`
  - Handle nested items array
  - Preserve all positioning data
- [ ] Chart reference integrity:
  - Dashboards reference charts by ID
  - Handle case where referenced chart is deleted
  - `findByChartId` for dependency checking
- [ ] Zustand store for dashboards:
  - `dashboards: Dashboard[]`
  - `loadDashboards(): Promise<void>`
  - `saveDashboard(dashboard: Dashboard): Promise<void>`
  - `deleteDashboard(id: DashboardId): Promise<void>`
  - `getDashboardsWithChart(chartId: ChartId): Dashboard[]`
- [ ] Application service `DashboardService`:
  - `createDashboard(request: CreateDashboardRequest): Promise<Dashboard>`
  - `updateDashboard(id: DashboardId, updates: DashboardUpdates): Promise<Dashboard>`
  - `deleteDashboard(id: DashboardId): Promise<void>`
  - `addChartToDashboard(dashboardId, chartId, position?): Promise<Dashboard>`
  - `removeChartFromDashboard(dashboardId, chartId): Promise<Dashboard>`
  - `updateLayout(dashboardId, layout: DashboardLayout): Promise<Dashboard>`
  - `duplicateDashboard(id: DashboardId, newName: string): Promise<Dashboard>`
- [ ] Chart dependency handling:
  - When deleting a chart, check which dashboards use it
  - Option to remove chart from dashboards or cancel delete
- [ ] Unit tests for:
  - CRUD operations
  - Layout serialization round-trip
  - Chart dependency queries

## JSON Serialization Example

```json
{
  "id": "dashboard-123",
  "name": "Sales Overview",
  "description": "Key sales metrics and trends",
  "layout": {
    "columns": 12,
    "rowHeight": 100,
    "items": [
      {
        "chartId": "chart-456",
        "x": 0,
        "y": 0,
        "width": 6,
        "height": 2
      },
      {
        "chartId": "chart-789",
        "x": 6,
        "y": 0,
        "width": 6,
        "height": 2
      },
      {
        "chartId": "chart-abc",
        "x": 0,
        "y": 2,
        "width": 12,
        "height": 3
      }
    ]
  },
  "createdAt": "2024-01-15T10:30:00Z",
  "updatedAt": "2024-01-15T14:22:00Z"
}
```

## Chart Deletion Handling

When deleting a chart:
```
┌─────────────────────────────────────────────────────────────────┐
│ Delete Chart?                                            [✕]    │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Are you sure you want to delete "MRR by Country"?              │
│                                                                 │
│  ⚠️ This chart appears in 2 dashboards:                         │
│     • Sales Overview                                            │
│     • Executive Summary                                         │
│                                                                 │
│  The chart will be removed from these dashboards.               │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                              [Cancel]    [Delete Chart]         │
└─────────────────────────────────────────────────────────────────┘
```

## Orphan Chart Handling

When a chart is deleted, dashboards should:
1. Remove the layout item for that chart
2. Keep other charts in place
3. Optionally compact the layout (move items up)

## Out of Scope

- Dashboard versioning/history
- Dashboard sharing/permissions
- Dashboard templates

## Dependencies

- Task 8.1 (Dashboard Domain Model)
- Task 7.6 (Chart persistence - for dependency checking)

## Labels

`phase-8`, `infrastructure`, `persistence`, `high-priority`
