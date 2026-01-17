# Task 6.9: Query Builder Page Integration

## Summary

Integrate all query builder components into a cohesive query builder page with results preview and execution.

## Type

`ui`

## Priority

**High** - Main user interface for building queries

## Description

Create the main query builder page that combines table selection, filters, aggregations, and results preview into a unified experience. The page should allow users to iteratively build queries and see results in real-time.

## Acceptance Criteria

- [ ] `QueryBuilderPage` at routes:
  - `/queries/new` - create new query
  - `/queries/:id` - edit existing query
- [ ] Page layout with three sections:
  - Left panel: Query configuration
  - Right panel: Results preview
  - Bottom: SQL preview (collapsible)
- [ ] Query configuration sections:
  - Table selector (source table)
  - Joins panel
  - Columns selector
  - Filters builder
  - Aggregations builder
  - Group by builder
  - Sort/order configuration
  - Limit setting
- [ ] Results preview:
  - Auto-refresh on query changes (debounced)
  - Manual refresh button
  - Loading state
  - Error display
  - Row count
  - Truncation indicator
- [ ] SQL preview panel:
  - Shows generated SQL
  - Syntax highlighted
  - Copy to clipboard button
  - Collapsible/expandable
- [ ] Query actions:
  - "Run Query" button
  - "Save Query" button (opens save dialog)
  - "Clear" button (reset query)
  - "Export Results" (CSV download)
- [ ] Save dialog:
  - Query name input
  - Description (optional)
  - Save/Cancel buttons
- [ ] Auto-save draft:
  - Save work-in-progress to localStorage
  - Restore on return
  - Clear on explicit save/discard
- [ ] Validation feedback:
  - Inline validation errors
  - Disable "Run" if query invalid
  - Show validation summary
- [ ] Responsive layout:
  - Stack panels vertically on smaller screens
  - Collapsible sections
- [ ] Keyboard shortcuts:
  - Cmd/Ctrl+Enter: Run query
  - Cmd/Ctrl+S: Save query
  - Cmd/Ctrl+Z: Undo
  - Cmd/Ctrl+Shift+Z: Redo
- [ ] Undo/Redo support:
  - Track all query configuration changes
  - Undo stack with 50+ action history
  - Visual indicator showing undo availability
  - Undo/redo buttons in toolbar
- [ ] Breadcrumb navigation:
  - Queries > [Query Name] for saved queries
  - Queries > New Query for unsaved
  - Click breadcrumb to navigate back
- [ ] Progressive disclosure:
  - Collapsible sections for each configuration area
  - "Simple Mode" vs "Advanced Mode" toggle
  - Simple Mode shows: Table, Columns, Filters
  - Advanced Mode adds: Joins, Aggregations, Group By, Sort, Limit
  - Hide irrelevant sections (e.g., Group By hidden until aggregation added)
  - Remember user's preferred mode
- [ ] Query history sidebar:
  - Last 10 executed queries
  - Click to restore previous query state
  - Show query summary and timestamp
  - Collapsible panel on left or right
- [ ] Results enhancements:
  - Drag columns to reorder in results table
  - Click column header to sort
  - Column visibility toggle
  - Resize column widths
- [ ] URL state synchronization:
  - Sync key query parameters to URL for shareability
  - Parameters to sync: source table, view mode (simple/advanced)
  - Use `useSearchParams` hook for URL state
  - Back/forward navigation updates query state
  - Debounce URL updates to prevent history spam
  ```typescript
  // Example URL structure
  /queries/new?table=customers&mode=advanced
  /queries/:id?mode=simple
  ```

## Page Layout

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ Query Builder                               [Clear] [Save] [Run Query ▶]    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                             │                               │
│  ┌─ Query Configuration ─────────────────┐  │  ┌─ Results ───────────────┐  │
│  │                                       │  │  │                         │  │
│  │  Source Table                         │  │  │  Showing 100 rows       │  │
│  │  [customers                     ▼]    │  │  │  (truncated from 8,234) │  │
│  │                                       │  │  │                         │  │
│  │  ─────────────────────────────────    │  │  │  ┌───────┬────────────┐ │  │
│  │  Joins                     [+ Add]    │  │  │  │country│ avg_mrr    │ │  │
│  │  (none)                               │  │  │  ├───────┼────────────┤ │  │
│  │                                       │  │  │  │ USA   │ 15,234.50  │ │  │
│  │  ─────────────────────────────────    │  │  │  │ UK    │ 12,891.00  │ │  │
│  │  Columns                              │  │  │  │ DE    │ 11,456.75  │ │  │
│  │  ☑ country     ☑ mrr    ☐ name       │  │  │  │ FR    │  9,823.25  │ │  │
│  │  ☐ createdAt   ☐ accountManager      │  │  │  └───────┴────────────┘ │  │
│  │                                       │  │  │                         │  │
│  │  ─────────────────────────────────    │  │  │  [Export CSV]           │  │
│  │  Filters                   [+ Add]    │  │  │                         │  │
│  │  mrr > 1000                           │  │  └─────────────────────────┘  │
│  │                                       │  │                               │
│  │  ─────────────────────────────────    │  │                               │
│  │  Metrics                   [+ Add]    │  │                               │
│  │  AVG(mrr) as avg_mrr                  │  │                               │
│  │                                       │  │                               │
│  │  ─────────────────────────────────    │  │                               │
│  │  Group By                             │  │                               │
│  │  [country]                            │  │                               │
│  │                                       │  │                               │
│  │  ─────────────────────────────────    │  │                               │
│  │  Sort By    [avg_mrr ▼] [DESC ▼]      │  │                               │
│  │  Limit      [100_____]                │  │                               │
│  │                                       │  │                               │
│  └───────────────────────────────────────┘  │                               │
│                                             │                               │
├─────────────────────────────────────────────────────────────────────────────┤
│ ▼ SQL Preview                                                    [Copy]     │
│ ┌─────────────────────────────────────────────────────────────────────────┐ │
│ │ SELECT "country", AVG("mrr") AS "avg_mrr"                               │ │
│ │ FROM "customers"                                                        │ │
│ │ WHERE "mrr" > 1000                                                      │ │
│ │ GROUP BY "country"                                                      │ │
│ │ ORDER BY "avg_mrr" DESC                                                 │ │
│ │ LIMIT 100                                                               │ │
│ └─────────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────┘
```

## State Management

```typescript
// Conceptual state structure
interface QueryBuilderState {
  query: Query | null
  isDirty: boolean
  results: QueryResult | null
  isLoading: boolean
  error: string | null
  validationErrors: ValidationError[]
}
```

## Auto-Refresh Behavior

1. User makes change to query
2. Debounce 500ms
3. Validate query
4. If valid, execute with LIMIT 100
5. Update results preview
6. Show loading state during execution

## Save Dialog

```
┌─────────────────────────────────────────────────────────────────┐
│ Save Query                                               [✕]    │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Query Name *                                                   │
│  [Average MRR by Country________________________]               │
│                                                                 │
│  Description                                                    │
│  [Shows average monthly recurring revenue grouped by           │]
│  [country for customers with MRR > 1000                        │]
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                                      [Cancel]    [Save Query]   │
└─────────────────────────────────────────────────────────────────┘
```

## Out of Scope

- Query sharing/collaboration
- Query versioning
- Scheduled execution

## Dependencies

- Task 6.5 (Query Execution Service)
- Task 6.6 (Table & Column Selector)
- Task 6.7 (Filter Builder)
- Task 6.8 (Aggregation Builder)

## Labels

`phase-6`, `ui`, `page`, `high-priority`
