# Task 6.7: Filter Builder UI

## Summary

Create UI components for building query filters with various operators and value inputs.

## Type

`ui`

## Priority

**High** - Essential for query filtering

## Description

Build the filter builder interface that allows users to add, edit, and remove filters. Each filter specifies a column, operator, and value. The UI should adapt based on the column type and selected operator.

## Acceptance Criteria

- [ ] `FilterBuilder` component:
  - List of current filters
  - "Add Filter" button
  - Each filter as a row/card
  - AND/OR toggle between filters
- [ ] `FilterRow` component:
  - Column selector (dropdown)
  - Operator selector (dropdown, filtered by column type)
  - Value input (adapts to operator)
  - Remove button
- [ ] Column selector:
  - Lists columns from source + joined tables
  - Shows column type badge
  - Search/filter
- [ ] Operator selector:
  - Filtered based on column data type
  - Grouped by category (comparison, text, null checks)
  - Friendly labels (not SQL operators)
- [ ] Value input adapts to operator:
  - Single value: Text/number/date input
  - List (IN): Tag input or comma-separated
  - Range (BETWEEN): Two inputs (from, to)
  - Null operators: No value input
- [ ] Data type specific inputs:
  - TEXT: Text input
  - INTEGER: Number input (whole numbers)
  - DECIMAL: Number input (decimals allowed)
  - BOOLEAN: Dropdown (true/false)
  - DATE: Date picker
  - TIMESTAMP: DateTime picker
- [ ] Validation:
  - Required value for operators that need it
  - Type validation (numbers for numeric columns)
  - Range validation (from < to for BETWEEN)
  - Highlight invalid filters
- [ ] AND/OR logic:
  - Toggle between AND/OR for combining filters
  - Visual indicator of logic (ALL match / ANY match)
- [ ] Empty state:
  - "No filters applied. Results will include all rows."
- [ ] Filter summary:
  - Show human-readable filter description
  - "MRR is greater than 1000 AND Country is one of USA, UK"

## FilterBuilder UI

```
┌─────────────────────────────────────────────────────────────────┐
│ Filters                                                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│ Match: ● All (AND)  ○ Any (OR)                                  │
│                                                                 │
│ ┌─────────────────────────────────────────────────────────────┐ │
│ │ [mrr        ▼]  [is greater than ▼]  [1000______]     [✕]   │ │
│ └─────────────────────────────────────────────────────────────┘ │
│                              AND                                 │
│ ┌─────────────────────────────────────────────────────────────┐ │
│ │ [country    ▼]  [is one of       ▼]  [USA, UK, DE__]  [✕]   │ │
│ └─────────────────────────────────────────────────────────────┘ │
│                              AND                                 │
│ ┌─────────────────────────────────────────────────────────────┐ │
│ │ [createdAt  ▼]  [is between      ▼]  [📅 Jan 1] to [📅 Dec 31] [✕] │
│ └─────────────────────────────────────────────────────────────┘ │
│                                                                 │
│                                          [+ Add Filter]          │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Operator Selection

```
Column: country (TEXT)

Operator dropdown:
┌─────────────────────────────────────────────────────────────────┐
│ Comparison                                                       │
│   equals                                                         │
│   does not equal                                                 │
│ Text                                                             │
│   contains                                                       │
│   does not contain                                               │
│   starts with                                                    │
│   ends with                                                      │
│ List                                                             │
│   is one of                                                      │
│   is not one of                                                  │
│ Null                                                             │
│   is empty                                                       │
│   is not empty                                                   │
└─────────────────────────────────────────────────────────────────┘
```

## Value Input Types

### Single Value
```
[is greater than ▼]  [1000__________]
```

### List Value (IN)
```
[is one of       ▼]  [USA] [UK] [Germany] [+]
                     └── Tag-style input
```

### Range Value (BETWEEN)
```
[is between      ▼]  [📅 2024-01-01] to [📅 2024-12-31]
```

### Boolean
```
[equals          ▼]  [● true  ○ false]
```

### Null Check
```
[is empty        ▼]  (no value input)
```

## Friendly Operator Labels

| Operator | Display Label |
|----------|---------------|
| EQUALS | equals / is |
| NOT_EQUALS | does not equal / is not |
| GREATER_THAN | is greater than |
| LESS_THAN | is less than |
| GREATER_OR_EQUAL | is at least |
| LESS_OR_EQUAL | is at most |
| CONTAINS | contains |
| NOT_CONTAINS | does not contain |
| STARTS_WITH | starts with |
| ENDS_WITH | ends with |
| IN | is one of |
| NOT_IN | is not one of |
| IS_NULL | is empty |
| IS_NOT_NULL | is not empty |
| BETWEEN | is between |

- [ ] Filter templates:
  - Pre-built filter patterns for common use cases
  - "Last 7 days", "This month", "This year"
  - "Top 10%", "Non-empty values"
  - Quick apply from template dropdown
- [ ] Relative date filters:
  - Today, Yesterday
  - This week, Last week
  - This month, Last month
  - Last 7 days, Last 30 days, Last 90 days
  - Custom relative range ("Last N days")
  - Auto-calculated based on current date at query time
- [ ] Filter management:
  - Duplicate filter button (create copy of existing filter)
  - Drag-to-reorder filters
  - Collapse/expand individual filters
- [ ] Quick date range picker:
  - Visual calendar component for date selection
  - Preset ranges in dropdown
  - Clear visual feedback for selected range

## Out of Scope

- Nested filter groups (advanced AND/OR trees)
- Filter on aggregation results (HAVING)

## Dependencies

- Task 6.2 (Filter Value Objects)
- Task 6.6 (Column Selector - column list)

## Labels

`phase-6`, `ui`, `component`, `high-priority`
