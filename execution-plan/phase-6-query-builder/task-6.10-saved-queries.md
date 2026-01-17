# Task 6.10: Saved Queries

## Summary

Implement persistence and management of saved queries, including a queries list page.

## Type

`feature`

## Priority

**High** - Essential for preserving user work (elevated from Medium per Product Owner review)

## Description

Allow users to save, list, edit, and delete queries. Saved queries serve as reusable starting points for analysis and can be used as data sources for charts and dashboards.

## Acceptance Criteria

- [ ] `QueryRepository` interface in `src/application/ports/`:
  - `save(query: Query): Promise<void>`
  - `findById(id: QueryId): Promise<Query | null>`
  - `findAll(): Promise<Query[]>`
  - `delete(id: QueryId): Promise<void>`
  - `exists(id: QueryId): Promise<boolean>`
- [ ] `DuckDBQueryRepository` implementation:
  - Stores queries in `_data_lens_queries` table
  - JSON serialization for query definition
- [ ] Metadata table schema:
  ```sql
  CREATE TABLE IF NOT EXISTS _data_lens_queries (
    id VARCHAR PRIMARY KEY,
    name VARCHAR NOT NULL,
    description VARCHAR,
    definition_json VARCHAR NOT NULL,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
  );
  ```
- [ ] `QueriesPage` at route `/queries`:
  - List of all saved queries
  - Search/filter by name
  - Sort by name, created date, updated date
  - Create new query button
- [ ] Query list item displays:
  - Query name
  - Description (truncated)
  - Source table name
  - Created/updated date
  - Actions: Edit, Duplicate, Delete
- [ ] Query actions:
  - Edit: Navigate to query builder with query loaded
  - Duplicate: Create copy with "(Copy)" suffix
  - Delete: Confirmation dialog, then delete
- [ ] Bulk actions:
  - Multi-select queries via checkboxes
  - "Select All" / "Deselect All" toggle
  - Bulk delete with single confirmation
  - Bulk export selected queries
- [ ] Enhanced delete confirmation:
  - Show query name and description
  - Show dependent charts and dashboards
  - "This query is used by: 2 charts, 1 dashboard"
  - Warn about cascading effects
- [ ] Query card/row design:
  - Click anywhere to open query builder
  - Action buttons on hover or menu
- [ ] Empty state:
  - "No saved queries yet"
  - "Create your first query" button
- [ ] Delete confirmation:
  - Show query name
  - Warn if query is used in dashboards (Phase 8)
- [ ] Zustand store for queries:
  - `queries: Query[]`
  - `loadQueries(): Promise<void>`
  - `saveQuery(query: Query): Promise<void>`
  - `deleteQuery(id: QueryId): Promise<void>`
- [ ] Integration with Query Builder:
  - Save button persists query
  - Edit mode loads existing query
  - Update existing vs create new logic

## QueriesPage UI

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ Queries                                                                     │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│ [🔍 Search queries..._______________]              [+ Create Query]         │
│                                                                             │
│ ┌─────────────────────────────────────────────────────────────────────────┐ │
│ │ 📊 Average MRR by Country                                      [⋯]     │ │
│ │ Shows average monthly recurring revenue grouped by country              │ │
│ │ Source: customers • Created: Jan 15, 2024                               │ │
│ └─────────────────────────────────────────────────────────────────────────┘ │
│                                                                             │
│ ┌─────────────────────────────────────────────────────────────────────────┐ │
│ │ 📊 Customer Activity Scores by Region                          [⋯]     │ │
│ │ P95 activity score segmented by region and account manager              │ │
│ │ Source: customerActivities + customers • Created: Jan 12, 2024          │ │
│ └─────────────────────────────────────────────────────────────────────────┘ │
│                                                                             │
│ ┌─────────────────────────────────────────────────────────────────────────┐ │
│ │ 📊 Orders by Month                                             [⋯]     │ │
│ │ Monthly order count and total revenue                                   │ │
│ │ Source: orders • Created: Jan 10, 2024                                  │ │
│ └─────────────────────────────────────────────────────────────────────────┘ │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Action Menu

```
[⋯] ▼
┌──────────────────┐
│ ✏️ Edit          │
│ 📋 Duplicate     │
│ ─────────────── │
│ 🗑️ Delete        │
└──────────────────┘
```

## Delete Confirmation

```
┌─────────────────────────────────────────────────────────────────┐
│ Delete Query?                                            [✕]    │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Are you sure you want to delete "Average MRR by Country"?      │
│                                                                 │
│  ⚠️ This query is used in 2 charts. Deleting it will           │
│     affect those charts.                                        │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                              [Cancel]    [Delete Query]         │
└─────────────────────────────────────────────────────────────────┘
```

## Empty State

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│                     📊                                           │
│                                                                 │
│              No saved queries yet                               │
│                                                                 │
│    Create queries to analyze your data and build               │
│    visualizations and dashboards.                               │
│                                                                 │
│                  [+ Create Your First Query]                    │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Out of Scope

- Query categories/folders
- Query sharing
- Query permissions

## Dependencies

- Task 6.1 (Query Domain Model)
- Task 6.9 (Query Builder Page)

## Labels

`phase-6`, `feature`, `persistence`, `medium-priority`
