# Task 6.3: Aggregation Value Objects

## Summary

Define the Aggregation value object and aggregate function types for analytical operations.

## Type

`domain`

## Priority

**Critical** - Required for analytical queries

## Description

Create the Aggregation value object that represents an aggregate operation (SUM, AVG, COUNT, percentiles, etc.) in a query. Aggregations transform multiple rows into single values.

## Acceptance Criteria

- [ ] `Aggregation` value object in `src/domain/query/value-objects/`:
  - `id: string` (unique within query)
  - `function: AggregateFunction`
  - `column: ColumnReference | null` (null for COUNT(*))
  - `alias: string` (required for result identification)
  - `options: AggregationOptions | null`
- [ ] `AggregateFunction` enum:
  - `COUNT`
  - `COUNT_DISTINCT`
  - `APPROX_COUNT_DISTINCT` (for large datasets, ~1% error)
  - `SUM`
  - `AVG`
  - `MIN`
  - `MAX`
  - `MEDIAN` (uses DuckDB's MEDIAN() function)
  - `PERCENTILE_50`
  - `PERCENTILE_75`
  - `PERCENTILE_90`
  - `PERCENTILE_95`
  - `PERCENTILE_99`
  - `APPROX_PERCENTILE_95` (for large datasets)
  - `STDDEV` (standard deviation)
  - `VARIANCE`
- [ ] `AggregationOptions` type:
  - `percentile?: number` (custom percentile value)
  - `distinct?: boolean` (for COUNT DISTINCT alternative)
- [ ] Factory method `Aggregation.create(props)`:
  - Validates function/column compatibility
  - Generates unique alias if not provided
  - Validates alias is SQL-safe
- [ ] Function metadata:
  - `AggregateFunction.getLabel(fn): string` - display name
  - `AggregateFunction.requiresColumn(fn): boolean`
  - `AggregateFunction.requiresNumeric(fn): boolean`
  - `AggregateFunction.toSQL(fn, columnRef, options): string`
- [ ] Compatibility rules:
  - COUNT: Any column or none (COUNT(*))
  - COUNT_DISTINCT: Any column required
  - SUM, AVG, STDDEV, VARIANCE: Numeric columns only
  - MIN, MAX: Any orderable type
  - Percentiles: Numeric columns only
- [ ] Alias generation:
  - Auto-generate from function + column name
  - e.g., `AVG(mrr)` → `avg_mrr`
  - e.g., `COUNT(*)` → `count_all`
- [ ] Unit tests for:
  - All aggregate functions
  - Compatibility checking
  - Alias generation
  - SQL generation helpers

## Aggregate Functions Detail

| Function | SQL | Requires Column | Numeric Only |
|----------|-----|-----------------|--------------|
| COUNT | COUNT(*) or COUNT(col) | No | No |
| COUNT_DISTINCT | COUNT(DISTINCT col) | Yes | No |
| SUM | SUM(col) | Yes | Yes |
| AVG | AVG(col) | Yes | Yes |
| MIN | MIN(col) | Yes | No (orderable) |
| MAX | MAX(col) | Yes | No (orderable) |
| PERCENTILE_50 | PERCENTILE_CONT(0.50) | Yes | Yes |
| PERCENTILE_75 | PERCENTILE_CONT(0.75) | Yes | Yes |
| PERCENTILE_90 | PERCENTILE_CONT(0.90) | Yes | Yes |
| PERCENTILE_95 | PERCENTILE_CONT(0.95) | Yes | Yes |
| PERCENTILE_99 | PERCENTILE_CONT(0.99) | Yes | Yes |
| STDDEV | STDDEV(col) | Yes | Yes |
| VARIANCE | VARIANCE(col) | Yes | Yes |

## DuckDB Percentile Syntax

DuckDB uses `PERCENTILE_CONT` for percentiles. Alternative simpler syntax also available:

```sql
-- Standard SQL syntax
SELECT
  PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY score) AS p95_score
FROM table
GROUP BY category

-- DuckDB simpler syntax (preferred for SQL generation)
SELECT QUANTILE_CONT(score, 0.95) AS p95_score
FROM table
GROUP BY category

-- Multiple quantiles at once
SELECT QUANTILE_CONT(score, [0.25, 0.5, 0.75, 0.95]) AS quartiles
FROM table

-- MEDIAN shortcut (clearer than PERCENTILE_50)
SELECT MEDIAN(score) FROM table;  -- Same as QUANTILE_CONT(score, 0.5)
```

### Approximate Aggregations for Large Datasets

For datasets > 1M rows, offer approximate variants for better performance:

```sql
-- Exact (slower on large data)
SELECT COUNT(DISTINCT user_id) FROM events;

-- Approximate (~1% error, much faster)
SELECT APPROX_COUNT_DISTINCT(user_id) FROM events;

-- Approximate quantile using T-Digest
SELECT APPROX_QUANTILE(score, 0.95) FROM large_table;
```

**Recommendation**: Add approximate variants to AggregateFunction enum:
- `APPROX_COUNT_DISTINCT`
- `APPROX_PERCENTILE_*`

## Aggregation Examples

```typescript
// Count all rows
{
  function: "COUNT",
  column: null,
  alias: "total_count"
}

// Average MRR
{
  function: "AVG",
  column: { tableId: "...", columnName: "mrr" },
  alias: "avg_mrr"
}

// 95th percentile score
{
  function: "PERCENTILE_95",
  column: { tableId: "...", columnName: "score" },
  alias: "p95_score"
}

// Count distinct countries
{
  function: "COUNT_DISTINCT",
  column: { tableId: "...", columnName: "country" },
  alias: "unique_countries"
}
```

## UI Friendly Names

| Function | Display Name |
|----------|--------------|
| COUNT | Count |
| COUNT_DISTINCT | Count Distinct |
| SUM | Sum |
| AVG | Average |
| MIN | Minimum |
| MAX | Maximum |
| PERCENTILE_50 | Median (P50) |
| PERCENTILE_75 | P75 |
| PERCENTILE_90 | P90 |
| PERCENTILE_95 | P95 |
| PERCENTILE_99 | P99 |
| STDDEV | Std Deviation |
| VARIANCE | Variance |

## Out of Scope

- Custom SQL expressions
- Window functions
- Running totals/moving averages

## Dependencies

- Task 6.1 (Query Domain Model - ColumnReference)

## Labels

`phase-6`, `domain`, `value-object`, `critical`
