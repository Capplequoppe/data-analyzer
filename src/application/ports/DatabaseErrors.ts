/**
 * Base class for database errors
 */
export abstract class DatabaseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}

/**
 * Error thrown when trying to use the database before initialization
 */
export class DatabaseNotInitializedError extends DatabaseError {
  constructor() {
    super('Database is not initialized. Call initialize() first.');
  }
}

/**
 * Error thrown when database initialization fails
 */
export class DatabaseInitializationError extends DatabaseError {
  constructor(
    message: string,
    public readonly cause?: Error
  ) {
    super(`Database initialization failed: ${message}`);
  }
}

/**
 * Error thrown when a query execution fails
 */
export class QueryExecutionError extends DatabaseError {
  constructor(
    message: string,
    public readonly sql?: string,
    public readonly cause?: Error
  ) {
    super(message);
  }
}

/**
 * Error thrown when a query is cancelled
 */
export class QueryCancelledError extends DatabaseError {
  constructor() {
    super('Query was cancelled');
  }
}

/**
 * Error thrown when a query exceeds memory limits
 */
export class MemoryExceededError extends DatabaseError {
  constructor() {
    super('Query requires too much memory. Try reducing result size.');
  }
}

/**
 * Error thrown when there's a storage/IO issue
 */
export class StorageError extends DatabaseError {
  constructor(message: string) {
    super(`Storage error: ${message}. Check browser permissions.`);
  }
}

/**
 * Error thrown when a table is not found
 */
export class TableNotFoundError extends DatabaseError {
  constructor(tableName: string) {
    super(`Table '${tableName}' not found`);
  }
}

/**
 * Error thrown when there's a SQL syntax error
 */
export class SqlSyntaxError extends DatabaseError {
  constructor(message: string) {
    super(`Invalid query syntax: ${message}`);
  }
}

/**
 * Error thrown when query validation fails
 */
export class QueryValidationError extends DatabaseError {
  constructor(message: string) {
    super(`Query validation failed: ${message}`);
  }
}

/**
 * Map DuckDB error patterns to application errors
 */
export function mapDuckDBError(error: Error, sql?: string): DatabaseError {
  const message = error.message || '';

  if (message.includes('INTERRUPT')) {
    return new QueryCancelledError();
  }

  if (message.includes('memory_limit') || message.includes('Out of Memory')) {
    return new MemoryExceededError();
  }

  if (message.includes('IO Error')) {
    return new StorageError(message);
  }

  if (message.includes('Catalog Error') && message.includes('Table')) {
    const tableMatch = message.match(/Table with name (\w+)/i);
    const tableName = tableMatch ? tableMatch[1] : 'unknown';
    return new TableNotFoundError(tableName);
  }

  if (message.includes('Parser Error')) {
    return new SqlSyntaxError(message);
  }

  if (message.includes('Binder Error')) {
    return new QueryValidationError(message);
  }

  return new QueryExecutionError(message, sql, error);
}
