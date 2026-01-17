# Task 2.1: Base Domain Primitives

## Summary

Implement the foundational base classes for Entities and Value Objects that all domain objects will extend.

## Type

`architecture`

## Priority

**Critical** - All domain models depend on these primitives

## Description

Create the base abstractions that enforce DDD patterns across all domain objects. These primitives ensure consistent behavior for identity management, equality comparison, and immutability.

### Entity Base Class

Entities have identity that persists over time. Two entities with the same ID are considered equal, regardless of their other properties.

Responsibilities:
- Unique identifier (UUID)
- Equality based on ID
- Creation/update timestamps (optional, for audit)

### Value Object Base Class

Value Objects have no identity. They are compared by their structural equality (all properties must match).

Responsibilities:
- Immutability enforcement
- Structural equality comparison
- Hash code generation for use in collections

### Identifier Value Object

A specialized value object for entity identifiers that wraps UUID generation and validation.

### Branded Types for Type Safety

Use TypeScript branded types (also called nominal types) to prevent ID type confusion. This ensures compile-time safety when passing IDs between functions.

```typescript
// Branded type pattern
declare const TableIdBrand: unique symbol;
export type TableId = string & { readonly [TableIdBrand]: never };

declare const ChartIdBrand: unique symbol;
export type ChartId = string & { readonly [ChartIdBrand]: never };

// This prevents: const chartId: ChartId = tableId; // Error!
```

## Acceptance Criteria

- [ ] `Entity<T>` abstract base class exists in `src/domain/shared/`
  - Has generic type parameter for ID type
  - Has `id` property of type T
  - Has `equals(other: Entity<T>)` method that compares by ID
  - Has optional `createdAt` and `updatedAt` timestamp properties
- [ ] `ValueObject` abstract base class exists in `src/domain/shared/`
  - Has abstract `equals(other: ValueObject)` method
  - Enforces immutability pattern (readonly properties)
  - Has `getEqualityComponents()` abstract method for equality comparison
- [ ] `Identifier` value object exists in `src/domain/shared/`
  - Wraps a string UUID value
  - Has static `create()` method that generates new UUID
  - Has static `from(value: string)` method for existing IDs
  - Validates UUID format
  - Implements equality semantics
- [ ] All base classes are exported from `src/domain/shared/index.ts`
- [ ] Branded ID types defined for each entity:
  - `TableId` - identifies Table entities
  - `QueryId` - identifies Query entities
  - `ChartId` - identifies Chart entities
  - `DashboardId` - identifies Dashboard entities
  - `RelationshipId` - identifies Relationship entities
- [ ] ID factory functions that cast strings to branded types:
  ```typescript
  export function createTableId(value?: string): TableId {
    return (value ?? generateUuid()) as TableId;
  }
  ```
- [ ] Unit tests verify:
  - Entity equality works correctly
  - Value object equality works correctly
  - Identifier generation produces valid UUIDs
  - Identifier validation rejects invalid formats
- [ ] TypeScript enforces immutability (readonly modifiers where appropriate)

## Design Patterns

### Entity Pattern

```typescript
// Conceptual interface (not actual code)
abstract class Entity<T> {
  protected readonly _id: T

  get id(): T

  equals(other: Entity<T>): boolean
}
```

### Value Object Pattern

```typescript
// Conceptual interface (not actual code)
abstract class ValueObject {
  abstract equals(other: ValueObject): boolean
  protected abstract getEqualityComponents(): unknown[]
}
```

## Constraints

- No external dependencies allowed in these base classes
- Must be framework-agnostic (no React, no DuckDB)
- Must work with TypeScript strict mode

## Additional Domain Primitives

### Result Type (Railway-Oriented Programming)

For operations that can fail in expected ways, use a `Result` type instead of throwing exceptions:

```typescript
// src/domain/shared/result.ts
type Result<T, E = Error> =
  | { success: true; value: T }
  | { success: false; error: E };

// Factory functions
const Result = {
  ok: <T>(value: T): Result<T, never> => ({ success: true, value }),
  fail: <E>(error: E): Result<never, E> => ({ success: false, error }),
};

// Usage in domain
function createTable(props: TableProps): Result<Table, InvalidTableNameError | EmptyTableError> {
  if (!isValidName(props.name)) {
    return Result.fail(new InvalidTableNameError(props.name));
  }
  if (props.columns.length === 0) {
    return Result.fail(new EmptyTableError());
  }
  return Result.ok(new Table(props));
}
```

### AggregateRoot Base Class

```typescript
// src/domain/shared/aggregate-root.ts
abstract class AggregateRoot<TId> extends Entity<TId> {
  // Optional: Domain events
  private _domainEvents: DomainEvent[] = [];

  protected addDomainEvent(event: DomainEvent): void {
    this._domainEvents.push(event);
  }

  clearDomainEvents(): DomainEvent[] {
    const events = [...this._domainEvents];
    this._domainEvents = [];
    return events;
  }
}
```

### Guard Class for Invariant Validation

```typescript
// src/domain/shared/guard.ts
class Guard {
  static againstNullOrUndefined(value: unknown, argumentName: string): void {
    if (value === null || value === undefined) {
      throw new ArgumentNullError(argumentName);
    }
  }

  static againstEmpty(value: string, argumentName: string): void {
    if (value.trim().length === 0) {
      throw new ArgumentEmptyError(argumentName);
    }
  }
}
```

## Out of Scope

- Domain Events (infrastructure for publishing)
- Specification pattern

## Dependencies

- Task 1.2 (Folder Structure - for file locations)

## Labels

`phase-2`, `domain`, `architecture`, `critical`
