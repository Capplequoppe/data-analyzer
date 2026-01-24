import type { Query } from '@domain/query';
import type { QueryId } from '@domain/shared';

/**
 * Repository interface for Query entity persistence.
 * Handles saving and retrieving user-defined queries.
 */
export interface QueryRepository {
  /**
   * Save a query (create or update).
   *
   * @param query The query entity to save
   * @throws PersistenceError if the operation fails
   */
  save(query: Query): Promise<void>;

  /**
   * Find a query by its unique ID.
   *
   * @param id The query ID
   * @returns The query if found, null otherwise
   * @throws PersistenceError if the query fails
   */
  findById(id: QueryId): Promise<Query | null>;

  /**
   * Find a query by its name.
   *
   * @param name The query name
   * @returns The query if found, null otherwise
   * @throws PersistenceError if the query fails
   */
  findByName(name: string): Promise<Query | null>;

  /**
   * Get all saved queries.
   *
   * @returns Array of all saved queries
   * @throws PersistenceError if the query fails
   */
  findAll(): Promise<Query[]>;

  /**
   * Delete a query by ID.
   *
   * @param id The query ID
   * @throws EntityNotFoundError if the query doesn't exist
   * @throws PersistenceError if the operation fails
   */
  delete(id: QueryId): Promise<void>;

  /**
   * Check if a query exists by ID.
   *
   * @param id The query ID
   * @returns True if the query exists
   */
  exists(id: QueryId): Promise<boolean>;

  /**
   * Check if a query exists by name.
   *
   * @param name The query name
   * @returns True if a query with that name exists
   */
  existsByName(name: string): Promise<boolean>;
}
