# Task 6.6: Table & Column Selector UI

## Summary

Create UI components for selecting source tables, adding joins, and choosing columns in the query builder.

## Type

`ui`

## Priority

**High** - Core query builder interaction

## Description

Build the components that allow users to select which table(s) to query and which columns to include. This includes the source table selector, join interface, and column picker.

## Acceptance Criteria

- [ ] `TableSelector` component:
  - Dropdown listing all available tables
  - Shows table name, column count, row count
  - Search/filter tables by name
  - Selection updates query source table
- [ ] `JoinPanel` component:
  - Shows current joins
  - "Add Join" button opens join dialog
  - List of joins with:
    - Target table name
    - Join type badge (INNER, LEFT, RIGHT)
    - Remove button
  - Drag to reorder (optional)
- [ ] `JoinDialog` component:
  - Select target table (only tables with relationship to source)
  - Shows relationship details (which columns connect)
  - Select join type (INNER, LEFT, RIGHT)
  - Validation: only valid relationships shown
- [ ] `ColumnSelector` component:
  - List all columns from source table and joined tables
  - Checkbox for each column
  - Group columns by table (when joins exist)
  - Column info: name, type badge, description tooltip
  - Select All / Clear All
  - Search/filter columns
- [ ] `SelectedColumnsList` component:
  - Shows currently selected columns
  - Drag to reorder
  - Click to edit alias
  - Remove button
- [ ] Column alias editing:
  - Inline edit for column alias
  - Validates alias (SQL-safe)
  - Shows preview of column in results
- [ ] Type badges with colors:
  - TEXT: Blue
  - INTEGER: Green
  - DECIMAL: Teal
  - BOOLEAN: Purple
  - DATE: Orange
  - TIMESTAMP: Red
- [ ] Empty states:
  - "Select a table to begin"
  - "No joins available" (no relationships)
  - "All columns selected"
- [ ] Performance:
  - Handle tables with 50+ columns
  - Virtual scrolling if needed

## TableSelector UI

```
┌─────────────────────────────────────────────────────────────────┐
│ Source Table                                                     │
├─────────────────────────────────────────────────────────────────┤
│ ┌─────────────────────────────────────────────────────────┐     │
│ │ 🔍 Search tables...                                     │     │
│ └─────────────────────────────────────────────────────────┘     │
│                                                                 │
│ ┌─────────────────────────────────────────────────────────┐     │
│ │ 📋 customers                                             │     │
│ │    8 columns • 10,423 rows                               │     │
│ ├─────────────────────────────────────────────────────────┤     │
│ │ 📋 orders                                                │     │
│ │    6 columns • 52,891 rows                               │     │
│ ├─────────────────────────────────────────────────────────┤     │
│ │ 📋 products                                              │     │
│ │    5 columns • 1,247 rows                                │     │
│ └─────────────────────────────────────────────────────────┘     │
└─────────────────────────────────────────────────────────────────┘
```

## JoinPanel UI

```
┌─────────────────────────────────────────────────────────────────┐
│ Joins                                            [+ Add Join]    │
├─────────────────────────────────────────────────────────────────┤
│ ┌─────────────────────────────────────────────────────────┐     │
│ │ LEFT JOIN orders                                   [✕]   │     │
│ │ on customers.customerId = orders.customerId              │     │
│ └─────────────────────────────────────────────────────────┘     │
│ ┌─────────────────────────────────────────────────────────┐     │
│ │ INNER JOIN products                               [✕]   │     │
│ │ on orders.productId = products.productId                 │     │
│ └─────────────────────────────────────────────────────────┘     │
└─────────────────────────────────────────────────────────────────┘
```

## ColumnSelector UI

```
┌─────────────────────────────────────────────────────────────────┐
│ Columns                                    [Select All] [Clear]  │
├─────────────────────────────────────────────────────────────────┤
│ 🔍 Search columns...                                             │
│                                                                 │
│ ── customers ──────────────────────────────────────────         │
│ ☑ customerId        TEXT                                        │
│ ☑ name              TEXT                                        │
│ ☑ mrr               DECIMAL                                     │
│ ☑ country           TEXT                                        │
│ ☐ accountManagerId  TEXT                                        │
│ ☐ createdAt         TIMESTAMP                                   │
│                                                                 │
│ ── orders ─────────────────────────────────────────────         │
│ ☐ orderId           TEXT                                        │
│ ☑ amount            DECIMAL                                     │
│ ☐ orderDate         DATE                                        │
└─────────────────────────────────────────────────────────────────┘
```

## Selected Columns List

```
┌─────────────────────────────────────────────────────────────────┐
│ Selected Columns (5)                                             │
├─────────────────────────────────────────────────────────────────┤
│ ⋮⋮ customers.customerId                                    [✕]  │
│ ⋮⋮ customers.name              as → [customer_name____]    [✕]  │
│ ⋮⋮ customers.mrr                                           [✕]  │
│ ⋮⋮ customers.country                                       [✕]  │
│ ⋮⋮ orders.amount               as → [order_amount_____]    [✕]  │
└─────────────────────────────────────────────────────────────────┘
   ↑ Drag handle
```

## Out of Scope

- Visual join builder (drag columns to connect)
- Subquery as source
- Custom SQL table expressions

## Dependencies

- Task 6.1 (Query Domain Model)
- Task 5.1 (Relationship Domain - for joins)

## Labels

`phase-6`, `ui`, `component`, `high-priority`
