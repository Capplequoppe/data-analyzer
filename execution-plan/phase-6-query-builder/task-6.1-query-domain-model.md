# Task 6.1: Query Domain Model

## Summary

Define the core Query entity and supporting types that represent analytical queries in the domain model.

## Type

`domain`

## Priority

**Critical** - Foundation for all query functionality

## Description

Create the Query entity that encapsulates all the information needed to execute an analytical query. The Query is an aggregate that contains filters, aggregations, groupings, and join specifications.

## Acceptance Criteria

- [ ] `Query` entity in `src/domain/query/entities/`:
  - `id: QueryId`
  - `name: string`
  - `description: string | null`
  - `sourceTable: TableReference`
  - `joins: Join[]`
  - `selectedColumns: ColumnSelection[]`
  - `filters: Filter[]`
  - `aggregations: Aggregation[]`
  - `groupBy: ColumnReference[]`
  - `orderBy: OrderBy[]`
  - `limit: number | null`
  - `createdAt: Date`
  - `updatedAt: Date`
- [ ] `QueryId` extends base Identifier
- [ ] `TableReference` value object:
  - `tableId: TableId`
  - `alias: string | null` (for SQL generation)
- [ ] `ColumnReference` value object:
  - `tableId: TableId`
  - `tableAlias: string | null`
  - `columnName: string`
  - `toQualifiedName(): string` (e.g., "customers.country")
- [ ] `ColumnSelection` value object:
  - `column: ColumnReference`
  - `alias: string | null`
- [ ] `OrderBy` value object:
  - `column: ColumnReference | string` (column or aggregation alias)
  - `direction: 'ASC' | 'DESC'`
- [ ] `Join` value object:
  - `relationshipId: RelationshipId`
  - `joinType: JoinType`
  - `targetTable: TableReference`
- [ ] `JoinType` enum:
  - `INNER`
  - `LEFT`
  - `RIGHT`
- [ ] Factory methods:
  - `Query.create(props)` - validates and creates new query
  - `Query.reconstitute(props)` - hydrates from persistence
- [ ] Query manipulation methods:
  - `addFilter(filter: Filter): Query`
  - `removeFilter(filterId: string): Query`
  - `addAggregation(agg: Aggregation): Query`
  - `removeAggregation(aggId: string): Query`
  - `addJoin(join: Join): Query`
  - `setGroupBy(columns: ColumnReference[]): Query`
  - `setOrderBy(orderBy: OrderBy[]): Query`
  - `setLimit(limit: number | null): Query`
- [ ] Validation rules:
  - Source table required
  - Aggregations require group by (unless COUNT(*))
  - Group by columns must be selected
  - Order by references must be valid
  - Limit must be positive
- [ ] Unit tests for entity and all value objects

## Domain Model Diagram

```
Query (Aggregate Root)
├── id: QueryId
├── name: string
├── sourceTable: TableReference
│   ├── tableId
│   └── alias
├── joins[]: Join
│   ├── relationshipId
│   ├── joinType
│   └── targetTable: TableReference
├── selectedColumns[]: ColumnSelection
│   ├── column: ColumnReference
│   │   ├── tableId
│   │   ├── tableAlias
│   │   └── columnName
│   └── alias
├── filters[]: Filter (Task 6.2)
├── aggregations[]: Aggregation (Task 6.3)
├── groupBy[]: ColumnReference
├── orderBy[]: OrderBy
│   ├── column
│   └── direction
└── limit: number | null
```

## Query Example

```typescript
// Conceptual query structure
{
  id: "query-123",
  name: "MRR by Country",
  sourceTable: { tableId: "customers-table", alias: "c" },
  joins: [],
  selectedColumns: [
    { column: { tableId: "...", columnName: "country" }, alias: null }
  ],
  filters: [
    { column: {...}, operator: "GREATER_THAN", value: 1000 }
  ],
  aggregations: [
    { function: "AVG", column: {...}, alias: "avg_mrr" }
  ],
  groupBy: [
    { tableId: "...", columnName: "country" }
  ],
  orderBy: [
    { column: "avg_mrr", direction: "DESC" }
  ],
  limit: 100
}
```

## Out of Scope

- Filter implementation (Task 6.2)
- Aggregation implementation (Task 6.3)
- SQL generation (Task 6.4)
- Subqueries

## Dependencies

- Task 2.1 (Base Domain Primitives)
- Task 5.1 (Relationship Domain - for Join references)

## Labels

`phase-6`, `domain`, `entity`, `critical`
