# Task 5.4: Schema Editor Component

## Summary

Create a schema editor component that allows users to modify table schemas, including column properties and types.

## Type

`ui`

## Priority

**High** - Essential for schema management

## Description

Build an editor that allows users to modify table schemas after initial import. Users can change column types, edit metadata (descriptions, display names), and remove columns.

### Supported Operations

1. **Change column type**: Convert data between compatible types
2. **Edit column metadata**: Description, display name
3. **Toggle nullable**: Change whether column allows nulls
4. **Remove column**: Delete column and its data
5. **Rename column**: Change column name

### Type Conversion Considerations

Changing column types requires data conversion:
- TEXT → INTEGER: Parse numbers, fail on non-numeric
- INTEGER → TEXT: Always succeeds
- DATE → TIMESTAMP: Add time component
- etc.

## Acceptance Criteria

- [ ] `SchemaEditor` component (modal or slide-out panel)
- [ ] Displays all columns in editable form:
  - Column name (text input, validated)
  - Data type (dropdown selector)
  - Nullable (toggle switch)
  - Description (text area)
  - Display name (text input)
- [ ] Type change behavior:
  - Show warning if data loss possible
  - Preview how many rows will fail conversion
  - Allow user to proceed or cancel
- [ ] Column removal:
  - Confirmation dialog ("This will delete all data in this column")
  - Cannot remove last column
- [ ] Column renaming:
  - Validates SQL-safe names
  - Checks for duplicates
  - Updates relationships that reference this column
- [ ] Add column (future enhancement marker)
- [ ] Validation:
  - Column names unique
  - Column names SQL-safe
  - At least one column remains
- [ ] Save button:
  - Disabled if no changes
  - Disabled if validation errors
  - Shows progress during save
- [ ] Cancel button:
  - Prompts if unsaved changes exist
  - Reverts all changes
- [ ] Reset button:
  - Reverts to original schema
- [ ] Application service `SchemaModificationService`:
  - `modifySchema(tableId: TableId, changes: SchemaChanges): Promise<ModificationResult>`
  - Handles type conversions
  - Reports conversion failures
- [ ] `SchemaChanges` type:
  - `columnChanges: Map<string, ColumnChange>`
  - `removedColumns: string[]`
- [ ] `ColumnChange` type:
  - `newName?: string`
  - `newType?: DataType`
  - `newNullable?: boolean`
  - `newDescription?: string`
  - `newDisplayName?: string`
- [ ] `ModificationResult` type:
  - `success: boolean`
  - `conversionFailures: { column: string; rowCount: number }[]`
  - `warnings: string[]`

## Schema Editor UI

```
┌─────────────────────────────────────────────────────────────────┐
│ Edit Schema: customers                                   [✕]    │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │ Column: customerId                            [🗑 Remove]│    │
│  ├─────────────────────────────────────────────────────────┤    │
│  │ Name:        [customerId__________]                     │    │
│  │ Display:     [Customer ID_________]                     │    │
│  │ Type:        [TEXT        ▼]                            │    │
│  │ Nullable:    [  ] Off                                   │    │
│  │ Description: [Unique customer identifier____]           │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │ Column: mrr                                   [🗑 Remove]│    │
│  ├─────────────────────────────────────────────────────────┤    │
│  │ Name:        [mrr_________________]                     │    │
│  │ Display:     [Monthly Revenue_____]                     │    │
│  │ Type:        [DECIMAL     ▼] ⚠️ Changed from TEXT       │    │
│  │ Nullable:    [✓] On                                     │    │
│  │ Description: [Monthly recurring revenue_____]           │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                 │
│  ⚠️ Type change for 'mrr': 12 rows cannot be converted         │
│     (non-numeric values will become NULL)                       │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│               [Reset]          [Cancel]     [Save Changes]      │
└─────────────────────────────────────────────────────────────────┘
```

## Type Conversion Matrix

| From → To | TEXT | INT | DECIMAL | BOOL | DATE | TIMESTAMP |
|-----------|------|-----|---------|------|------|-----------|
| TEXT | - | Parse | Parse | Parse | Parse | Parse |
| INTEGER | Safe | - | Safe | Truthy | Fail | Fail |
| DECIMAL | Safe | Truncate | - | Truthy | Fail | Fail |
| BOOLEAN | Safe | 0/1 | 0/1 | - | Fail | Fail |
| DATE | Safe | Fail | Fail | Fail | - | Add time |
| TIMESTAMP | Safe | Fail | Fail | Fail | Truncate | - |

## Out of Scope

- Adding new columns (complex due to NULL handling)
- Column reordering
- Computed columns

## Dependencies

- Task 5.3 (Table Detail View - launches editor)
- Task 2.2 (Table Entity)
- Task 2.3 (Column Value Objects)

## Labels

`phase-5`, `ui`, `component`, `high-priority`
