# Task 7.5: Chart Data Mapping

## Summary

Create the UI for mapping query result columns to chart dimensions (category, values, series, size).

## Type

`ui`

## Priority

**High** - Required to connect data to charts

## Description

Build the interface that allows users to specify how query result columns should be used in the chart. Different chart types require different mappings (e.g., pie charts need category + value, scatter charts need x + y coordinates).

## Acceptance Criteria

- [ ] `DataMappingPanel` component:
  - Shows available columns from query
  - Shows required/optional mappings for chart type
  - Drag-drop or dropdown column assignment
  - Live preview of mapping result
- [ ] Available columns display:
  - Column name
  - Data type badge
  - Aggregation indicator
  - Drag handle for drag-drop
- [ ] Mapping targets based on chart type:
  - **Line/Bar/Area**: Category (x-axis), Values (y-axis), Series (optional)
  - **Pie/Donut**: Category (labels), Value
  - **Scatter**: X-axis, Y-axis, Size (optional), Color (optional)
  - **Radar**: Category (dimensions), Values
  - **Treemap**: Category (hierarchy), Value, Size (optional)
  - **Heatmap**: X-axis, Y-axis, Value (color intensity)
- [ ] Category field mapping:
  - Single column selection
  - Must be non-aggregated column
  - Shows preview of values
- [ ] Value field mapping:
  - One or more columns (multi for line/bar series)
  - Typically aggregated columns
  - Label customization per field
  - Color override per field
- [ ] Series field mapping:
  - Optional for supported charts
  - Creates multiple series from distinct values
  - Shows preview of series names
- [ ] Validation:
  - Required fields indicated
  - Incompatible column warnings
  - Clear error messages
- [ ] Smart suggestions:
  - Auto-suggest mapping based on column types
  - "Apply suggestion" button
- [ ] Sample data preview:
  - Show how data will be transformed
  - First few rows of mapped data

## DataMappingPanel UI

```
┌─────────────────────────────────────────────────────────────────┐
│ Data Mapping                                                     │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│ Available Columns:                                              │
│ ┌─────────────────────────────────────────────────────────┐     │
│ │ ⋮⋮ country         TEXT      (grouped)                  │     │
│ │ ⋮⋮ avg_mrr         DECIMAL   (metric)                   │     │
│ │ ⋮⋮ total_customers INTEGER   (metric)                   │     │
│ │ ⋮⋮ max_mrr         DECIMAL   (metric)                   │     │
│ └─────────────────────────────────────────────────────────┘     │
│                                                                 │
│ Chart Mapping (Bar Chart):                                      │
│                                                                 │
│ Category (X-Axis) *                                             │
│ ┌─────────────────────────────────────────────────────────┐     │
│ │ country                                            [✕]  │     │
│ └─────────────────────────────────────────────────────────┘     │
│                                                                 │
│ Values (Y-Axis) *                                               │
│ ┌─────────────────────────────────────────────────────────┐     │
│ │ avg_mrr          Label: [Avg MRR___]  Color: [🎨]  [✕]  │     │
│ │ total_customers  Label: [Customers_]  Color: [🎨]  [✕]  │     │
│ └─────────────────────────────────────────────────────────┘     │
│ [+ Add Value Field]                                             │
│                                                                 │
│ Series (Optional)                                               │
│ ┌─────────────────────────────────────────────────────────┐     │
│ │ Drop column here to create multiple series              │     │
│ └─────────────────────────────────────────────────────────┘     │
│                                                                 │
│ * Required field                                                │
│                                                                 │
│ ┌─────────────────────────────────────────────────────────┐     │
│ │ ℹ️ Auto-suggestion available     [Apply Suggestion]      │     │
│ └─────────────────────────────────────────────────────────┘     │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Mapping by Chart Type

### Line/Bar/Area Chart
```
Category (X-Axis): [country           ▼] *
Values (Y-Axis):   [avg_mrr           ] + [Add more]
Series by:         [none              ▼] (optional)
```

### Pie/Donut Chart
```
Labels:   [country    ▼] *
Value:    [avg_mrr    ▼] *
```

### Scatter Chart
```
X-Axis:   [mrr        ▼] *
Y-Axis:   [score      ▼] *
Size:     [revenue    ▼] (optional, for bubble)
Color:    [region     ▼] (optional)
```

### Radar Chart
```
Dimensions: [country           ▼] *
Values:     [metric1, metric2, metric3...]  (2+ required)
Series:     [none              ▼] (optional)
```

### Heatmap
```
X-Axis:    [month      ▼] *
Y-Axis:    [day        ▼] *
Value:     [count      ▼] * (color intensity)
```

## Data Preview

```
┌─────────────────────────────────────────────────────────────────┐
│ Mapped Data Preview                                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│ Category   │ Avg MRR    │ Customers                             │
│ ───────────┼────────────┼───────────                            │
│ USA        │ 15,234.50  │ 1,234                                 │
│ UK         │ 12,891.00  │    892                                │
│ Germany    │ 11,456.75  │    756                                │
│                                                                 │
│ 3 categories, 2 value series                                    │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Out of Scope

- Calculated fields (transformations)
- Hierarchical mapping for drill-down
- Time-based grouping (by week, month)

## Dependencies

- Task 7.1 (Chart Domain Model - DataMapping)
- Task 6.5 (QueryResult - provides columns)

## Labels

`phase-7`, `ui`, `component`, `high-priority`
