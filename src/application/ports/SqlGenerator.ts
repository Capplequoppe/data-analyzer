import { Query } from '@domain/query';

/**
 * Result of SQL generation
 */
export interface SqlGenerationResult {
  /** The generated SQL string */
  sql: string;
  /** Parameterized values (for prepared statements) */
  parameters: unknown[];
  /** Non-fatal warnings encountered during generation */
  warnings: string[];
}

/**
 * Port interface for SQL generation
 *
 * Transforms Query domain objects into valid SQL strings.
 * Implementations must handle SQL injection prevention and
 * proper escaping of identifiers and values.
 */
export interface SqlGenerator {
  /**
   * Generate SQL from a Query entity
   * @param query The query to generate SQL for
   * @returns SQL string with parameterized values
   */
  generate(query: Query): SqlGenerationResult;

  /**
   * Generate a preview SQL (with LIMIT applied)
   * @param query The query to generate SQL for
   * @param limit Maximum rows to return (default 100)
   */
  generatePreview(query: Query, limit?: number): SqlGenerationResult;
}
