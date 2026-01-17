# Phase 6: Query Builder

## Overview

This phase implements the visual query builder—the core feature that enables users to create analytical queries without writing SQL. Users can select tables, filter data, apply aggregations, group results, and join tables through an intuitive interface.

## Goals

- Design a domain model for queries (filters, aggregations, groupings)
- Build a visual query builder UI
- Implement SQL generation from query definitions
- Support common aggregations (SUM, AVG, COUNT, MIN, MAX, percentiles)
- Enable JOINs using defined relationships
- Create a query result preview

## Context

The query builder transforms user intent into SQL that DuckDB executes. It must be:
- **Intuitive**: Non-technical users can build queries
- **Powerful**: Support complex analytical operations
- **Safe**: Generate valid, efficient SQL
- **Flexible**: Support various chart types downstream

### Query Components

```
SELECT
    [grouping columns],           ← Group By
    [aggregations]                ← Aggregations
FROM table                        ← Source Table
    JOIN other_table ON ...       ← Joins
WHERE [conditions]                ← Filters
GROUP BY [grouping columns]       ← Group By
ORDER BY [column] [direction]     ← Sorting
LIMIT [n]                         ← Limit
```

## Prerequisites

- Phase 2 completed (DuckDB integration)
- Phase 5 completed (relationships for JOINs)

## Tasks

| Task | Title | Priority |
|------|-------|----------|
| [6.1](./task-6.1-query-domain-model.md) | Query Domain Model | Critical |
| [6.2](./task-6.2-filter-value-objects.md) | Filter Value Objects | Critical |
| [6.3](./task-6.3-aggregation-value-objects.md) | Aggregation Value Objects | Critical |
| [6.4](./task-6.4-sql-generator.md) | SQL Query Generator | Critical |
| [6.5](./task-6.5-query-execution-service.md) | Query Execution Service | High |
| [6.6](./task-6.6-table-column-selector.md) | Table & Column Selector UI | High |
| [6.7](./task-6.7-filter-builder-ui.md) | Filter Builder UI | High |
| [6.8](./task-6.8-aggregation-builder-ui.md) | Aggregation Builder UI | High |
| [6.9](./task-6.9-query-builder-page.md) | Query Builder Page Integration | High |
| [6.10](./task-6.10-saved-queries.md) | Saved Queries | Medium |

## Completion Criteria

Phase 6 is complete when:

- [ ] User can select a source table for query
- [ ] User can add filters with various operators (=, !=, <, >, LIKE, IN, etc.)
- [ ] User can select columns to include
- [ ] User can add aggregations (SUM, AVG, COUNT, MIN, MAX, P50, P90, P95, P99)
- [ ] User can group by one or more columns
- [ ] User can join related tables using defined relationships
- [ ] Query results display in a preview table
- [ ] User can save and load queries
- [ ] Invalid queries show clear error messages
- [ ] Performance is acceptable for reasonable data sizes

## Domain Model

### Query Entity

```
Query (Entity)
├── id: QueryId
├── name: string
├── description: string | null
├── sourceTable: TableReference
├── joins: Join[]
├── columns: ColumnSelection[]
├── filters: Filter[]
├── aggregations: Aggregation[]
├── groupBy: ColumnReference[]
├── orderBy: OrderBy[]
├── limit: number | null
├── createdAt: Date
└── updatedAt: Date
```

### Supporting Value Objects

```
Filter (Value Object)
├── column: ColumnReference
├── operator: FilterOperator
└── value: FilterValue

Aggregation (Value Object)
├── function: AggregateFunction
├── column: ColumnReference | null
├── alias: string
└── options: AggregationOptions

ColumnReference (Value Object)
├── tableId: TableId
├── tableName: string
└── columnName: string

Join (Value Object)
├── relationshipId: RelationshipId
├── joinType: JoinType
└── targetTable: TableReference
```

## Supported Operations

### Filter Operators

| Operator | Description | SQL |
|----------|-------------|-----|
| EQUALS | Equal to | = |
| NOT_EQUALS | Not equal to | != |
| GREATER_THAN | Greater than | > |
| LESS_THAN | Less than | < |
| GREATER_OR_EQUAL | Greater or equal | >= |
| LESS_OR_EQUAL | Less or equal | <= |
| CONTAINS | Contains substring | LIKE '%x%' |
| STARTS_WITH | Starts with | LIKE 'x%' |
| ENDS_WITH | Ends with | LIKE '%x' |
| IN | In list | IN (...) |
| NOT_IN | Not in list | NOT IN (...) |
| IS_NULL | Is null | IS NULL |
| IS_NOT_NULL | Is not null | IS NOT NULL |
| BETWEEN | Between range | BETWEEN x AND y |

### Aggregate Functions

| Function | Description | SQL |
|----------|-------------|-----|
| COUNT | Count rows | COUNT(*) or COUNT(col) |
| COUNT_DISTINCT | Count unique values | COUNT(DISTINCT col) |
| SUM | Sum values | SUM(col) |
| AVG | Average | AVG(col) |
| MIN | Minimum | MIN(col) |
| MAX | Maximum | MAX(col) |
| PERCENTILE_50 | Median | PERCENTILE_CONT(0.50) |
| PERCENTILE_75 | 75th percentile | PERCENTILE_CONT(0.75) |
| PERCENTILE_90 | 90th percentile | PERCENTILE_CONT(0.90) |
| PERCENTILE_95 | 95th percentile | PERCENTILE_CONT(0.95) |
| PERCENTILE_99 | 99th percentile | PERCENTILE_CONT(0.99) |

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Query Builder UI                          │
│  ┌─────────────────┐ ┌─────────────┐ ┌─────────────────────────┐│
│  │ Table Selector  │ │   Filters   │ │     Aggregations        ││
│  └─────────────────┘ └─────────────┘ └─────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Query Domain Model                          │
│                    (Query entity + value objects)                │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                       SQL Generator                              │
│                   (Domain → SQL string)                          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   Query Execution Service                        │
│                      (SQL → Results)                             │
└─────────────────────────────────────────────────────────────────┘
```

## Notes for Implementers

- SQL injection prevention is critical in SQL generator
- Test with edge cases (empty filters, null values)
- Performance test with large result sets
- Consider query timeout/limits for safety
- Validate queries before execution
