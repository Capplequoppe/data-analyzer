import { z } from 'zod';

/**
 * Interface for database lifecycle management
 */
export interface DatabaseLifecycle {
  /**
   * Initialize the database connection
   */
  initialize(): Promise<void>;

  /**
   * Shutdown the database connection
   */
  shutdown(): Promise<void>;

  /**
   * Reinitialize the database (for crash recovery)
   */
  reinitialize(): Promise<void>;

  /**
   * Check if the database is initialized
   */
  isInitialized(): boolean;
}

/**
 * Interface for executing queries
 */
export interface QueryExecutor {
  /**
   * Execute a SQL statement that doesn't return data (DDL/DML)
   */
  execute(sql: string, params?: unknown[]): Promise<void>;

  /**
   * Execute a query and return results
   * @param sql The SQL query
   * @param params Query parameters
   * @param schema Optional Zod schema for runtime validation
   */
  query<T>(sql: string, params?: unknown[], schema?: z.ZodSchema<T>): Promise<T[]>;

  /**
   * Execute a query and return a single result
   */
  queryOne<T>(sql: string, params?: unknown[], schema?: z.ZodSchema<T>): Promise<T | null>;

  /**
   * Run multiple operations in a transaction
   */
  runTransaction<T>(fn: () => Promise<T>): Promise<T>;
}

/**
 * Combined database service interface
 */
export interface DatabaseService extends DatabaseLifecycle, QueryExecutor {}
