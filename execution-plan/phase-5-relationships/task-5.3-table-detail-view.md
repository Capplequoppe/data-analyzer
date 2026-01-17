# Task 5.3: Table Detail View

## Summary

Create a comprehensive table detail page that displays table information, schema, sample data, and relationships.

## Type

`ui`

## Priority

**High** - Primary interface for table management

## Description

Build a detailed view for individual tables that serves as the hub for table management. Users can see schema information, preview data, view relationships, and access editing features.

### Page Sections

1. **Header**: Table name, description, metadata
2. **Schema Tab**: Column definitions and properties
3. **Data Tab**: Sample rows preview
4. **Relationships Tab**: Connected tables
5. **Actions**: Edit, export, delete options

## Acceptance Criteria

- [ ] `TableDetailPage` at route `/tables/:id`
- [ ] Table header displays:
  - Table name (editable inline)
  - Description (editable inline)
  - Row count
  - Column count
  - Created date
  - Last modified date
- [ ] Tab navigation between sections
- [ ] **Schema Tab**:
  - Table listing all columns
  - Column name, type, nullable, description
  - Visual type badges (color-coded)
  - "Edit Schema" button → opens Schema Editor
- [ ] **Data Tab**:
  - Preview first 100 rows
  - Sortable columns (click header)
  - Pagination if >100 rows
  - "View All Data" option (opens query builder with SELECT *)
- [ ] **Relationships Tab**:
  - List of relationships where table is source
  - List of relationships where table is target
  - "Add Relationship" button
  - Relationship cards showing: related table, columns, type
  - Click relationship → navigate to related table
- [ ] Action buttons:
  - "Edit Schema" (opens schema editor)
  - "Import Data" (append to this table)
  - "Export Table" (export single table)
  - "Delete Table" (with confirmation dialog)
- [ ] Destructive action confirmations with impact information:
  - Delete confirmation shows: number of rows, related queries, related charts
  - "Delete 'customers'? This will affect: 10,423 rows, 3 queries, 2 charts"
  - Option to export before deletion
  - "Consider exporting this table before deletion" link
- [ ] Breadcrumb navigation: Tables > {tableName}
- [ ] Loading state while fetching data
- [ ] Error state if table not found
- [ ] Responsive layout for different screen sizes

## Page Layout

```
┌─────────────────────────────────────────────────────────────────┐
│ Tables > customers                                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  customers                                     [Edit] [Delete]  │
│  Customer master data from Salesforce                           │
│                                                                 │
│  10,423 rows  •  8 columns  •  Created Jan 15, 2024             │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│  [Schema]  [Data]  [Relationships]                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │ Column          │ Type      │ Nullable │ Description    │    │
│  ├─────────────────┼───────────┼──────────┼────────────────┤    │
│  │ customerId      │ TEXT      │ No       │ Unique ID      │    │
│  │ name            │ TEXT      │ No       │ Customer name  │    │
│  │ mrr             │ DECIMAL   │ Yes      │ Monthly rev... │    │
│  │ country         │ TEXT      │ Yes      │                │    │
│  │ accountManager  │ TEXT      │ Yes      │                │    │
│  │ createdAt       │ TIMESTAMP │ No       │                │    │
│  └─────────────────┴───────────┴──────────┴────────────────┘    │
│                                                                 │
│                                          [Edit Schema]          │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Data Tab Preview

```
┌─────────────────────────────────────────────────────────────────┐
│  [Schema]  [Data]  [Relationships]                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Showing 1-100 of 10,423 rows        [◀ Prev] [Next ▶]         │
│                                                                 │
│  ┌──────────┬──────────────┬──────────┬─────────┬──────────┐   │
│  │ ID ▼     │ name         │ mrr      │ country │ manager  │   │
│  ├──────────┼──────────────┼──────────┼─────────┼──────────┤   │
│  │ C001     │ Acme Corp    │ 15000.00 │ USA     │ John     │   │
│  │ C002     │ Globex Inc   │ 8500.00  │ Germany │ Sarah    │   │
│  │ C003     │ Initech      │ 22000.00 │ UK      │ John     │   │
│  └──────────┴──────────────┴──────────┴─────────┴──────────┘   │
│                                                                 │
│                                    [View All in Query Builder]  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Relationships Tab

```
┌─────────────────────────────────────────────────────────────────┐
│  [Schema]  [Data]  [Relationships]                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Outgoing (this table references):                              │
│  (none)                                                         │
│                                                                 │
│  Incoming (referenced by):                                      │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ 📋 customerActivities                                    │   │
│  │    customerActivities.customerId → customers.customerId  │   │
│  │    Type: One-to-Many                        [View] [✕]   │   │
│  └─────────────────────────────────────────────────────────┘   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ 📋 orders                                                │   │
│  │    orders.customerId → customers.customerId              │   │
│  │    Type: One-to-Many                        [View] [✕]   │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│                                         [+ Add Relationship]    │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Out of Scope

- Inline data editing
- Complex data filtering (use query builder)
- Schema versioning

## Dependencies

- Task 1.5 (Application Shell - routing)
- Task 2.2 (Table Entity)
- Task 5.1 (Relationship Domain)

## Labels

`phase-5`, `ui`, `page`, `high-priority`
