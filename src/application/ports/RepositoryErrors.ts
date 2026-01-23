/**
 * Base class for repository errors
 */
export abstract class RepositoryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}

/**
 * Error thrown when an entity is not found
 */
export class EntityNotFoundError extends RepositoryError {
  constructor(
    public readonly entityType: string,
    public readonly identifier: string
  ) {
    super(`${entityType} with identifier '${identifier}' not found`);
  }
}

/**
 * Error thrown when attempting to create a duplicate entity
 */
export class DuplicateEntityError extends RepositoryError {
  constructor(
    public readonly entityType: string,
    public readonly field: string,
    public readonly value: string
  ) {
    super(`${entityType} with ${field} '${value}' already exists`);
  }
}

/**
 * Error thrown when a persistence operation fails
 */
export class PersistenceError extends RepositoryError {
  constructor(
    message: string,
    public readonly cause?: Error
  ) {
    super(`Persistence error: ${message}`);
  }
}

/**
 * Error thrown when data validation fails during persistence
 */
export class DataValidationError extends RepositoryError {
  constructor(
    message: string,
    public readonly field?: string
  ) {
    super(`Data validation error: ${message}`);
  }
}
