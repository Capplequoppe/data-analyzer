/**
 * Relationship Type Enum
 *
 * Represents the cardinality of a relationship between two tables.
 */

/**
 * Types of relationships between tables
 */
export enum RelationshipType {
  /**
   * One source row maps to at most one target row
   * Example: user -> userProfile
   */
  ONE_TO_ONE = 'ONE_TO_ONE',

  /**
   * One source row (the "many" side) references one target row (the "one" side)
   * Example: orders.customerId -> customers.customerId
   * (Each order has one customer, each customer can have many orders)
   */
  ONE_TO_MANY = 'ONE_TO_MANY',

  /**
   * Inverse of ONE_TO_MANY - one target row is referenced by many source rows
   * Example: customers.customerId <- orders.customerId
   */
  MANY_TO_ONE = 'MANY_TO_ONE',
}

/**
 * Check if a string is a valid relationship type
 */
export function isValidRelationshipType(value: string): value is RelationshipType {
  return Object.values(RelationshipType).includes(value as RelationshipType);
}

/**
 * Parse a string to RelationshipType
 * @throws Error if value is not a valid relationship type
 */
export function parseRelationshipType(value: string): RelationshipType {
  if (!isValidRelationshipType(value)) {
    throw new Error(`Invalid relationship type: '${value}'`);
  }
  return value;
}

/**
 * Get a human-readable display name for a relationship type
 */
export function getRelationshipTypeDisplayName(type: RelationshipType): string {
  switch (type) {
    case RelationshipType.ONE_TO_ONE:
      return 'One-to-One';
    case RelationshipType.ONE_TO_MANY:
      return 'One-to-Many';
    case RelationshipType.MANY_TO_ONE:
      return 'Many-to-One';
    default:
      return type;
  }
}

/**
 * Get a description of what a relationship type means
 */
export function getRelationshipTypeDescription(type: RelationshipType): string {
  switch (type) {
    case RelationshipType.ONE_TO_ONE:
      return 'Each row in the source table matches at most one row in the target table';
    case RelationshipType.ONE_TO_MANY:
      return 'Each row in the source table can match many rows in the target table';
    case RelationshipType.MANY_TO_ONE:
      return 'Many rows in the source table reference a single row in the target table';
    default:
      return '';
  }
}

/**
 * Get the inverse of a relationship type (when viewing from the other table)
 */
export function getInverseRelationshipType(type: RelationshipType): RelationshipType {
  switch (type) {
    case RelationshipType.ONE_TO_ONE:
      return RelationshipType.ONE_TO_ONE;
    case RelationshipType.ONE_TO_MANY:
      return RelationshipType.MANY_TO_ONE;
    case RelationshipType.MANY_TO_ONE:
      return RelationshipType.ONE_TO_MANY;
    default:
      return type;
  }
}

/**
 * Get all relationship types
 */
export function getAllRelationshipTypes(): RelationshipType[] {
  return Object.values(RelationshipType);
}
