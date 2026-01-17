# Task 2.5: Repository Interfaces

## Summary

Define repository interfaces in the application layer that abstract data access for domain entities.

## Type

`architecture`

## Priority

**High** - Required for clean separation between domain and infrastructure

## Description

Repositories provide a collection-like interface for accessing domain entities. The interfaces are defined in the Application layer (as "ports"), while implementations live in Infrastructure. This follows the Dependency Inversion Principle and enables testability.

### Repository Pattern Benefits

1. **Testability**: Tests can use mock/in-memory implementations
2. **Flexibility**: Database technology can be swapped without changing business logic
3. **Clarity**: Clear contract for what data operations are available
4. **Encapsulation**: Persistence details hidden from domain

### Repository Design Principles

- Repositories work with domain entities, not database records
- Repository methods should be named using domain language
- Avoid exposing SQL or database-specific concepts
- Use domain-specific criteria objects for complex queries

## Acceptance Criteria

- [ ] `TableRepository` interface exists in `src/application/ports/`
  - `save(table: Table): Promise<void>` - creates or updates
  - `findById(id: TableId): Promise<Table | null>`
  - `findByName(name: TableName): Promise<Table | null>`
  - `findAll(): Promise<Table[]>`
  - `delete(id: TableId): Promise<void>`
  - `exists(id: TableId): Promise<boolean>`
  - `existsByName(name: TableName): Promise<boolean>`
- [ ] `TableDataRepository` interface exists (for actual table data)
  - `insertRows(tableId: TableId, rows: Record<string, unknown>[]): Promise<number>` - returns count
  - `getRows(tableId: TableId, options?: QueryOptions): Promise<Record<string, unknown>[]>`
  - `getRowCount(tableId: TableId): Promise<number>`
  - `truncate(tableId: TableId): Promise<void>`
  - `deleteRows(tableId: TableId, criteria: RowCriteria): Promise<number>`
- [ ] `QueryOptions` type is defined:
  - `limit?: number`
  - `offset?: number`
  - `orderBy?: { column: string; direction: 'asc' | 'desc' }[]`
- [ ] `RowCriteria` type is defined for row filtering (simple version initially)
- [ ] Repository interfaces use only domain types (no DuckDB types)
- [ ] All interfaces are exported from `src/application/ports/index.ts`
- [ ] JSDoc comments document each method's purpose and behavior
- [ ] Error types are defined for repository operations:
  - `EntityNotFoundError`
  - `DuplicateEntityError`
  - `PersistenceError`

## Interface Design

```typescript
// Conceptual interface design (not actual code)

interface TableRepository {
  save(table: Table): Promise<void>
  findById(id: TableId): Promise<Table | null>
  findByName(name: TableName): Promise<Table | null>
  findAll(): Promise<Table[]>
  delete(id: TableId): Promise<void>
  exists(id: TableId): Promise<boolean>
  existsByName(name: TableName): Promise<boolean>
}

interface TableDataRepository {
  insertRows(tableId: TableId, rows: Record<string, unknown>[]): Promise<number>
  getRows(tableId: TableId, options?: QueryOptions): Promise<Record<string, unknown>[]>
  getRowCount(tableId: TableId): Promise<number>
  truncate(tableId: TableId): Promise<void>
}
```

## Separation of Concerns

Two repositories are needed because they serve different purposes:

| Repository | Purpose | Frequency of Change |
|------------|---------|---------------------|
| TableRepository | Metadata (schema) | Rare |
| TableDataRepository | Actual data rows | Frequent |

This separation allows:
- Caching table metadata
- Optimizing data access patterns separately
- Clear mental model for developers

## Out of Scope

- Implementations (Task 2.6)
- Complex query criteria (Phase 6)
- Relationship-aware queries (Phase 5)

## Dependencies

- Task 2.2 (Table Entity)
- Task 2.3 (Column Value Objects)

## Labels

`phase-2`, `architecture`, `repository`, `high-priority`
