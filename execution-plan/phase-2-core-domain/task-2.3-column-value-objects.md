# Task 2.3: Column Value Objects

## Summary

Implement the Column value object and associated DataType value object that represent table columns and their data types.

## Type

`feature`

## Priority

**Critical** - Required for table schema representation

## Description

Columns are value objects that describe the structure of data within a table. Each column has a name, data type, and optional metadata. Since columns don't have independent identity outside of their parent table, they are modeled as value objects.

### Supported Data Types

The system should support data types that map well to both CSV data and analytical operations:

| DataType | Description | Example Values |
|----------|-------------|----------------|
| TEXT | String/character data | "Hello", "Sales Rep" |
| INTEGER | Whole numbers | 42, -17, 0 |
| DECIMAL | Floating-point numbers | 3.14, -0.001, 100.00 |
| BOOLEAN | True/false values | true, false |
| DATE | Calendar dates | 2024-01-15 |
| TIMESTAMP | Date and time | 2024-01-15T10:30:00Z |

### Column Metadata

Each column can have optional metadata:
- `description` - Human-readable description of the column's purpose
- `nullable` - Whether the column allows null values
- `displayName` - User-friendly name for UI display (defaults to column name)

## Acceptance Criteria

- [ ] `DataType` enum/value object exists in `src/domain/data-management/value-objects/`
  - Defines all supported data types: TEXT, INTEGER, DECIMAL, BOOLEAN, DATE, TIMESTAMP
  - Has method `isNumeric(): boolean` - returns true for INTEGER, DECIMAL
  - Has method `isTemporal(): boolean` - returns true for DATE, TIMESTAMP
  - Has method `isCompatibleWith(other: DataType): boolean` - for schema evolution compatibility
  - **NOTE: NO DuckDB-specific methods** - Type mapping lives in infrastructure (see `DuckDBTypeMapper` in Task 2.6)
- [ ] `Column` value object has additional method:
  - `canAccept(value: unknown): boolean` - runtime value validation
- [ ] `ColumnName` value object exists
  - Validates name is non-empty
  - Validates name matches SQL-safe pattern
  - Case-insensitive equality (SQL convention)
- [ ] `Column` value object exists in `src/domain/data-management/value-objects/`
  - Has properties:
    - `name: ColumnName`
    - `dataType: DataType`
    - `nullable: boolean` (default: true)
    - `description: string | null`
    - `displayName: string` (default: name value)
  - Is immutable (all properties readonly)
  - Has `equals(other: Column): boolean` method
  - Has `withType(newType: DataType): Column` - returns new Column with changed type
  - Has `withDescription(description: string): Column` - returns new Column
  - Has `withDisplayName(displayName: string): Column` - returns new Column
- [ ] Static factory `Column.create(props)` validates and creates Column
- [ ] Validation errors are domain-specific:
  - `InvalidColumnNameError` - for invalid names
  - `InvalidDataTypeError` - for unsupported types
- [ ] Unit tests cover:
  - DataType classification methods
  - Column equality comparison
  - Column immutability (with* methods return new instances)
  - Validation edge cases
- [ ] All value objects extend base ValueObject class

## Domain Model

```
Column (Value Object)
├── name: ColumnName
├── dataType: DataType
├── nullable: boolean
├── description: string | null
└── displayName: string

ColumnName (Value Object)
└── value: string

DataType (Enum/Value Object)
├── TEXT
├── INTEGER
├── DECIMAL
├── BOOLEAN
├── DATE
└── TIMESTAMP
```

## Type Mapping Reference

**Note**: This mapping is implemented in `DuckDBTypeMapper` in the infrastructure layer (Task 2.6), NOT in the domain DataType value object. The domain should have NO knowledge of DuckDB specifics.

| DataType | DuckDB Type | JavaScript Type |
|----------|-------------|-----------------|
| TEXT | VARCHAR | string |
| INTEGER | BIGINT | number |
| DECIMAL | DOUBLE | number |
| BOOLEAN | BOOLEAN | boolean |
| DATE | DATE | Date |
| TIMESTAMP | TIMESTAMP | Date |

```typescript
// CORRECT: Infrastructure layer
// src/infrastructure/persistence/DuckDBTypeMapper.ts
class DuckDBTypeMapper {
  toDuckDBType(dataType: DataType): string
  fromDuckDBType(dbType: string): DataType
}

// WRONG: Do NOT put this in domain
// DataType.toDuckDBType()  // Violates Clean Architecture
```

## Out of Scope

- Complex types (arrays, JSON)
- Column constraints (unique, primary key) - may add in Phase 5
- Computed/calculated columns

## Dependencies

- Task 2.1 (Base Domain Primitives)

## Labels

`phase-2`, `domain`, `value-object`, `critical`
