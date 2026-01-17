# Task 7.6: Chart Persistence

## Summary

Implement repository for saving and loading chart definitions.

## Type

`infrastructure`

## Priority

**High** - Required for chart management

## Description

Create the repository layer for persisting chart definitions. Charts reference queries (by QueryId) and store their configuration, mapping, and styling options.

## Acceptance Criteria

- [ ] `ChartRepository` interface in `src/application/ports/`:
  - `save(chart: Chart): Promise<void>`
  - `findById(id: ChartId): Promise<Chart | null>`
  - `findByQueryId(queryId: QueryId): Promise<Chart[]>` - charts using a query
  - `findAll(): Promise<Chart[]>`
  - `delete(id: ChartId): Promise<void>`
  - `exists(id: ChartId): Promise<boolean>`
- [ ] `DuckDBChartRepository` implementation:
  - Stores charts in `_data_lens_charts` table
  - JSON serialization for chart configuration
- [ ] Metadata table schema:
  ```sql
  CREATE TABLE IF NOT EXISTS _data_lens_charts (
    id VARCHAR PRIMARY KEY,
    name VARCHAR NOT NULL,
    description VARCHAR,
    chart_type VARCHAR NOT NULL,
    query_id VARCHAR NOT NULL,
    mapping_json VARCHAR NOT NULL,
    options_json VARCHAR NOT NULL,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
  );
  ```
- [ ] Query reference integrity:
  - Charts reference queries by ID
  - Handle case where referenced query is deleted
  - `findByQueryId` for dependency checking
- [ ] Serialization/deserialization:
  - `DataMapping` → JSON → `DataMapping`
  - `ChartOptions` → JSON → `ChartOptions`
  - Handle nested objects correctly
- [ ] Zustand store for charts:
  - `charts: Chart[]`
  - `loadCharts(): Promise<void>`
  - `saveChart(chart: Chart): Promise<void>`
  - `deleteChart(id: ChartId): Promise<void>`
  - `getChartsByQuery(queryId: QueryId): Chart[]`
- [ ] Application service `ChartService`:
  - `createChart(request: CreateChartRequest): Promise<Chart>`
  - `updateChart(id: ChartId, updates: ChartUpdates): Promise<Chart>`
  - `deleteChart(id: ChartId): Promise<void>`
  - `duplicateChart(id: ChartId, newName: string): Promise<Chart>`
- [ ] Validation:
  - Chart name required and non-empty
  - Referenced query must exist
  - Chart type must be valid
- [ ] Query dependency handling:
  - When deleting a query, show which charts depend on it
  - Option to delete dependent charts or cancel
- [ ] Unit tests for:
  - CRUD operations
  - JSON serialization round-trip
  - Query dependency queries

## Repository Pattern

```
┌─────────────────────────────────────────────────────────────────┐
│                    Application Layer                             │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                   ChartRepository                          │  │
│  │                     <<interface>>                          │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              ▲
                              │ implements
┌─────────────────────────────────────────────────────────────────┐
│                   Infrastructure Layer                           │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │              DuckDBChartRepository                         │  │
│  │  - Uses _data_lens_charts table                            │  │
│  │  - JSON serialization for complex fields                   │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## JSON Serialization Example

```json
{
  "id": "chart-123",
  "name": "MRR by Country",
  "description": "Average MRR grouped by country",
  "chartType": "BAR",
  "queryId": "query-456",
  "mapping": {
    "categoryField": "country",
    "valueFields": [
      { "field": "avg_mrr", "label": "Average MRR", "color": null }
    ],
    "seriesField": null,
    "sizeField": null
  },
  "options": {
    "title": { "text": "MRR by Country", "show": true, "position": "top" },
    "legend": { "show": true, "position": "top" },
    "colors": ["#3b82f6", "#10b981", "#f59e0b"],
    "tooltip": { "show": true, "format": ",.2f" },
    "axis": {
      "xAxis": { "label": "Country", "show": true, "gridLines": false },
      "yAxis": { "label": "MRR ($)", "show": true, "gridLines": true }
    }
  },
  "createdAt": "2024-01-15T10:30:00Z",
  "updatedAt": "2024-01-15T14:22:00Z"
}
```

## Dependency Handling

When deleting a query:
```
┌─────────────────────────────────────────────────────────────────┐
│ Delete Query?                                            [✕]    │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Are you sure you want to delete "MRR Analysis Query"?          │
│                                                                 │
│  ⚠️ This query is used by 3 charts:                             │
│     • MRR by Country (bar chart)                                │
│     • Revenue Trend (line chart)                                │
│     • Customer Distribution (pie chart)                         │
│                                                                 │
│  Deleting this query will also delete these charts.             │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                              [Cancel]    [Delete All]           │
└─────────────────────────────────────────────────────────────────┘
```

## Out of Scope

- Chart versioning/history
- Chart sharing/permissions
- Chart templates

## Dependencies

- Task 7.1 (Chart Domain Model)
- Task 6.10 (Query persistence - for dependency checking)

## Labels

`phase-7`, `infrastructure`, `persistence`, `high-priority`
