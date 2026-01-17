# Task 6.4: SQL Query Generator

## Summary

Implement a service that transforms Query domain objects into valid DuckDB SQL strings.

## Type

`infrastructure`

## Priority

**Critical** - Required to execute queries

## Description

Create a SQL generator that takes a Query entity and produces a valid SQL string. The generator must handle all query components (SELECT, FROM, JOIN, WHERE, GROUP BY, ORDER BY, LIMIT) and protect against SQL injection.

### Security Requirements

- **No string interpolation** for user values
- Use parameterized queries where possible
- Validate and escape identifiers (table/column names)
- Whitelist allowed operations

### Branded SafeIdentifier Types

Use branded types to enforce that only validated identifiers can be used in SQL generation:

```typescript
// src/domain/shared/safe-identifier.ts
declare const SafeIdentifierBrand: unique symbol;
export type SafeIdentifier = string & { readonly [SafeIdentifierBrand]: never };

// Validation regex: starts with letter, contains only letters, numbers, underscores
const IDENTIFIER_PATTERN = /^[a-zA-Z][a-zA-Z0-9_]*$/;

export function createSafeIdentifier(value: string): SafeIdentifier {
  if (!IDENTIFIER_PATTERN.test(value)) {
    throw new InvalidIdentifierError(value);
  }
  return value as SafeIdentifier;
}

// Use in SQL generator - only accepts SafeIdentifier
function escapeIdentifier(identifier: SafeIdentifier): string {
  return `"${identifier}"`;
}
```

This compile-time safety ensures raw strings cannot be accidentally interpolated into SQL.

## Acceptance Criteria

- [ ] `SqlGenerator` interface in `src/application/ports/`:
  - `generate(query: Query): SqlGenerationResult`
- [ ] `SqlGenerationResult` type:
  - `sql: string` - the generated SQL
  - `parameters: unknown[]` - parameterized values
  - `warnings: string[]` - non-fatal issues
- [ ] `DuckDBSqlGenerator` implementation in `src/infrastructure/query/`:
  - Implements `SqlGenerator` interface
  - Generates valid DuckDB SQL
- [ ] SELECT clause generation:
  - Group by columns included
  - Aggregations with proper syntax
  - Column aliases
  - Handle `SELECT *` when no specific selection
- [ ] FROM clause generation:
  - Source table with optional alias
  - Proper identifier escaping
- [ ] JOIN clause generation:
  - Convert relationship to JOIN syntax
  - Support INNER, LEFT, RIGHT joins
  - Multiple joins supported
- [ ] WHERE clause generation:
  - All filter operators converted correctly
  - Proper parameterization of values
  - AND/OR logical operators
  - NULL handling (IS NULL, IS NOT NULL)
- [ ] GROUP BY clause generation:
  - Multiple columns supported
  - Order matches SELECT
- [ ] ORDER BY clause generation:
  - Column references and aliases
  - ASC/DESC direction
- [ ] LIMIT clause generation:
  - Numeric limit value
- [ ] Identifier escaping:
  - Double quotes for identifiers
  - Handle reserved words
  - Validate identifier patterns
- [ ] Branded SafeIdentifier types:
  - `SafeIdentifier` branded type for validated identifiers
  - `createSafeIdentifier(value: string)` validation function
  - SQL generator only accepts `SafeIdentifier` types (not raw strings)
  - Compile-time enforcement prevents SQL injection
  - `InvalidIdentifierError` for validation failures
- [ ] Unit tests for:
  - Each clause type
  - Complex queries with all features
  - Edge cases (empty filters, null values)
  - SQL injection prevention

## SQL Generation Examples

### Simple Select

```typescript
// Query
{
  sourceTable: { tableId: "...", name: "customers" },
  selectedColumns: [
    { column: { columnName: "name" } },
    { column: { columnName: "country" } }
  ]
}

// Generated SQL
SELECT "name", "country"
FROM "customers"
```

### Aggregation with Group By

```typescript
// Query
{
  sourceTable: { tableId: "...", name: "customers" },
  selectedColumns: [
    { column: { columnName: "country" } }
  ],
  aggregations: [
    { function: "AVG", column: { columnName: "mrr" }, alias: "avg_mrr" }
  ],
  groupBy: [
    { columnName: "country" }
  ]
}

// Generated SQL
SELECT "country", AVG("mrr") AS "avg_mrr"
FROM "customers"
GROUP BY "country"
```

### Filters with Parameters

```typescript
// Query
{
  sourceTable: { tableId: "...", name: "customers" },
  filters: [
    { column: { columnName: "mrr" }, operator: "GREATER_THAN", value: 1000 },
    { column: { columnName: "country" }, operator: "IN", value: ["USA", "UK"] }
  ]
}

// Generated SQL
SELECT *
FROM "customers"
WHERE "mrr" > $1
  AND "country" IN ($2, $3)

// Parameters: [1000, "USA", "UK"]
```

### Join

```typescript
// Query
{
  sourceTable: { tableId: "...", name: "orders", alias: "o" },
  joins: [
    {
      targetTable: { name: "customers", alias: "c" },
      joinType: "LEFT",
      // from relationship: orders.customerId = customers.customerId
    }
  ],
  selectedColumns: [
    { column: { tableAlias: "o", columnName: "orderId" } },
    { column: { tableAlias: "c", columnName: "name" }, alias: "customer_name" }
  ]
}

// Generated SQL
SELECT "o"."orderId", "c"."name" AS "customer_name"
FROM "orders" AS "o"
LEFT JOIN "customers" AS "c" ON "o"."customerId" = "c"."customerId"
```

### Percentile

```typescript
// Query with P95
{
  sourceTable: { name: "activities" },
  aggregations: [
    { function: "PERCENTILE_95", column: { columnName: "score" }, alias: "p95_score" }
  ],
  groupBy: [
    { columnName: "activityType" }
  ]
}

// Generated SQL
SELECT
  "activityType",
  PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY "score") AS "p95_score"
FROM "activities"
GROUP BY "activityType"
```

## SQL Injection Prevention

| Risk | Mitigation |
|------|------------|
| User values | Parameterized queries |
| Identifiers | Validation + quoting |
| Operators | Whitelist only |
| Functions | Whitelist only |

## DuckDB-Specific Patterns

### Named Parameters (Optional)

DuckDB supports named parameters for improved clarity:

```typescript
// Positional placeholders (current)
const sql = 'SELECT * FROM t WHERE col = $1';
const result = await stmt.query(1000);

// Named parameters (alternative)
const sql = 'SELECT * FROM t WHERE col = $name';
const result = await stmt.query({ name: 'value' });
```

### Keyset Pagination (Recommended for Large Results)

For better performance with large result sets, use keyset pagination instead of OFFSET:

```sql
-- Standard LIMIT/OFFSET (slow for large offsets)
SELECT * FROM table LIMIT 100 OFFSET 10000;

-- Keyset pagination (fast, consistent)
SELECT * FROM table WHERE id > $last_id ORDER BY id LIMIT 100;
```

```typescript
interface KeysetPaginationOptions {
  lastId?: string | number;
  limit: number;
  orderColumn: string;
}

function generateKeysetPagination(options: KeysetPaginationOptions): string {
  if (options.lastId) {
    return `WHERE "${options.orderColumn}" > $1 ORDER BY "${options.orderColumn}" LIMIT ${options.limit}`;
  }
  return `ORDER BY "${options.orderColumn}" LIMIT ${options.limit}`;
}
```

### Type Casting

Use explicit CAST() for type conversions in generated SQL:

```sql
-- Preferred: explicit CAST
CAST(column AS INTEGER)

-- Also valid but less clear
column::INTEGER
```

## Out of Scope

- Subqueries
- UNION/INTERSECT
- Common Table Expressions (CTEs)
- Window functions

## Dependencies

- Task 6.1 (Query Domain Model)
- Task 6.2 (Filter Value Objects)
- Task 6.3 (Aggregation Value Objects)

## Labels

`phase-6`, `infrastructure`, `sql`, `critical`
