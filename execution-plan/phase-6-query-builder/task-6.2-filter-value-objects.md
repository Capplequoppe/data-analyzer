# Task 6.2: Filter Value Objects

## Summary

Define the Filter value object and all associated types for query filtering operations.

## Type

`domain`

## Priority

**Critical** - Required for query filtering

## Description

Create the Filter value object that represents a condition to filter query results. Filters have a column reference, an operator, and a value (or values for multi-value operators).

## Acceptance Criteria

- [ ] `Filter` value object in `src/domain/query/value-objects/`:
  - `id: string` (unique within query, for UI tracking)
  - `column: ColumnReference`
  - `operator: FilterOperator`
  - `value: FilterValue`
  - `logicalOperator: LogicalOperator` (AND/OR for combining filters)
- [ ] `FilterOperator` enum:
  - `EQUALS`
  - `NOT_EQUALS`
  - `GREATER_THAN`
  - `LESS_THAN`
  - `GREATER_OR_EQUAL`
  - `LESS_OR_EQUAL`
  - `CONTAINS` (string contains)
  - `NOT_CONTAINS`
  - `STARTS_WITH`
  - `ENDS_WITH`
  - `IN` (value in list)
  - `NOT_IN`
  - `IS_NULL`
  - `IS_NOT_NULL`
  - `BETWEEN`
- [ ] `FilterValue` union type:
  - `SingleValue` (string | number | boolean | Date | null)
  - `ListValue` (array for IN/NOT_IN)
  - `RangeValue` ({ from, to } for BETWEEN)
- [ ] `LogicalOperator` enum:
  - `AND`
  - `OR`
- [ ] Factory method `Filter.create(props)`:
  - Validates operator matches value type
  - Generates unique ID if not provided
- [ ] Operator metadata:
  - `FilterOperator.getLabel(op): string` - display name
  - `FilterOperator.requiresValue(op): boolean`
  - `FilterOperator.isListOperator(op): boolean`
  - `FilterOperator.isRangeOperator(op): boolean`
  - `FilterOperator.compatibleWithType(op, dataType): boolean`
- [ ] Data type compatibility rules:
  - TEXT: All string operators, IN, NOT_IN, IS_NULL
  - INTEGER/DECIMAL: Comparison operators, BETWEEN, IN, IS_NULL
  - BOOLEAN: EQUALS, NOT_EQUALS, IS_NULL
  - DATE/TIMESTAMP: Comparison operators, BETWEEN, IS_NULL
- [ ] Filter validation:
  - Value type matches operator expectation
  - Column reference is valid
  - Range values are in correct order
- [ ] Unit tests for:
  - Filter creation with all operators
  - Operator compatibility checking
  - Value type validation

## Filter Operators Detail

| Operator | SQL | Value Type | Compatible Types |
|----------|-----|------------|------------------|
| EQUALS | = | Single | All |
| NOT_EQUALS | != | Single | All |
| GREATER_THAN | > | Single | Numeric, Date |
| LESS_THAN | < | Single | Numeric, Date |
| GREATER_OR_EQUAL | >= | Single | Numeric, Date |
| LESS_OR_EQUAL | <= | Single | Numeric, Date |
| CONTAINS | LIKE '%?%' | Single | Text |
| NOT_CONTAINS | NOT LIKE '%?%' | Single | Text |
| STARTS_WITH | LIKE '?%' | Single | Text |
| ENDS_WITH | LIKE '%?' | Single | Text |
| IN | IN (?, ?, ?) | List | All |
| NOT_IN | NOT IN (...) | List | All |
| IS_NULL | IS NULL | None | All |
| IS_NOT_NULL | IS NOT NULL | None | All |
| BETWEEN | BETWEEN ? AND ? | Range | Numeric, Date |

## Value Types

```typescript
// Conceptual type definitions
type SingleValue = string | number | boolean | Date | null

type ListValue = SingleValue[]

type RangeValue = {
  from: SingleValue
  to: SingleValue
}

type FilterValue =
  | { type: 'single'; value: SingleValue }
  | { type: 'list'; values: ListValue }
  | { type: 'range'; from: SingleValue; to: SingleValue }
```

## Filter Examples

```typescript
// MRR greater than 1000
{
  column: { tableId: "...", columnName: "mrr" },
  operator: "GREATER_THAN",
  value: { type: "single", value: 1000 }
}

// Country in list
{
  column: { tableId: "...", columnName: "country" },
  operator: "IN",
  value: { type: "list", values: ["USA", "Germany", "UK"] }
}

// Created date between
{
  column: { tableId: "...", columnName: "createdAt" },
  operator: "BETWEEN",
  value: { type: "range", from: "2024-01-01", to: "2024-12-31" }
}

// Name contains "Corp"
{
  column: { tableId: "...", columnName: "name" },
  operator: "CONTAINS",
  value: { type: "single", value: "Corp" }
}
```

## Out of Scope

- Nested filter groups (complex AND/OR trees)
- Subquery filters
- Filter on aggregation results (HAVING)

## Dependencies

- Task 6.1 (Query Domain Model - ColumnReference)

## Labels

`phase-6`, `domain`, `value-object`, `critical`
