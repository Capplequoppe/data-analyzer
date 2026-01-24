// Base classes
export { Entity } from './Entity';
export { ValueObject } from './ValueObject';
export { AggregateRoot } from './AggregateRoot';
export type { DomainEvent } from './AggregateRoot';

// Identifier
export { Identifier } from './Identifier';

// Branded ID types
export type { TableId, QueryId, ChartId, DashboardId, RelationshipId } from './branded-types';

export {
  createTableId,
  createQueryId,
  createChartId,
  createDashboardId,
  createRelationshipId,
  isValidUuid,
} from './branded-types';

// Result type (Railway-Oriented Programming)
export { Result } from './Result';
export type { SuccessResult, FailureResult } from './Result';

// Guard class for invariant validation
export {
  Guard,
  ArgumentNullError,
  ArgumentEmptyError,
  ArgumentOutOfRangeError,
  ArgumentFormatError,
} from './Guard';

// Safe SQL identifiers
export type { SafeIdentifier } from './safe-identifier';
export {
  createSafeIdentifier,
  trySafeIdentifier,
  isValidIdentifier,
  escapeIdentifier,
  InvalidIdentifierError,
} from './safe-identifier';
