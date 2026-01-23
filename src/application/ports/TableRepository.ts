import type { Table } from '@domain/data-management/entities/Table';
import type { TableName } from '@domain/data-management/value-objects';
import type { TableId } from '@domain/shared';

/**
 * Repository interface for Table entity persistence.
 * Handles both metadata storage and schema management.
 *
 * Implementation responsibilities:
 * - Store/retrieve Table metadata
 * - Create/alter physical database tables based on Table schema
 * - Coordinate metadata and schema consistency
 */
export interface TableRepository {
  /**
   * Save a table (create or update).
   * If the table is new, creates both metadata and physical table.
   * If existing, updates metadata and alters physical table as needed.
   *
   * @param table The table entity to save
   * @throws PersistenceError if the operation fails
   * @throws DuplicateEntityError if a table with the same name exists (for new tables)
   */
  save(table: Table): Promise<void>;

  /**
   * Find a table by its unique ID.
   *
   * @param id The table ID
   * @returns The table if found, null otherwise
   * @throws PersistenceError if the query fails
   */
  findById(id: TableId): Promise<Table | null>;

  /**
   * Find a table by its name.
   *
   * @param name The table name
   * @returns The table if found, null otherwise
   * @throws PersistenceError if the query fails
   */
  findByName(name: TableName): Promise<Table | null>;

  /**
   * Get all tables.
   *
   * @returns Array of all tables
   * @throws PersistenceError if the query fails
   */
  findAll(): Promise<Table[]>;

  /**
   * Delete a table by ID.
   * Removes both metadata and physical table with all data.
   *
   * @param id The table ID
   * @throws EntityNotFoundError if the table doesn't exist
   * @throws PersistenceError if the operation fails
   */
  delete(id: TableId): Promise<void>;

  /**
   * Check if a table exists by ID.
   *
   * @param id The table ID
   * @returns True if the table exists
   */
  exists(id: TableId): Promise<boolean>;

  /**
   * Check if a table exists by name.
   *
   * @param name The table name
   * @returns True if a table with that name exists
   */
  existsByName(name: TableName): Promise<boolean>;
}
