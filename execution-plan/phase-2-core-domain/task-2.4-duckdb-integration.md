# Task 2.4: DuckDB WASM Integration

## Summary

Integrate DuckDB WASM into the application and create a service abstraction for database operations.

## Type

`infrastructure`

## Priority

**Critical** - All data operations depend on this

## Description

DuckDB WASM is the core data engine for the application. This task establishes the integration and provides a clean abstraction that the rest of the application can use without directly coupling to DuckDB internals.

### DuckDB WASM Setup

The DuckDB WASM package provides an in-browser analytical database. Key considerations:
- Asynchronous initialization (WASM loading)
- Web Worker support for non-blocking queries
- Memory management
- OPFS (Origin Private File System) for persistence

### Bundle Selection

DuckDB WASM offers multiple bundles with different size/feature tradeoffs:

| Bundle | Size | Features | Use Case |
|--------|------|----------|----------|
| `duckdb-mvp.wasm` | ~4MB | Core SQL only | Not suitable (missing Parquet) |
| `duckdb-eh.wasm` | ~10MB | Exception handling, Parquet | **Use this for Data Lens** |
| `duckdb-coi.wasm` | ~10MB | SharedArrayBuffer support | For multi-threading |

**Requirement**: Use `duckdb-eh.wasm` bundle to ensure Parquet support for export/import features.

### Service Abstraction

Create a `DatabaseService` that:
- Manages DuckDB lifecycle (init, shutdown)
- Provides query execution methods
- Handles errors and transforms them to application-specific errors
- Abstracts away DuckDB-specific APIs

### Initialization Strategy

DuckDB WASM requires loading WASM bundles. The service should:
1. Initialize lazily on first use, or
2. Initialize eagerly during app startup with loading indicator

Both approaches have trade-offs; eager initialization with loading state is recommended for better UX.

### Initialization Robustness

Initialization can fail silently or hang. Implement defensive patterns:

```typescript
const INIT_TIMEOUT_MS = 30000;

async function initializeDuckDB(): Promise<void> {
  const initPromise = Promise.race([
    doInitialize(),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('DuckDB initialization timeout')), INIT_TIMEOUT_MS)
    )
  ]);

  try {
    await initPromise;
  } catch (error) {
    // Allow retry on failure
    throw new DatabaseInitializationError(error.message);
  }
}

// Worker cleanup on page unload
window.addEventListener('beforeunload', () => {
  duckdbService.shutdown();
});
```

Add `reinitialize()` method for crash recovery scenarios where DuckDB enters an unrecoverable state.

## Acceptance Criteria

- [ ] `@duckdb/duckdb-wasm` package is installed and configured
- [ ] WASM bundles are correctly served by Vite (static assets)
- [ ] Vite configured for DuckDB WASM:
  ```typescript
  // vite.config.ts
  export default defineConfig({
    optimizeDeps: {
      exclude: ['@duckdb/duckdb-wasm']
    },
    worker: {
      format: 'es'
    }
  });
  ```
- [ ] Split interfaces per Interface Segregation Principle (ISP):
  - `DatabaseLifecycle` interface in `src/application/ports/`:
    - `initialize(): Promise<void>`
    - `shutdown(): Promise<void>`
    - `reinitialize(): Promise<void>` - for crash recovery
    - `isInitialized(): boolean`
  - `QueryExecutor` interface in `src/application/ports/`:
    - `execute(sql: string, params?: unknown[]): Promise<void>` - for DDL/DML
    - `query<T>(sql: string, params?: unknown[], schema?: z.ZodSchema<T>): Promise<T[]>` - for SELECT with optional runtime validation
    - `queryOne<T>(sql: string, params?: unknown[], schema?: z.ZodSchema<T>): Promise<T | null>`
    - `runTransaction<T>(fn: () => Promise<T>): Promise<T>`
  - `DuckDBService` can implement both interfaces
- [ ] `DuckDBService` implementation exists in `src/infrastructure/persistence/`
  - Implements `DatabaseService` interface
  - Uses Web Worker for non-blocking queries (recommended)
  - Handles initialization state
  - Transforms DuckDB errors to application errors
- [ ] Database errors are defined:
  - `DatabaseNotInitializedError`
  - `DatabaseInitializationError`
  - `QueryExecutionError`
  - `QueryCancelledError`
  - `MemoryExceededError`
  - `StorageError`
  - `TableNotFoundError`
  - `SyntaxError`
  - `ValidationError`
- [ ] Error mapping from DuckDB patterns:
  | DuckDB Error Pattern | Application Error |
  |----------------------|-------------------|
  | `INTERRUPT` | QueryCancelledError |
  | `memory_limit` | MemoryExceededError |
  | `IO Error` | StorageError |
  | `Catalog Error.*table` | TableNotFoundError |
  | `Parser Error` | SyntaxError |
  | `Binder Error` | ValidationError |
- [ ] DuckDB bundle configuration:
  - Use `duckdb-eh.wasm` bundle (required for Parquet support)
  - Configure bundle selection explicitly in initialization
- [ ] Initialization robustness:
  - 30-second initialization timeout with user feedback
  - `reinitialize()` method for crash recovery
  - Worker cleanup on `beforeunload` event
- [ ] Memory monitoring:
  ```typescript
  // Check memory usage
  const memoryInfo = await conn.query('SELECT * FROM duckdb_memory()');

  // Set memory limit
  await conn.query('SET memory_limit = \\'1GB\\'');
  ```
- [ ] Singleton pattern or dependency injection for service access
- [ ] Integration test verifies:
  - Service initializes successfully
  - Basic query execution works
  - Error handling works for invalid SQL
- [ ] Performance benchmarks:
  - Initialization: < 3 seconds on 4G connection
  - Query execution: < 2 seconds for typical analytical queries
  - Import speed: > 10,000 rows/second for CSV import
  - Test with 1M+ rows to verify scalability
- [ ] Console logging for initialization status (development only)
- [ ] Clean Architecture flow (CRITICAL):
  ```
  Presentation Layer (React hooks, components)
       ↓ calls
  Application Layer (Use Cases/Services)
       ↓ uses
  Domain Layer (Entities, Value Objects)
       ↓ persisted by
  Infrastructure Layer (DuckDB, Persistence)

  IMPORTANT: Presentation NEVER directly accesses Infrastructure.
  Always go through Application Services.
  ```
- [ ] React hooks are PRESENTATION concerns:
  - Define in `src/presentation/hooks/`, NOT in application layer
  - `useDatabaseService()` hook provides access via context
  - Hooks should wrap Application Services, NOT DuckDB directly
  - React context or provider for service injection
- [ ] Runtime validation with Zod for query results:
  ```typescript
  // Example: validating query results
  const tableSchema = z.object({
    name: z.string(),
    row_count: z.number()
  });

  const tables = await db.query(
    "SELECT name, row_count FROM tables",
    [],
    tableSchema
  );
  // tables is typed as { name: string; row_count: number }[]
  ```
- [ ] TanStack Query integration pattern documented:
  ```typescript
  // Use TanStack Query for all database queries
  const { data, isLoading, error } = useQuery({
    queryKey: ['tables'],
    queryFn: () => databaseService.query('SELECT * FROM tables', [], tableSchema)
  });
  ```

## Service Architecture

```
┌─────────────────────────────────────────┐
│          Application Layer              │
│  ┌───────────────────────────────────┐  │
│  │      DatabaseService (Port)       │  │
│  │          <<interface>>            │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
                    ▲
                    │ implements
┌─────────────────────────────────────────┐
│         Infrastructure Layer            │
│  ┌───────────────────────────────────┐  │
│  │       DuckDBService               │  │
│  │    (Implementation)               │  │
│  │                                   │  │
│  │  - DuckDB WASM instance          │  │
│  │  - Web Worker connection         │  │
│  │  - Query execution               │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

## Initialization Flow

```
App Start
    │
    ▼
Load WASM Bundles
    │
    ▼
Initialize DuckDB
    │
    ▼
Create Connection
    │
    ▼
Ready for Queries
```

## Configuration Options

The service should support configuration:
- `useWebWorker: boolean` - Whether to use Web Worker (default: true)
- `logQueries: boolean` - Whether to log queries in dev mode (default: false)

## Out of Scope

- Persistence to IndexedDB/OPFS (Task in Phase 4)
- Table creation logic (handled by repositories)
- Query building (Phase 6)

## Dependencies

- Task 1.1 (Project Scaffolding - for dependency installation)
- Task 1.2 (Folder Structure)

## Labels

`phase-2`, `infrastructure`, `duckdb`, `critical`
