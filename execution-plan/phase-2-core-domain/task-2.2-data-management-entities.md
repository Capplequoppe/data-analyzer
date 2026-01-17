# Task 2.2: Data Management Domain Entities

## Summary

Implement the core Table entity that represents user-defined data tables in the system.

## Type

`feature`

## Priority

**Critical** - Central domain concept for data management

## Description

The Table entity is the primary aggregate in the Data Management bounded context. It represents a user-defined data table with a name, description, and collection of columns. Tables are the foundation upon which all queries and visualizations are built.

### Aggregate Root Pattern

**Table is an Aggregate Root.** This means:

1. **Consistency Boundary**: All Column operations go through Table
2. **Identity**: Table has a globally unique `TableId`
3. **Invariant Protection**: Table enforces all column-related invariants
4. **Transaction Scope**: Changes to a Table (including columns) are atomic

```typescript
// Table as Aggregate Root
class Table extends AggregateRoot<TableId> {
  private _columns: Column[];

  // Columns accessed only through aggregate methods
  addColumn(column: Column): void { /* validates then adds */ }
  removeColumn(name: string): void { /* validates then removes */ }
  getColumn(name: string): Column | undefined { /* read access */ }
}
```

### Other Aggregates in the Domain

| Aggregate Root | Contains | Boundary |
|---------------|----------|----------|
| Table | Columns | Data Management |
| Query | Filters, Aggregations, Sorts | Query Builder |
| Chart | Mappings, Config | Visualization |
| Dashboard | LayoutItems | Dashboard |

**Rule**: Only reference other aggregates by their ID, never by object reference.

### Table Entity Responsibilities

- Maintain a unique identity
- Store table metadata (name, description)
- Manage a collection of columns
- Enforce invariants (e.g., unique column names, at least one column)
- Track creation and modification timestamps

### Business Rules

1. Table name must be non-empty and unique within the system
2. Table must have at least one column
3. Column names within a table must be unique
4. Table name should follow SQL-safe naming conventions (alphanumeric + underscore)

## Acceptance Criteria

- [ ] `Table` entity class exists in `src/domain/data-management/entities/`
- [ ] Table has the following properties:
  - `id: TableId` (Identifier value object)
  - `name: TableName` (Value object with validation)
  - `description: string | null`
  - `columns: Column[]` (read-only array)
  - `createdAt: Date`
  - `updatedAt: Date`
- [ ] `TableId` is an Identifier value object specific to tables
- [ ] `TableName` is a value object that:
  - Validates name is non-empty
  - Validates name matches SQL-safe pattern (alphanumeric + underscore)
  - Validates reasonable length (e.g., 1-64 characters)
  - Provides formatted display name
- [ ] Table has methods:
  - `addColumn(column: Column): void` - adds a column, enforces uniqueness
  - `removeColumn(columnName: string): void` - removes column by name
  - `getColumn(columnName: string): Column | undefined` - finds column
  - `hasColumn(columnName: string): boolean` - checks existence
  - `updateColumn(columnName: string, updates: Partial<ColumnProps>): void`
  - `rename(newName: TableName): void` - changes table name
  - `updateDescription(description: string | null): void`
- [ ] Static factory method `Table.create(props)` for creating new tables
- [ ] Static factory method `Table.reconstitute(props)` for hydrating from persistence
- [ ] Invariant validation throws domain-specific errors:
  - `DuplicateColumnError` - when adding column with existing name
  - `ColumnNotFoundError` - when operating on non-existent column
  - `InvalidTableNameError` - when name validation fails
  - `EmptyTableError` - when removing last column
- [ ] Table extends base Entity class
- [ ] Unit tests cover all methods and invariant validations
- [ ] All domain errors are defined in `src/domain/data-management/errors/`

## Domain Model

```
Table (Entity)
├── id: TableId
├── name: TableName
├── description: string | null
├── columns: Column[]
├── createdAt: Date
└── updatedAt: Date

TableName (Value Object)
├── value: string
└── displayName: string

TableId (Value Object - extends Identifier)
└── value: string (UUID)
```

## Validation Rules Detail

| Property | Rule | Error |
|----------|------|-------|
| name | Non-empty | InvalidTableNameError |
| name | 1-64 characters | InvalidTableNameError |
| name | Matches `/^[a-zA-Z][a-zA-Z0-9_]*$/` | InvalidTableNameError |
| columns | At least one column | EmptyTableError |
| columns | No duplicate names | DuplicateColumnError |

## Out of Scope

- Column implementation (Task 2.3)
- Persistence logic
- Relationships/foreign keys (Phase 5)

## Dependencies

- Task 2.1 (Base Domain Primitives)

## Labels

`phase-2`, `domain`, `entity`, `critical`
