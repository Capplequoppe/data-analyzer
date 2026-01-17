# Task 6.8: Aggregation Builder UI

## Summary

Create UI components for building aggregations and configuring group by clauses.

## Type

`ui`

## Priority

**High** - Essential for analytical queries

## Description

Build the aggregation builder interface that allows users to add aggregate functions (SUM, AVG, COUNT, percentiles, etc.) and specify how to group results. The UI should clearly show the relationship between aggregations and grouping.

## Acceptance Criteria

- [ ] `AggregationBuilder` component:
  - List of current aggregations
  - "Add Metric" button
  - Each aggregation as a card/row
  - Remove button per aggregation
- [ ] `AggregationRow` component:
  - Function selector (dropdown)
  - Column selector (dropdown, filtered by function requirements)
  - Alias input (auto-generated, editable)
  - Preview of aggregation (e.g., "AVG(mrr)")
- [ ] Function selector:
  - Grouped by category (Basic, Statistical, Percentiles)
  - Shows which types each function works with
  - Friendly names, not SQL names
- [ ] Contextual help system:
  - Tooltip icon next to each function in dropdown
  - Hover shows: description, example, when to use
  - "What's this?" link opens detailed explanation
  - Example: "P95: The value below which 95% of observations fall. Use for understanding typical maximums while ignoring outliers."
- [ ] Column selector:
  - Filtered by function requirements
  - Numeric functions show only numeric columns
  - COUNT shows all columns + "All rows (*)"
  - Type badge next to column name
- [ ] `GroupByBuilder` component:
  - List of group by columns
  - Add group by column
  - Reorder columns (drag)
  - Remove column
- [ ] Group by column selector:
  - Multi-select from available columns
  - Cannot group by aggregated columns
  - Type badge next to column name
- [ ] Auto-suggestions:
  - When aggregation added, suggest group by columns
  - "Group by country?" when AVG(mrr) added
- [ ] Validation:
  - Aggregations require group by (unless simple count)
  - Group by columns should be in selected columns
  - Alias must be unique and SQL-safe
- [ ] Empty states:
  - "No aggregations. All rows will be returned."
  - "No grouping. Entire table will be aggregated."
- [ ] Aggregation preview:
  - Shows what the result columns will look like
  - "country | avg_mrr | max_mrr"

## AggregationBuilder UI

```
┌─────────────────────────────────────────────────────────────────┐
│ Metrics (Aggregations)                                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│ ┌─────────────────────────────────────────────────────────────┐ │
│ │ [Average     ▼]  of  [mrr         ▼]                        │ │
│ │ Alias: [avg_mrr_____________]                         [✕]   │ │
│ │ Preview: AVG("mrr") AS "avg_mrr"                            │ │
│ └─────────────────────────────────────────────────────────────┘ │
│                                                                 │
│ ┌─────────────────────────────────────────────────────────────┐ │
│ │ [P95         ▼]  of  [score       ▼]                        │ │
│ │ Alias: [p95_score___________]                         [✕]   │ │
│ │ Preview: PERCENTILE_CONT(0.95)... AS "p95_score"            │ │
│ └─────────────────────────────────────────────────────────────┘ │
│                                                                 │
│ ┌─────────────────────────────────────────────────────────────┐ │
│ │ [Count       ▼]  of  [All rows (*) ▼]                       │ │
│ │ Alias: [total_count_________]                         [✕]   │ │
│ │ Preview: COUNT(*) AS "total_count"                          │ │
│ └─────────────────────────────────────────────────────────────┘ │
│                                                                 │
│                                          [+ Add Metric]          │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## GroupByBuilder UI

```
┌─────────────────────────────────────────────────────────────────┐
│ Group By                                                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│ Group results by these columns:                                  │
│                                                                 │
│ ⋮⋮ country                TEXT                           [✕]    │
│ ⋮⋮ accountManagerId       TEXT                           [✕]    │
│                                                                 │
│ [+ Add Group By Column ▼]                                        │
│    ┌─────────────────────────────────────────────────────────┐  │
│    │ customerId         TEXT                                 │  │
│    │ name               TEXT                                 │  │
│    │ region             TEXT                                 │  │
│    └─────────────────────────────────────────────────────────┘  │
│                                                                 │
│ ℹ️ Results will show one row per unique combination of          │
│    country + accountManagerId                                    │
└─────────────────────────────────────────────────────────────────┘
```

## Function Selector Dropdown

```
┌─────────────────────────────────────────────────────────────────┐
│ Basic                                                            │
│   Count          Count all rows or distinct values               │
│   Count Distinct Count unique values                             │
│   Sum            Add up all values                               │
│   Average        Calculate mean                                  │
│   Minimum        Find smallest value                             │
│   Maximum        Find largest value                              │
├─────────────────────────────────────────────────────────────────┤
│ Percentiles                                                      │
│   Median (P50)   50th percentile                                 │
│   P75            75th percentile                                 │
│   P90            90th percentile                                 │
│   P95            95th percentile                                 │
│   P99            99th percentile                                 │
├─────────────────────────────────────────────────────────────────┤
│ Statistical                                                      │
│   Std Deviation  Standard deviation                              │
│   Variance       Statistical variance                            │
└─────────────────────────────────────────────────────────────────┘
```

## Result Preview

```
┌─────────────────────────────────────────────────────────────────┐
│ Result Columns Preview                                           │
├─────────────────────────────────────────────────────────────────┤
│ ┌──────────────────┬──────────────────┬──────────────────┐      │
│ │ country          │ avg_mrr          │ total_count      │      │
│ │ (grouped)        │ (metric)         │ (metric)         │      │
│ └──────────────────┴──────────────────┴──────────────────┘      │
└─────────────────────────────────────────────────────────────────┘
```

## Column Compatibility

| Function | TEXT | INT | DECIMAL | BOOL | DATE | TIMESTAMP |
|----------|------|-----|---------|------|------|-----------|
| Count | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Count Distinct | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Sum | ✗ | ✓ | ✓ | ✗ | ✗ | ✗ |
| Average | ✗ | ✓ | ✓ | ✗ | ✗ | ✗ |
| Min/Max | ✓ | ✓ | ✓ | ✗ | ✓ | ✓ |
| Percentiles | ✗ | ✓ | ✓ | ✗ | ✗ | ✗ |
| Std Dev/Var | ✗ | ✓ | ✓ | ✗ | ✗ | ✗ |

## Out of Scope

- Window functions
- Custom expressions
- Calculated fields

## Dependencies

- Task 6.3 (Aggregation Value Objects)
- Task 6.6 (Column Selector)

## Labels

`phase-6`, `ui`, `component`, `high-priority`
