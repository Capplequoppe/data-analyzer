# Task 5.2: Relationship Repository

## Summary

Implement repository interface and DuckDB-based implementation for persisting relationships between tables.

## Type

`infrastructure`

## Priority

**High** - Required for relationship persistence

## Description

Create the repository layer for storing and retrieving relationship definitions. Relationships are stored as metadata (not as database constraints) in a dedicated DuckDB table.

## Acceptance Criteria

- [ ] `RelationshipRepository` interface in `src/application/ports/`:
  - `save(relationship: Relationship): Promise<void>`
  - `findById(id: RelationshipId): Promise<Relationship | null>`
  - `findByTableId(tableId: TableId): Promise<Relationship[]>` - all relationships involving table
  - `findBySourceTable(tableId: TableId): Promise<Relationship[]>`
  - `findByTargetTable(tableId: TableId): Promise<Relationship[]>`
  - `findAll(): Promise<Relationship[]>`
  - `delete(id: RelationshipId): Promise<void>`
  - `deleteByTableId(tableId: TableId): Promise<void>` - cleanup when table deleted
  - `exists(sourceTableId: TableId, sourceColumn: string, targetTableId: TableId, targetColumn: string): Promise<boolean>`
- [ ] `DuckDBRelationshipRepository` implementation:
  - Stores relationships in `_data_lens_relationships` table
  - JSON serialization for relationship data
  - Efficient queries by table ID
- [ ] Metadata table schema:
  ```sql
  CREATE TABLE IF NOT EXISTS _data_lens_relationships (
    id VARCHAR PRIMARY KEY,
    source_table_id VARCHAR NOT NULL,
    source_column VARCHAR NOT NULL,
    target_table_id VARCHAR NOT NULL,
    target_column VARCHAR NOT NULL,
    relationship_type VARCHAR NOT NULL,
    name VARCHAR,
    created_at TIMESTAMP NOT NULL
  );
  ```
- [ ] Indexes for common queries:
  - Index on source_table_id
  - Index on target_table_id
- [ ] Validation service `RelationshipValidationService`:
  - `validate(relationship: Relationship): Promise<ValidationResult>`
  - Checks source table exists
  - Checks source column exists
  - Checks target table exists
  - Checks target column exists
  - Checks data types are compatible
- [ ] `ValidationResult` type:
  - `valid: boolean`
  - `errors: ValidationError[]`
- [ ] Cascade behavior:
  - When table is deleted, relationships are automatically removed
  - Integration with TableRepository
- [ ] Unit tests verify:
  - CRUD operations work
  - Query by table ID works
  - Cascade delete works
  - Validation catches invalid references

## Repository Pattern

```
┌─────────────────────────────────────────────────────────────────┐
│                    Application Layer                             │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │               RelationshipRepository                       │  │
│  │                    <<interface>>                           │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              ▲
                              │ implements
┌─────────────────────────────────────────────────────────────────┐
│                   Infrastructure Layer                           │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │            DuckDBRelationshipRepository                    │  │
│  │  - Uses _data_lens_relationships table                     │  │
│  │  - Maps between domain and database                        │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## Validation Flow

```
Create Relationship Request
         │
         ▼
RelationshipValidationService.validate()
         │
         ├── Check source table exists
         │         │
         │         └── Error: "Source table not found"
         │
         ├── Check source column exists
         │         │
         │         └── Error: "Source column not found"
         │
         ├── Check target table exists
         │         │
         │         └── Error: "Target table not found"
         │
         ├── Check target column exists
         │         │
         │         └── Error: "Target column not found"
         │
         └── Check type compatibility
                   │
                   └── Warning: "Types differ (TEXT vs INTEGER)"
         │
         ▼
   Return ValidationResult
```

## Out of Scope

- Foreign key constraints in DuckDB
- Relationship inference/suggestion
- Relationship UI (Tasks 5.5, 5.6)

## Dependencies

- Task 5.1 (Relationship Domain Model)
- Task 2.5 (Repository Interfaces pattern)
- Task 2.6 (DuckDB Repository pattern)

## Labels

`phase-5`, `infrastructure`, `repository`, `high-priority`
