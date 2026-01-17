# Task 6.5: Query Execution Service

## Summary

Create an application service that executes queries and returns structured results.

## Type

`application`

## Priority

**High** - Required to run queries

## Description

The Query Execution Service orchestrates the query workflow: validating the query, generating SQL, executing it against DuckDB, and returning formatted results. It also handles errors and provides execution metadata.

## Acceptance Criteria

- [ ] `QueryExecutionService` in `src/application/services/`:
  - `execute(query: Query): Promise<QueryResult>`
  - `preview(query: Query, limit?: number): Promise<QueryResult>` (quick preview)
  - `validate(query: Query): Promise<ValidationResult>`
  - `explain(query: Query): Promise<ExplainResult>` (optional: query plan)
- [ ] `QueryResult` type:
  - `columns: ResultColumn[]`
  - `rows: Record<string, unknown>[]`
  - `rowCount: number`
  - `truncated: boolean` (if limit applied)
  - `executionTime: number` (milliseconds)
  - `sql: string` (generated SQL for debugging)
- [ ] `ResultColumn` type:
  - `name: string`
  - `alias: string | null`
  - `dataType: DataType`
  - `isAggregation: boolean`
- [ ] `ValidationResult` type:
  - `valid: boolean`
  - `errors: ValidationError[]`
  - `warnings: string[]`
- [ ] `ValidationError` type:
  - `field: string` (what's wrong)
  - `message: string`
  - `severity: 'error' | 'warning'`
- [ ] Query validation:
  - Source table exists
  - All referenced columns exist
  - Filter values are valid for column types
  - Aggregations are valid for column types
  - Join relationships exist and are valid
  - Group by is present when aggregations exist
- [ ] Execution flow:
  1. Validate query
  2. Generate SQL
  3. Execute against DuckDB
  4. Transform results
  5. Return QueryResult
- [ ] Error handling:
  - Invalid query → ValidationError
  - SQL syntax error → QueryExecutionError
  - Database error → QueryExecutionError
  - Timeout → TimeoutError
- [ ] Performance safeguards:
  - Default execution timeout (configurable, default 30s)
  - Maximum result rows limit (default 10,000 for preview)
  - Memory usage awareness
- [ ] Query cancellation support:
  ```typescript
  // DuckDB-WASM supports query interruption
  async execute(query: Query, options?: { signal?: AbortSignal }): Promise<QueryResult> {
    const queryPromise = conn.query(sql);

    if (options?.signal) {
      options.signal.addEventListener('abort', () => {
        conn.interrupt();
      });
    }

    try {
      return await queryPromise;
    } catch (e) {
      if (e.message.includes('INTERRUPT')) {
        throw new QueryCancelledError('Query was cancelled');
      }
      throw e;
    }
  }
  ```
- [ ] Result streaming for large queries:
  ```typescript
  // Use streaming to avoid memory issues with large results
  async *streamResults(query: Query): AsyncGenerator<RecordBatch> {
    const stream = await conn.stream(sql);
    for await (const batch of stream) {
      yield batch; // Arrow RecordBatch
    }
  }
  ```
- [ ] Execution timeout with user feedback:
  ```typescript
  const QUERY_TIMEOUT_MS = 30000;

  const result = await Promise.race([
    conn.query(sql),
    new Promise<never>((_, reject) =>
      setTimeout(() => {
        conn.interrupt();
        reject(new TimeoutError('Query exceeded 30 second limit'));
      }, QUERY_TIMEOUT_MS)
    )
  ]);
  ```
- [ ] Logging:
  - Log executed SQL (dev mode)
  - Log execution time
  - Log errors
- [ ] Unit tests for:
  - Validation logic
  - Result transformation
  - Error handling

## Execution Flow

```
execute(query)
    │
    ▼
validate(query)
    │
    ├── Invalid → Return ValidationError
    │
    └── Valid
          │
          ▼
    SqlGenerator.generate(query)
          │
          ▼
    DatabaseService.query(sql, params)
          │
          ├── Success → Transform results
          │               │
          │               ▼
          │         Return QueryResult
          │
          └── Error → Return QueryExecutionError
```

## Result Transformation

Raw DuckDB results need transformation:
- Map column names to aliases
- Convert DuckDB types to JavaScript types
- Handle null values
- Add metadata (column info, types)

## Validation Rules

| Rule | Error |
|------|-------|
| Source table doesn't exist | "Table '{name}' not found" |
| Column doesn't exist | "Column '{name}' not found in '{table}'" |
| Invalid filter value type | "Filter value type mismatch for '{column}'" |
| Aggregation on non-numeric | "Cannot use {fn} on non-numeric column '{column}'" |
| Missing group by | "Aggregations require GROUP BY clause" |
| Relationship doesn't exist | "Relationship not found for join" |

## Preview Mode

Preview should be fast for UI responsiveness:
- Add implicit `LIMIT 100` (configurable)
- Skip expensive validations if needed
- May use query sampling for large tables

## Out of Scope

- Query caching
- Query history tracking
- Distributed execution

## Dependencies

- Task 6.4 (SQL Generator)
- Task 2.4 (DuckDB Integration)

## Labels

`phase-6`, `application`, `execution`, `high-priority`
