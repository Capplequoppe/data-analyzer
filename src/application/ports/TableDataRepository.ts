import type { TableId } from '@domain/shared';

/**
 * Options for querying table data
 */
export interface QueryOptions {
  /** Maximum number of rows to return */
  limit?: number;
  /** Number of rows to skip */
  offset?: number;
  /** Columns to order by */
  orderBy?: Array<{
    column: string;
    direction: 'asc' | 'desc';
  }>;
}

/**
 * Simple criteria for filtering rows.
 * More complex criteria will be added in Phase 6.
 */
export interface RowCriteria {
  /** Column name to filter on */
  column: string;
  /** Comparison operator */
  operator: '=' | '!=' | '<' | '<=' | '>' | '>=' | 'LIKE' | 'IS NULL' | 'IS NOT NULL';
  /** Value to compare against (ignored for IS NULL/IS NOT NULL) */
  value?: unknown;
}

/**
 * Repository interface for table data operations.
 * Handles actual data rows within tables (INSERT, SELECT, DELETE).
 *
 * This is separate from TableRepository because:
 * - Data operations are frequent, metadata operations are rare
 * - Different caching strategies may apply
 * - Clear separation of concerns
 */
export interface TableDataRepository {
  /**
   * Insert rows into a table.
   *
   * @param tableId The table to insert into
   * @param rows Array of row objects (column name → value)
   * @returns The number of rows inserted
   * @throws EntityNotFoundError if the table doesn't exist
   * @throws DataValidationError if row data doesn't match schema
   * @throws PersistenceError if the operation fails
   */
  insertRows(tableId: TableId, rows: Record<string, unknown>[]): Promise<number>;

  /**
   * Get rows from a table with optional pagination and ordering.
   *
   * @param tableId The table to query
   * @param options Query options (limit, offset, orderBy)
   * @returns Array of row objects
   * @throws EntityNotFoundError if the table doesn't exist
   * @throws PersistenceError if the query fails
   */
  getRows(tableId: TableId, options?: QueryOptions): Promise<Record<string, unknown>[]>;

  /**
   * Get the total row count for a table.
   *
   * @param tableId The table to count
   * @returns The number of rows
   * @throws EntityNotFoundError if the table doesn't exist
   * @throws PersistenceError if the query fails
   */
  getRowCount(tableId: TableId): Promise<number>;

  /**
   * Delete all rows from a table (truncate).
   * The table structure remains intact.
   *
   * @param tableId The table to truncate
   * @throws EntityNotFoundError if the table doesn't exist
   * @throws PersistenceError if the operation fails
   */
  truncate(tableId: TableId): Promise<void>;

  /**
   * Delete rows matching criteria.
   *
   * @param tableId The table to delete from
   * @param criteria Filter criteria for rows to delete
   * @returns The number of rows deleted
   * @throws EntityNotFoundError if the table doesn't exist
   * @throws PersistenceError if the operation fails
   */
  deleteRows(tableId: TableId, criteria: RowCriteria): Promise<number>;

  /**
   * Get a sample of rows from a table.
   * Useful for previews and data exploration.
   *
   * @param tableId The table to sample
   * @param count Number of rows to sample
   * @returns Array of row objects
   */
  getSample(tableId: TableId, count: number): Promise<Record<string, unknown>[]>;

  /**
   * Get column statistics for a table.
   *
   * @param tableId The table to analyze
   * @param columnName The column to get statistics for
   * @returns Column statistics (min, max, distinct count, null count)
   */
  getColumnStats(
    tableId: TableId,
    columnName: string
  ): Promise<{
    min: unknown;
    max: unknown;
    distinctCount: number;
    nullCount: number;
    totalCount: number;
  }>;
}
