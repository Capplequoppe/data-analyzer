# Phase 2: Core Domain & DuckDB Integration

## Overview

This phase establishes the core domain models for data management and integrates DuckDB WASM as the in-browser analytical database engine. It creates the foundation that all data operations will be built upon.

## Goals

- Define domain entities for tables, columns, and schemas
- Implement value objects for data types and column configurations
- Integrate DuckDB WASM and create a database service abstraction
- Establish repository interfaces for data access
- Create the infrastructure layer implementation for DuckDB

## Context

This phase bridges the gap between the architectural foundation (Phase 1) and the user-facing features (Phase 3+). The domain models defined here represent the core business concepts, while the DuckDB integration provides the underlying storage and query capabilities.

### Why DuckDB WASM?

DuckDB is an in-process OLAP database that excels at analytical queries. The WASM version runs entirely in the browser, providing:
- Fast analytical queries (aggregations, joins, window functions)
- Native Parquet support
- SQL interface
- Columnar storage (efficient for analytics)
- No server required

## Prerequisites

- Phase 1 completed
- Understanding of DDD patterns (Entity, Value Object, Repository)

## Tasks

| Task | Title | Priority |
|------|-------|----------|
| [2.1](./task-2.1-base-domain-primitives.md) | Base Domain Primitives | Critical |
| [2.2](./task-2.2-data-management-entities.md) | Data Management Domain Entities | Critical |
| [2.3](./task-2.3-column-value-objects.md) | Column Value Objects | Critical |
| [2.4](./task-2.4-duckdb-integration.md) | DuckDB WASM Integration | Critical |
| [2.5](./task-2.5-repository-interfaces.md) | Repository Interfaces | High |
| [2.6](./task-2.6-duckdb-repository.md) | DuckDB Repository Implementation | High |

## Completion Criteria

Phase 2 is complete when:

- [ ] Base Entity and ValueObject classes are implemented with equality semantics
- [ ] Table entity exists with id, name, description, and column collection
- [ ] Column value object exists with name, type, and configuration properties
- [ ] DataType value object represents all supported column types
- [ ] DuckDB WASM initializes successfully in the browser
- [ ] Database service provides methods to execute SQL queries
- [ ] Repository interfaces are defined for Table operations
- [ ] DuckDB-based repository implementation exists and is functional
- [ ] Unit tests exist for all domain entities and value objects
- [ ] Integration test verifies DuckDB can create tables and execute queries

## Domain Model Overview

```
┌─────────────────────────────────────────────────────────┐
│                   Data Management Context               │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌─────────────┐       1..*  ┌─────────────────────┐   │
│  │   Table     │────────────▶│      Column         │   │
│  │  (Entity)   │             │   (Value Object)    │   │
│  ├─────────────┤             ├─────────────────────┤   │
│  │ id          │             │ name                │   │
│  │ name        │             │ dataType            │   │
│  │ description │             │ nullable            │   │
│  │ columns[]   │             │ description         │   │
│  │ createdAt   │             └─────────────────────┘   │
│  │ updatedAt   │                       │               │
│  └─────────────┘                       ▼               │
│                              ┌─────────────────────┐   │
│                              │     DataType        │   │
│                              │   (Value Object)    │   │
│                              ├─────────────────────┤   │
│                              │ TEXT                │   │
│                              │ INTEGER             │   │
│                              │ DECIMAL             │   │
│                              │ BOOLEAN             │   │
│                              │ DATE                │   │
│                              │ TIMESTAMP           │   │
│                              └─────────────────────┘   │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

## Architecture Decisions

### Entity vs Value Object

- **Entity**: Has identity, mutable over time (Table)
- **Value Object**: No identity, immutable, compared by value (Column, DataType)

### Repository Pattern

Repositories abstract the data access layer. The interface is defined in the Application layer, while the implementation lives in Infrastructure. This allows:
- Testing with mock/in-memory implementations
- Swapping DuckDB for another database without changing domain logic
- Clear separation of concerns

### DuckDB Service

The DuckDB service is a singleton that manages:
- Database initialization
- Connection pooling (if needed)
- Query execution
- Error handling

It's wrapped in an abstraction to prevent DuckDB-specific code from leaking into the domain.

## DuckDB Error Code Reference

Map DuckDB-WASM error patterns to application-specific error types for better user messaging:

| DuckDB Error Pattern | Application Error | User Message |
|----------------------|-------------------|--------------|
| `INTERRUPT` | QueryCancelledError | "Query was cancelled" |
| `memory_limit` | MemoryExceededError | "Query requires too much memory. Try reducing result size." |
| `IO Error` | StorageError | "Unable to access storage. Check browser permissions." |
| `Catalog Error.*table` | TableNotFoundError | "Table '{name}' not found" |
| `Parser Error` | SyntaxError | "Invalid query syntax" |
| `Binder Error` | ValidationError | "Query validation failed: {details}" |

### Browser Feature Detection

```typescript
const features = {
  opfs: 'storage' in navigator && 'getDirectory' in navigator.storage,
  wasm: typeof WebAssembly !== 'undefined',
  worker: typeof Worker !== 'undefined',
  sharedArrayBuffer: typeof SharedArrayBuffer !== 'undefined',
  broadcastChannel: typeof BroadcastChannel !== 'undefined',
  storageEstimate: 'storage' in navigator && 'estimate' in navigator.storage,
};

function checkBrowserSupport(): { supported: boolean; missing: string[] } {
  const required = ['opfs', 'wasm', 'worker'];
  const missing = required.filter(f => !features[f as keyof typeof features]);
  return { supported: missing.length === 0, missing };
}
```

## Testing Strategy

**Test-first approach recommended.** Domain entities should be developed test-first. Tests document the business rules.

### Unit Test Requirements

| Component | Test Coverage | Priority |
|-----------|---------------|----------|
| Entity base class | Equality, identity | Critical |
| Value objects | Equality, immutability | Critical |
| Table entity | All invariants, all methods | Critical |
| Column value object | Validation, equality | Critical |
| DataType | Classification methods | High |

### Test Structure

```
src/domain/
├── data-management/
│   ├── entities/
│   │   ├── Table.ts
│   │   └── __tests__/
│   │       └── Table.test.ts    # Co-located tests
│   └── value-objects/
│       ├── Column.ts
│       └── __tests__/
│           └── Column.test.ts
```

### Test Patterns

```typescript
// Domain entity tests should verify invariants
describe('Table', () => {
  describe('invariants', () => {
    it('rejects empty table name', () => {
      expect(() => Table.create({ name: '', columns: [...] }))
        .toThrow(InvalidTableNameError);
    });

    it('rejects duplicate column names', () => {
      const table = Table.create({ name: 'test', columns: [col1] });
      expect(() => table.addColumn(col1))
        .toThrow(DuplicateColumnError);
    });

    it('rejects removing last column', () => {
      const table = Table.create({ name: 'test', columns: [col1] });
      expect(() => table.removeColumn(col1.name))
        .toThrow(EmptyTableError);
    });
  });
});
```

### Integration Test Requirements

- Repository implementations should have integration tests
- Use in-memory DuckDB for fast tests
- Test full CRUD cycle for each entity

## Notes for Implementers

- Domain classes should have NO dependencies on DuckDB or any infrastructure
- Value objects must be immutable (all properties readonly)
- Entities should validate their invariants on construction
- Use factory methods for complex entity creation
- Repository interfaces should use domain types, not database types
