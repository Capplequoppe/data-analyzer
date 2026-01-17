# Task 2.6: DuckDB Repository Implementation

## Summary

Implement the repository interfaces using DuckDB as the underlying storage mechanism.

## Type

`infrastructure`

## Priority

**High** - Required for any data operations

## Description

Create concrete implementations of the repository interfaces defined in Task 2.5. These implementations translate between domain entities and DuckDB operations, handling SQL generation, result mapping, and error transformation.

### Implementation Responsibilities

1. **SQL Generation**: Create valid DuckDB SQL for CRUD operations
2. **Entity Mapping**: Convert between domain entities and database records
3. **Error Handling**: Transform database errors to domain errors
4. **Schema Management**: Create/alter physical tables based on Table entity

### Metadata Storage Strategy

Table metadata (Table entities) needs to be stored separately from the actual data tables. Options:
- **DuckDB metadata table**: A `_tables` table storing serialized Table entities
- **Separate storage**: IndexedDB for metadata, DuckDB for data

Recommended: Use a DuckDB metadata table (`_data_lens_tables`) for simplicity and consistency.

## Acceptance Criteria

- [ ] `DuckDBTableRepository` implements `TableRepository` interface
  - Located in `src/infrastructure/persistence/`
  - Creates metadata table `_data_lens_tables` on first access
  - `save()` - INSERT or UPDATE (upsert) table metadata as JSON
  - `findById()` - SELECT and deserialize to Table entity
  - `findByName()` - SELECT by name field
  - `findAll()` - SELECT all and map to Table entities
  - `delete()` - DELETE metadata AND drop associated data table
  - `exists()` / `existsByName()` - efficient existence checks
- [ ] `DuckDBTableDataRepository` implements `TableDataRepository` interface
  - `insertRows()` - generates INSERT statement, handles type conversion
  - `getRows()` - SELECT with optional limit/offset/orderBy
  - `getRowCount()` - SELECT COUNT(*)
  - `truncate()` - TRUNCATE or DELETE FROM
  - `deleteRows()` - DELETE with WHERE clause
- [ ] Table creation/modification:
  - When a Table entity is saved, corresponding DuckDB table is created/altered
  - Column additions create new columns
  - Column type changes alter existing columns (with data preservation where possible)
  - Column removals drop columns
- [ ] `DuckDBTypeMapper` class in `src/infrastructure/persistence/`:
  - `toDuckDBType(dataType: DataType): string` - converts domain type to DuckDB type
  - `fromDuckDBType(dbType: string): DataType` - parses DuckDB type to domain type
  - This isolates all DuckDB type knowledge in infrastructure (Clean Architecture)
  - Domain `DataType` has NO knowledge of DuckDB
- [ ] Additional mappers exist for:
  - JavaScript values ↔ DuckDB values (dates, booleans, etc.)
  - Query results ↔ domain entity hydration
- [ ] SQL injection prevention:
  - Table/column names are validated and quoted
  - Parameters use prepared statements where possible
- [ ] Integration tests verify:
  - Full CRUD cycle for Table metadata
  - Row insertion and retrieval with all data types
  - Column type mapping works correctly
  - Error cases are handled properly

## Architecture

```
┌────────────────────────────────────────────────────────┐
│              DuckDBTableRepository                      │
│  ┌──────────────────────────────────────────────────┐  │
│  │  Metadata Operations                              │  │
│  │  - _data_lens_tables (stores Table entities)     │  │
│  └──────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────┐  │
│  │  Schema Operations                                │  │
│  │  - CREATE TABLE                                   │  │
│  │  - ALTER TABLE                                    │  │
│  │  - DROP TABLE                                     │  │
│  └──────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────┐
│            DuckDBTableDataRepository                    │
│  ┌──────────────────────────────────────────────────┐  │
│  │  Data Operations                                  │  │
│  │  - INSERT INTO                                    │  │
│  │  - SELECT                                         │  │
│  │  - DELETE                                         │  │
│  │  - TRUNCATE                                       │  │
│  └──────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────┘
```

## Metadata Table Schema

```sql
CREATE TABLE IF NOT EXISTS _data_lens_tables (
  id VARCHAR PRIMARY KEY,
  name VARCHAR UNIQUE NOT NULL,
  schema_json VARCHAR NOT NULL,  -- Serialized Table entity
  created_at TIMESTAMP NOT NULL,
  updated_at TIMESTAMP NOT NULL
);
```

## Type Conversion Reference

| DataType | DuckDB Type | JS → DuckDB | DuckDB → JS |
|----------|-------------|-------------|-------------|
| TEXT | VARCHAR | String() | as-is |
| INTEGER | BIGINT | BigInt/Number | Number |
| DECIMAL | DOUBLE | Number | Number |
| BOOLEAN | BOOLEAN | Boolean | Boolean |
| DATE | DATE | ISO string | Date |
| TIMESTAMP | TIMESTAMP | ISO string | Date |

## Error Mapping

| DuckDB Error | Domain Error |
|--------------|--------------|
| Table not found | EntityNotFoundError |
| Duplicate key | DuplicateEntityError |
| Constraint violation | ValidationError |
| Connection error | PersistenceError |
| Syntax error | QueryExecutionError |

## Out of Scope

- Query building with complex criteria (Phase 6)
- Relationship-aware operations (Phase 5)
- Persistence to IndexedDB/OPFS (Phase 4)
- Batch operations optimization

## Dependencies

- Task 2.4 (DuckDB Integration)
- Task 2.5 (Repository Interfaces)

## Labels

`phase-2`, `infrastructure`, `repository`, `high-priority`
