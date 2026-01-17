# Task 5.1: Relationship Domain Model

## Summary

Define the domain model for relationships (foreign keys) between tables, including entities, value objects, and validation rules.

## Type

`domain`

## Priority

**Critical** - Foundation for all relationship features

## Description

Create the domain model that represents relationships between tables. A relationship connects a column in one table (source) to a column in another table (target), expressing that values in the source column reference values in the target column.

### Relationship Semantics

- **Source**: The table containing the foreign key (e.g., orders.customerId)
- **Target**: The table being referenced (e.g., customers.customerId)
- **Cardinality**: How many source rows can match one target row

## Acceptance Criteria

- [ ] `Relationship` entity in `src/domain/data-management/entities/`:
  - `id: RelationshipId`
  - `name: string | null` (optional descriptive name)
  - `sourceTableId: TableId`
  - `sourceColumnName: ColumnName`
  - `targetTableId: TableId`
  - `targetColumnName: ColumnName`
  - `type: RelationshipType`
  - `createdAt: Date`
- [ ] `RelationshipId` extends base Identifier
- [ ] `RelationshipType` enum/value object:
  - `ONE_TO_ONE`
  - `ONE_TO_MANY`
  - `MANY_TO_ONE` (inverse of ONE_TO_MANY)
- [ ] Factory method `Relationship.create(props)`:
  - Validates source and target are different tables
  - Validates column names are non-empty
  - Sets type to ONE_TO_MANY by default
- [ ] Factory method `Relationship.reconstitute(props)` for hydration
- [ ] Business rules enforced:
  - Source and target tables must be different
  - Source and target columns must be specified
  - Relationship type must be valid
- [ ] Domain errors:
  - `SelfReferentialRelationshipError` (source = target table)
  - `InvalidRelationshipTypeError`
- [ ] Relationship comparison:
  - Two relationships are "equivalent" if they connect the same columns
  - `isEquivalentTo(other: Relationship): boolean`
- [ ] Utility methods:
  - `describes(tableId: TableId): boolean` - true if relationship involves table
  - `getOtherTableId(tableId: TableId): TableId` - get the table on other side
  - `isSource(tableId: TableId): boolean`
  - `isTarget(tableId: TableId): boolean`
- [ ] Unit tests cover:
  - Creation with valid props
  - Validation failures
  - Equivalence checking
  - Utility methods

## Domain Model

```
Relationship (Entity)
├── id: RelationshipId
├── name: string | null
├── sourceTableId: TableId
├── sourceColumnName: ColumnName
├── targetTableId: TableId
├── targetColumnName: ColumnName
├── type: RelationshipType
└── createdAt: Date

RelationshipType (Enum)
├── ONE_TO_ONE
├── ONE_TO_MANY
└── MANY_TO_ONE
```

## Relationship Direction

```
Source Table                    Target Table
┌───────────────┐              ┌───────────────┐
│ orders        │              │ customers     │
├───────────────┤              ├───────────────┤
│ orderId       │              │ customerId    │◄──┐
│ customerId    │──────────────┤ name          │   │
│ amount        │              │ email         │   │
└───────────────┘              └───────────────┘   │
      │                                            │
      │    "orders.customerId references           │
      └────  customers.customerId"  ───────────────┘
```

## Validation Rules

| Rule | Error |
|------|-------|
| sourceTableId ≠ targetTableId | SelfReferentialRelationshipError |
| sourceColumnName not empty | InvalidColumnNameError |
| targetColumnName not empty | InvalidColumnNameError |
| type is valid enum value | InvalidRelationshipTypeError |

## Out of Scope

- Relationship persistence (Task 5.2)
- Validation against actual table schemas (application layer)
- Cascading operations
- Composite foreign keys (multiple columns)

## Dependencies

- Task 2.1 (Base Domain Primitives)
- Task 2.2 (Table Entity - for TableId)

## Labels

`phase-5`, `domain`, `entity`, `critical`
