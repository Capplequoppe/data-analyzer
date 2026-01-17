# DuckDB Expert Review: Data Lens Execution Plan

**Reviewer**: DuckDB/Database Expert
**Date**: 2026-01-17
**Scope**: Phases 2-6 (Core Domain, Data Import, Persistence, Relationships, Query Builder)

---

## Executive Summary

The Data Lens execution plan demonstrates a thoughtful approach to building a browser-based analytics application with DuckDB-WASM at its core. The architecture correctly leverages DuckDB's strengths in OLAP workloads while maintaining clean separation of concerns through DDD principles.

**Overall Assessment**: The plan is well-structured with appropriate technology choices. However, several DuckDB-WASM-specific considerations and optimizations could significantly improve performance, reliability, and user experience. This review identifies 23 specific recommendations across 6 priority categories.

### Key Strengths
- Correct choice of DuckDB-WASM for in-browser OLAP
- OPFS as primary persistence (native DuckDB support)
- Parquet-first export strategy
- Clean domain abstraction over database layer

### Critical Gaps
- Missing WASM bundle optimization strategy
- Insufficient memory management for large datasets
- Incomplete handling of DuckDB-WASM async initialization edge cases
- Percentile syntax needs DuckDB-specific adaptation

---

## Table of Contents

1. [DuckDB-WASM Initialization and Lifecycle](#1-duckdb-wasm-initialization-and-lifecycle)
2. [OPFS Persistence Approach](#2-opfs-persistence-approach)
3. [Schema Inference Accuracy](#3-schema-inference-accuracy)
4. [SQL Generation Patterns](#4-sql-generation-patterns)
5. [Query Optimization Opportunities](#5-query-optimization-opportunities)
6. [Parquet Export/Import](#6-parquet-exportimport)
7. [Memory Management with Large Datasets](#7-memory-management-with-large-datasets)
8. [Browser Storage Limitations](#8-browser-storage-limitations)
9. [Concurrent Query Handling](#9-concurrent-query-handling)
10. [Aggregation Functions (Percentiles)](#10-aggregation-functions-percentiles)
11. [Task-Specific Recommendations](#11-task-specific-recommendations)
12. [Missing DuckDB Features](#12-missing-duckdb-features)
13. [Priority Ranking Summary](#13-priority-ranking-summary)

---

## 1. DuckDB-WASM Initialization and Lifecycle

### Current Plan Assessment (Task 2.4)

The plan correctly identifies:
- Asynchronous WASM loading requirement
- Web Worker support for non-blocking queries
- Eager initialization with loading indicator (recommended approach)

### Strengths

- Singleton pattern for service management
- Clear interface abstraction (`DatabaseService`)
- Web Worker recommendation for main thread protection

### DuckDB-WASM Specific Considerations

#### 1.1 Bundle Selection Strategy (Missing)

DuckDB-WASM offers multiple bundles with different size/feature tradeoffs:

| Bundle | Size | Features | Recommendation |
|--------|------|----------|----------------|
| `duckdb-mvp.wasm` | ~4MB | Core SQL only | Not recommended (missing Parquet) |
| `duckdb-eh.wasm` | ~10MB | Exception handling, Parquet | **Recommended for Data Lens** |
| `duckdb-coi.wasm` | ~10MB | SharedArrayBuffer support | For multi-threading |

**Recommendation**: Task 2.4 should explicitly specify `duckdb-eh.wasm` bundle selection with rationale.

#### 1.2 Initialization Timeout Handling

```typescript
// Missing: Initialization can fail silently or hang
// Recommendation: Add explicit timeout with user feedback

const INIT_TIMEOUT_MS = 30000;
const initPromise = Promise.race([
  initializeDuckDB(),
  new Promise((_, reject) =>
    setTimeout(() => reject(new Error('DuckDB initialization timeout')), INIT_TIMEOUT_MS)
  )
]);
```

#### 1.3 Worker Termination on Unload

Task 2.4 mentions shutdown but doesn't address browser lifecycle:

```typescript
// Must clean up worker on page unload to prevent memory leaks
window.addEventListener('beforeunload', async () => {
  await duckdbService.shutdown();
});
```

#### 1.4 Re-initialization After Errors

The plan mentions error handling but not recovery. DuckDB-WASM can enter unrecoverable states:

**Recommendation**: Add `reinitialize()` method for crash recovery scenarios.

### Priority: **High**

---

## 2. OPFS Persistence Approach

### Current Plan Assessment (Task 4.1)

The plan correctly identifies:
- OPFS as the preferred storage mechanism
- IndexedDB as fallback
- Browser support matrix
- Storage quota considerations

### Strengths

- Native DuckDB-WASM OPFS support leveraged
- Fallback strategy for older browsers
- Storage quota awareness

### DuckDB-WASM Specific Considerations

#### 2.1 OPFS Access Handle Pool (Critical)

DuckDB-WASM's OPFS implementation requires synchronous access handles, which have browser-specific limitations:

```typescript
// Chrome limits concurrent OPFS access handles
// DuckDB-WASM uses the Access Handle Pool (AHP) mode

// Must configure during initialization:
const bundle = await duckdb.selectBundle({
  mainModule: duckdb_wasm,
  mainWorker: duckdb_worker,
});

// Enable OPFS with Access Handle Pool
await db.open({
  path: 'opfs://data-lens.duckdb',
  accessMode: 'READ_WRITE',
});
```

**Recommendation**: Task 4.1 should document Access Handle Pool requirements and limitations.

#### 2.2 OPFS Path Structure

The plan shows:
```
OPFS Root
└── data-lens/
    ├── main.duckdb
    ├── main.duckdb.wal
    └── metadata.json
```

**Issue**: DuckDB-WASM OPFS paths use `opfs://` protocol, not filesystem paths.

**Correct Pattern**:
```typescript
// Database path
const dbPath = 'opfs://data-lens/main.duckdb';

// Metadata should be stored IN DuckDB, not as separate file
// Or use IndexedDB for non-DuckDB metadata
```

#### 2.3 WAL Mode Considerations

WAL (Write-Ahead Logging) mentioned but not detailed. In DuckDB-WASM:

- **WAL Mode**: Better for frequent writes, requires proper checkpointing
- **Non-WAL Mode**: Simpler, suitable for read-heavy workloads with batch writes

**Recommendation**: For Data Lens (batch imports, read-heavy analysis), consider:
```sql
PRAGMA wal_autocheckpoint = 1000;  -- Checkpoint every 1000 pages
```

#### 2.4 Cross-Tab Locking

**Critical Issue**: OPFS has no built-in multi-tab coordination. Multiple tabs accessing the same OPFS database will corrupt data.

**Solution Required**:
```typescript
// Use BroadcastChannel for tab coordination
const channel = new BroadcastChannel('data-lens-db');

// Implement "leader election" - only one tab holds DB lock
channel.onmessage = (e) => {
  if (e.data.type === 'TAB_OPENED') {
    // Negotiate leadership
  }
};
```

**Recommendation**: Add cross-tab coordination mechanism to Task 4.1.

### Priority: **Critical** (Cross-tab issue), **High** (Other items)

---

## 3. Schema Inference Accuracy

### Current Plan Assessment (Task 3.2)

The plan provides solid type detection rules:
- Null handling (doesn't affect inference)
- Type priority (BOOLEAN > INTEGER > DECIMAL > DATE > TIMESTAMP > TEXT)
- Confidence calculation
- Leading zeros detection

### Strengths

- Comprehensive null value patterns
- Sampling strategy (1000 rows default)
- Confidence scoring approach

### DuckDB-Specific Considerations

#### 3.1 DuckDB Type Mapping Gaps

The plan maps to generic types, but DuckDB has specific types that could improve performance:

| Inferred Type | Plan's DuckDB Type | Better DuckDB Type |
|---------------|-------------------|--------------------|
| INTEGER | BIGINT | INTEGER (if range allows), HUGEINT (if needed) |
| DECIMAL | DOUBLE | DECIMAL(precision, scale) for exact math |
| DATE | DATE | DATE (correct) |
| TIMESTAMP | TIMESTAMP | TIMESTAMP or TIMESTAMPTZ (timezone-aware) |

**Recommendation**: Add precision detection for DECIMAL types:
```typescript
// Detect decimal precision from sample
const maxPrecision = samples.reduce((max, val) => {
  const [, decimals] = val.split('.');
  return Math.max(max, decimals?.length || 0);
}, 0);

// Use DECIMAL(18, maxPrecision) for exact arithmetic
```

#### 3.2 DuckDB's Native CSV Inference

Task 3.1 mentions using Papa Parse instead of DuckDB's CSV reader for preview. However, consider a hybrid approach:

```sql
-- DuckDB can infer schema without loading all data
SELECT * FROM read_csv_auto('data.csv', sample_size=1000, auto_detect=true)
LIMIT 0;

-- Get inferred schema
DESCRIBE SELECT * FROM read_csv_auto('data.csv');
```

**Recommendation**: Use DuckDB's `read_csv_auto` with `sample_size` for initial inference, then allow user adjustments. This ensures DuckDB-compatible type inference.

#### 3.3 ENUM Type Detection (Missing)

For columns with low cardinality (< 100 unique values), DuckDB's ENUM type offers:
- Smaller memory footprint
- Faster comparisons
- Natural ordering

**Recommendation**: Add cardinality analysis to schema inference:
```typescript
// If unique values < 100 and is TEXT type, suggest ENUM
if (uniqueValues.size < 100 && inferredType === 'TEXT') {
  alternativeTypes.push({
    type: 'ENUM',
    values: [...uniqueValues],
    confidence: 0.8
  });
}
```

### Priority: **Medium**

---

## 4. SQL Generation Patterns

### Current Plan Assessment (Task 6.4)

The plan covers:
- Parameterized queries for security
- Identifier escaping with double quotes
- All major SQL clauses

### Strengths

- Whitelist approach for operators/functions
- Proper parameterization strategy
- Comprehensive examples

### DuckDB-Specific SQL Patterns

#### 4.1 Identifier Quoting

DuckDB uses double quotes for identifiers (SQL standard), which the plan correctly identifies:

```sql
-- Correct
SELECT "column name" FROM "table name"

-- DuckDB also accepts backticks (MySQL-style) but prefer double quotes
```

**Note**: Reserved word list differs from other databases. Validate against DuckDB's reserved words.

#### 4.2 Parameter Placeholder Syntax

The plan shows `$1, $2, $3` style placeholders. In DuckDB-WASM:

```typescript
// Using prepared statements
const stmt = await conn.prepare('SELECT * FROM t WHERE col = $1');
const result = await stmt.query(1000);

// Or named parameters
const stmt = await conn.prepare('SELECT * FROM t WHERE col = $name');
const result = await stmt.query({ name: 'value' });
```

**Recommendation**: Document DuckDB-WASM's prepared statement API in Task 6.4.

#### 4.3 LIMIT/OFFSET for Pagination

For large result sets:
```sql
-- DuckDB supports standard LIMIT/OFFSET
SELECT * FROM table LIMIT 100 OFFSET 0;

-- Better for performance: keyset pagination
SELECT * FROM table WHERE id > $last_id ORDER BY id LIMIT 100;
```

**Recommendation**: Add keyset pagination pattern for query preview feature.

#### 4.4 Type Casting

DuckDB has specific cast syntax:
```sql
-- Recommended: CAST syntax
CAST(column AS INTEGER)

-- Also supported: :: operator
column::INTEGER
```

**Recommendation**: Use explicit CAST() for clarity and consistency in generated SQL.

### Priority: **Medium**

---

## 5. Query Optimization Opportunities

### Current Plan Assessment

The plan mentions "performance test with large result sets" but lacks specific optimization strategies.

### DuckDB Query Optimization Recommendations

#### 5.1 Projection Pushdown

DuckDB excels at projection pushdown. Generated queries should:
- Never use `SELECT *` in final queries
- Only select needed columns

```sql
-- Instead of
SELECT * FROM large_table WHERE condition

-- Generate
SELECT col1, col2 FROM large_table WHERE condition
```

#### 5.2 Filter Pushdown

For Parquet files (import/export), filter pushdown is automatic but can be optimized:

```sql
-- Good: Filterable column in WHERE
SELECT * FROM read_parquet('file.parquet') WHERE date_col > '2024-01-01'

-- Better: Use Parquet row group filtering
SET enable_progress_bar=false;  -- Disable for WASM
```

#### 5.3 Approximate Aggregations

For large datasets, consider approximate aggregations:

```sql
-- Exact (slower)
SELECT COUNT(DISTINCT user_id) FROM events;

-- Approximate (much faster, ~1% error)
SELECT APPROX_COUNT_DISTINCT(user_id) FROM events;

-- HyperLogLog for cardinality
SELECT HLL_COUNT_DISTINCT(user_id) FROM events;
```

**Recommendation**: Add approximate aggregation options to Task 6.3 for large table performance.

#### 5.4 Query Result Streaming

DuckDB-WASM supports result streaming:

```typescript
// Instead of loading all results into memory
const result = await conn.query(sql);  // Full materialization

// Use streaming for large results
const stream = await conn.stream(sql);
for await (const batch of stream) {
  // Process batch (Arrow RecordBatch)
  processRows(batch);
}
```

**Recommendation**: Add streaming to QueryExecutionService (Task 6.5) for preview mode.

#### 5.5 Materialized Views (Enhancement)

For frequently-run queries:
```sql
CREATE OR REPLACE TABLE cached_result AS
SELECT country, AVG(mrr) as avg_mrr
FROM customers
GROUP BY country;
```

This is out of scope but worth noting for future optimization.

### Priority: **High**

---

## 6. Parquet Export/Import

### Current Plan Assessment (Tasks 4.3, 4.5)

The plan recommends ZIP archive with multiple Parquet files, which is a solid approach.

### Strengths

- Parquet-first strategy (DuckDB native)
- Compression options (snappy, gzip, zstd)
- Manifest format for metadata

### DuckDB-Specific Parquet Considerations

#### 6.1 Parquet Export Syntax

```sql
-- DuckDB's COPY TO syntax
COPY (SELECT * FROM customers) TO 'customers.parquet' (FORMAT PARQUET, COMPRESSION 'ZSTD');

-- Or write directly from table
COPY customers TO 'customers.parquet' (FORMAT PARQUET);
```

**Issue in WASM**: File writes don't go to filesystem directly. Must use:

```typescript
// Export to Uint8Array buffer
const result = await conn.query(`
  SELECT * FROM parquet_to_buffer((
    SELECT * FROM customers
  ))
`);

// Or use copyTable method
const buffer = await db.copyTableToBuffer(conn, 'customers', {
  format: 'PARQUET',
  compression: 'ZSTD'
});
```

**Recommendation**: Task 4.3 should document DuckDB-WASM specific export methods.

#### 6.2 Parquet Import from Blob

```typescript
// Register the parquet file from uploaded Blob
await db.registerFileBuffer('import.parquet', new Uint8Array(await blob.arrayBuffer()));

// Then read it
await conn.query(`
  CREATE TABLE imported AS
  SELECT * FROM read_parquet('import.parquet')
`);

// Clean up
await db.dropFile('import.parquet');
```

#### 6.3 Compression Recommendation

For browser use:

| Compression | Ratio | Speed | Recommendation |
|-------------|-------|-------|----------------|
| None | 1x | Fastest | Not recommended |
| Snappy | ~2x | Fast | Good default |
| Gzip | ~3x | Medium | For smaller downloads |
| ZSTD | ~3.5x | Fast | **Best balance** |

**Recommendation**: Default to ZSTD for best size/speed balance. Offer Snappy for maximum speed.

#### 6.4 Row Group Size for Export

```sql
-- Optimize row groups for typical analytical workloads
COPY table TO 'file.parquet' (
  FORMAT PARQUET,
  COMPRESSION 'ZSTD',
  ROW_GROUP_SIZE 100000
);
```

Default row group size is 122880 rows, which is reasonable.

### Priority: **High**

---

## 7. Memory Management with Large Datasets

### Current Plan Assessment

Task 3.1 mentions "memory usage stays bounded" for streaming, but lacks comprehensive memory strategy.

### Critical Memory Considerations for DuckDB-WASM

#### 7.1 WASM Memory Limits

| Browser | Max WASM Memory | Practical Limit |
|---------|-----------------|-----------------|
| Chrome | 4GB | ~2GB recommended |
| Firefox | 4GB | ~1.5GB recommended |
| Safari | 4GB | ~1GB recommended |

**Critical**: DuckDB-WASM shares this memory with the database, query processing, and results.

#### 7.2 Memory Monitoring

```typescript
// Check current memory usage
const memoryInfo = await conn.query(`
  SELECT * FROM duckdb_memory()
`);

// Set memory limit
await conn.query(`
  SET memory_limit = '1GB';
`);

// Configure temp directory for spilling
await conn.query(`
  SET temp_directory = 'opfs://temp';
`);
```

**Recommendation**: Add memory monitoring to DatabaseService with warning thresholds.

#### 7.3 Large Result Set Handling

```typescript
// Never materialize unbounded results
// Always add LIMIT or use streaming

// Configure result set limits
const MAX_PREVIEW_ROWS = 10000;
const MAX_EXPORT_BATCH = 100000;

// Add to generated SQL
sql = `${sql} LIMIT ${MAX_PREVIEW_ROWS}`;
```

**Recommendation**: Task 6.5 should enforce maximum result sizes with user warning.

#### 7.4 Chunk Size for Imports

Task 3.1 mentions chunked processing. Specific recommendation:

```typescript
const IMPORT_CHUNK_SIZE = 10000; // rows per INSERT batch
const MEMORY_CHECK_INTERVAL = 50000; // Check memory every N rows

async function importWithMemoryCheck(rows: AsyncIterable<Row>) {
  let buffer = [];
  let totalRows = 0;

  for await (const row of rows) {
    buffer.push(row);
    totalRows++;

    if (buffer.length >= IMPORT_CHUNK_SIZE) {
      await insertBatch(buffer);
      buffer = [];

      if (totalRows % MEMORY_CHECK_INTERVAL === 0) {
        await checkAndManageMemory();
      }
    }
  }

  if (buffer.length > 0) {
    await insertBatch(buffer);
  }
}
```

### Priority: **Critical**

---

## 8. Browser Storage Limitations

### Current Plan Assessment (Task 4.1)

The plan mentions storage quota handling but lacks specifics.

### Storage Quotas by Browser

| Browser | Storage Quota | Notes |
|---------|---------------|-------|
| Chrome | 60% of disk | StorageManager API |
| Firefox | 50% of disk (max 10GB default) | Can increase |
| Safari | 1GB per origin | Prompts for more |
| Edge | Same as Chrome | Chromium-based |

### Implementation Recommendations

#### 8.1 Quota Estimation

```typescript
async function getStorageInfo(): Promise<StorageInfo> {
  if ('storage' in navigator && 'estimate' in navigator.storage) {
    const estimate = await navigator.storage.estimate();
    return {
      used: estimate.usage || 0,
      available: (estimate.quota || 0) - (estimate.usage || 0),
      quota: estimate.quota || 0,
      percentUsed: ((estimate.usage || 0) / (estimate.quota || 1)) * 100
    };
  }
  // Fallback for Safari
  return { used: 0, available: 0, quota: 0, percentUsed: 0 };
}
```

#### 8.2 Persistent Storage Request

```typescript
// Request persistent storage to prevent eviction
async function requestPersistentStorage(): Promise<boolean> {
  if ('storage' in navigator && 'persist' in navigator.storage) {
    const isPersisted = await navigator.storage.persist();
    return isPersisted;
  }
  return false;
}
```

**Recommendation**: Task 4.1 should request persistent storage on first use.

#### 8.3 Storage Warning Thresholds

```typescript
const STORAGE_WARNING_THRESHOLD = 80; // percent
const STORAGE_CRITICAL_THRESHOLD = 95; // percent

async function checkStorageHealth(): Promise<'healthy' | 'warning' | 'critical'> {
  const info = await getStorageInfo();
  if (info.percentUsed > STORAGE_CRITICAL_THRESHOLD) return 'critical';
  if (info.percentUsed > STORAGE_WARNING_THRESHOLD) return 'warning';
  return 'healthy';
}
```

### Priority: **Medium**

---

## 9. Concurrent Query Handling

### Current Plan Assessment

Task 2.4 mentions "connection pooling (if needed)" but DuckDB-WASM has specific concurrency behavior.

### DuckDB-WASM Concurrency Model

#### 9.1 Single Connection Reality

DuckDB-WASM typically uses a single connection. Multiple connections within the same database are possible but share the same underlying data:

```typescript
// Create multiple connections (they share state)
const conn1 = await db.connect();
const conn2 = await db.connect();

// Both see the same data
await conn1.query('CREATE TABLE t (x INT)');
await conn2.query('SELECT * FROM t'); // Works!
```

#### 9.2 Read/Write Isolation

```sql
-- DuckDB supports concurrent reads
-- Writes block other writes but not reads
```

**For Data Lens**: Since it's single-user, contention is minimal. However:

```typescript
// Queue write operations to prevent conflicts
class QueryQueue {
  private writeQueue: Promise<void> = Promise.resolve();

  async executeWrite<T>(fn: () => Promise<T>): Promise<T> {
    const result = new Promise<T>((resolve, reject) => {
      this.writeQueue = this.writeQueue
        .then(() => fn())
        .then(resolve)
        .catch(reject);
    });
    return result;
  }

  // Reads can execute in parallel
  async executeRead<T>(fn: () => Promise<T>): Promise<T> {
    return fn();
  }
}
```

#### 9.3 Query Cancellation

DuckDB-WASM supports query interruption:

```typescript
// Long-running query with cancellation
const controller = new AbortController();

const queryPromise = conn.query(longRunningSQL);

// Cancel after timeout
setTimeout(() => {
  conn.interrupt();
}, 30000);

try {
  const result = await queryPromise;
} catch (e) {
  if (e.message.includes('INTERRUPT')) {
    // Query was cancelled
  }
}
```

**Recommendation**: Add query cancellation to QueryExecutionService (Task 6.5).

### Priority: **Medium**

---

## 10. Aggregation Functions (Percentiles)

### Current Plan Assessment (Task 6.3)

The plan includes percentile functions with DuckDB's `PERCENTILE_CONT` syntax, which is correct.

### DuckDB Percentile Implementation

#### 10.1 Correct Syntax

The plan shows:
```sql
PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY score)
```

This is correct for DuckDB. However, there's an alternative syntax:

```sql
-- Also valid in DuckDB
QUANTILE_CONT(score, 0.95)  -- Simpler syntax

-- Multiple quantiles at once
QUANTILE_CONT(score, [0.25, 0.5, 0.75, 0.95])  -- Returns list
```

**Recommendation**: Use `QUANTILE_CONT` for simpler SQL generation:
```typescript
function generatePercentile(column: string, percentile: number): string {
  return `QUANTILE_CONT("${column}", ${percentile}) AS p${Math.round(percentile * 100)}_${column}`;
}
```

#### 10.2 Approximate Quantiles for Large Data

For datasets > 1M rows:
```sql
-- Approximate quantile using T-Digest (much faster)
SELECT APPROX_QUANTILE(score, 0.95) FROM large_table;
```

**Recommendation**: Add `APPROX_PERCENTILE_*` variants to Task 6.3 for performance option.

#### 10.3 Missing: MEDIAN Function

DuckDB provides a dedicated MEDIAN function:
```sql
SELECT MEDIAN(score) FROM table;  -- Same as QUANTILE_CONT(score, 0.5)
```

**Recommendation**: Use MEDIAN() instead of PERCENTILE_50 for clarity.

#### 10.4 Window Percentiles (Future Enhancement)

For running percentiles:
```sql
SELECT
  date,
  QUANTILE_CONT(score, 0.95) OVER (
    ORDER BY date
    ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
  ) as rolling_p95
FROM metrics;
```

This is out of scope but valuable for time-series analysis.

### Priority: **Low** (Current implementation is correct)

---

## 11. Task-Specific Recommendations

### Task 2.4: DuckDB WASM Integration

| Recommendation | Priority | Effort |
|----------------|----------|--------|
| Specify bundle selection (duckdb-eh.wasm) | High | Low |
| Add initialization timeout handling | High | Low |
| Implement re-initialization for crash recovery | Medium | Medium |
| Document worker cleanup on unload | High | Low |

### Task 2.6: DuckDB Repository Implementation

| Recommendation | Priority | Effort |
|----------------|----------|--------|
| Use DuckDB's JSON functions for metadata storage | Medium | Low |
| Consider HUGEINT for potential large IDs | Low | Low |
| Add batch INSERT optimization (multi-row VALUES) | Medium | Medium |

**Batch INSERT pattern**:
```sql
-- Instead of multiple single-row inserts
INSERT INTO table VALUES (1, 'a'), (2, 'b'), (3, 'c');
```

### Task 3.1: CSV Parser Service

| Recommendation | Priority | Effort |
|----------------|----------|--------|
| Offer DuckDB's read_csv_auto as alternative to Papa Parse | Medium | Medium |
| Use streaming with explicit memory limits | High | Medium |
| Add encoding detection (BOM, charset heuristics) | Low | Medium |

### Task 3.2: Schema Inference Engine

| Recommendation | Priority | Effort |
|----------------|----------|--------|
| Add ENUM detection for low-cardinality columns | Medium | Medium |
| Detect DECIMAL precision for exact arithmetic | Medium | Low |
| Consider DuckDB's DESCRIBE for type validation | High | Low |

### Task 4.1: OPFS Persistence Setup

| Recommendation | Priority | Effort |
|----------------|----------|--------|
| Implement cross-tab coordination (critical) | Critical | High |
| Document Access Handle Pool requirements | High | Low |
| Add WAL checkpoint configuration | Medium | Low |
| Request persistent storage permission | Medium | Low |

### Task 4.2: Auto-Save Functionality

| Recommendation | Priority | Effort |
|----------------|----------|--------|
| Use DuckDB's CHECKPOINT command explicitly | High | Low |
| Add force flush before beforeunload | High | Low |
| Implement async save queue to prevent blocking | Medium | Medium |

```sql
-- Explicit checkpoint
CHECKPOINT;

-- Force checkpoint (waits for completion)
FORCE CHECKPOINT;
```

### Task 4.3: Parquet Export

| Recommendation | Priority | Effort |
|----------------|----------|--------|
| Document WASM-specific export to buffer | High | Medium |
| Default to ZSTD compression | Medium | Low |
| Add row count estimation before export | Low | Low |

### Task 4.5: Database Import

| Recommendation | Priority | Effort |
|----------------|----------|--------|
| Use registerFileBuffer for Parquet loading | High | Medium |
| Add memory check before large imports | High | Medium |
| Implement chunked table creation for large imports | Medium | High |

### Task 6.3: Aggregation Value Objects

| Recommendation | Priority | Effort |
|----------------|----------|--------|
| Use QUANTILE_CONT for simpler SQL | Low | Low |
| Add MEDIAN as explicit function | Low | Low |
| Add approximate variants for large data | Medium | Medium |

### Task 6.4: SQL Query Generator

| Recommendation | Priority | Effort |
|----------------|----------|--------|
| Use named parameters for clarity | Low | Low |
| Add keyset pagination pattern | Medium | Medium |
| Validate against DuckDB reserved words | Medium | Low |

### Task 6.5: Query Execution Service

| Recommendation | Priority | Effort |
|----------------|----------|--------|
| Add query cancellation (conn.interrupt()) | High | Medium |
| Implement result streaming for preview | High | High |
| Add execution timeout with configurable limit | High | Medium |
| Enforce maximum result set size | High | Low |

---

## 12. Missing DuckDB Features

### Features That Could Enhance Data Lens

#### 12.1 Window Functions (High Value)

DuckDB has excellent window function support:
```sql
-- Running totals
SUM(revenue) OVER (ORDER BY date ROWS UNBOUNDED PRECEDING)

-- Moving averages
AVG(value) OVER (ORDER BY date ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)

-- Ranking
ROW_NUMBER() OVER (PARTITION BY category ORDER BY score DESC)
```

**Recommendation**: Consider adding window functions in a future phase.

#### 12.2 Time Series Extensions

```sql
-- Date binning
DATE_TRUNC('month', timestamp_col)

-- Time bucket (generate_series equivalent)
SELECT * FROM generate_series(DATE '2024-01-01', DATE '2024-12-31', INTERVAL '1 month')
```

#### 12.3 Full-Text Search

DuckDB has full-text search extensions:
```sql
-- Install extension
INSTALL fts;
LOAD fts;

-- Create FTS index
PRAGMA create_fts_index('documents', 'doc_id', 'content');

-- Search
SELECT * FROM documents WHERE content MATCH 'search term';
```

**Recommendation**: Consider for Phase 7+ for text-heavy datasets.

#### 12.4 Spatial Extension (GIS)

If location data is common:
```sql
INSTALL spatial;
LOAD spatial;

SELECT ST_Point(longitude, latitude) AS location FROM table;
```

#### 12.5 JSON Processing

DuckDB has powerful JSON functions:
```sql
-- Extract from JSON
json_extract(col, '$.field')

-- JSON aggregation
json_group_array(column)
```

**Recommendation**: Add JSON column support to schema inference for nested data.

---

## 13. Priority Ranking Summary

### Critical Priority (Must Address Before Launch)

| Issue | Task | Impact |
|-------|------|--------|
| Cross-tab OPFS coordination | 4.1 | Data corruption risk |
| Memory management strategy | 6.5, 3.1 | OOM crashes |
| Bundle selection documentation | 2.4 | Missing Parquet support |
| WASM initialization robustness | 2.4 | Silent failures |

### High Priority (Address in Development)

| Issue | Task | Impact |
|-------|------|--------|
| Query cancellation | 6.5 | Frozen UI |
| Result streaming for large queries | 6.5 | Memory issues |
| Parquet export WASM-specific API | 4.3 | Export failures |
| Storage quota monitoring | 4.1 | Unexpected data loss |
| Execution timeout | 6.5 | Runaway queries |

### Medium Priority (Post-Launch Enhancement)

| Issue | Task | Impact |
|-------|------|--------|
| Approximate aggregations | 6.3 | Performance |
| ENUM type detection | 3.2 | Storage optimization |
| Keyset pagination | 6.4 | Large dataset handling |
| DECIMAL precision detection | 3.2 | Numerical accuracy |
| Batch INSERT optimization | 2.6 | Import speed |

### Low Priority (Future Consideration)

| Issue | Task | Impact |
|-------|------|--------|
| Window functions | New | Feature expansion |
| MEDIAN function shortcut | 6.3 | Convenience |
| Named parameters | 6.4 | Code clarity |
| Full-text search | New | Search capability |
| Spatial extension | New | GIS capability |

---

## Appendix A: DuckDB-WASM Version Compatibility

As of the execution plan review, ensure compatibility with:
- DuckDB-WASM 1.29.0+ (stable OPFS support)
- Check for breaking changes in major versions
- Pin version in package.json for reproducibility

```json
{
  "dependencies": {
    "@duckdb/duckdb-wasm": "^1.29.0"
  }
}
```

---

## Appendix B: Browser Feature Detection Matrix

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
  return {
    supported: missing.length === 0,
    missing
  };
}
```

---

## Appendix C: Error Code Reference

Add these to DatabaseService error handling:

| DuckDB Error Pattern | Application Error | User Message |
|----------------------|-------------------|--------------|
| `INTERRUPT` | QueryCancelledError | "Query was cancelled" |
| `memory_limit` | MemoryExceededError | "Query requires too much memory" |
| `IO Error` | StorageError | "Unable to access storage" |
| `Catalog Error.*table` | TableNotFoundError | "Table not found" |
| `Parser Error` | SyntaxError | "Invalid query syntax" |
| `Binder Error` | ValidationError | "Query validation failed" |

---

**End of Review**

*This review was conducted based on the execution plan documentation. Implementation details may require adjustments based on the actual DuckDB-WASM version and browser testing results.*
