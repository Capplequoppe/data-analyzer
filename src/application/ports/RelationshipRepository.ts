import type { Relationship } from '@domain/data-management/entities';
import type { RelationshipId, TableId } from '@domain/shared';

/**
 * Repository interface for Relationship entity persistence.
 * Handles storage and retrieval of relationship definitions between tables.
 *
 * Note: Relationships are stored as application metadata, not as database constraints.
 */
export interface RelationshipRepository {
  /**
   * Save a relationship (create or update).
   *
   * @param relationship The relationship to save
   * @throws PersistenceError if the operation fails
   * @throws DuplicateEntityError if an equivalent relationship already exists
   */
  save(relationship: Relationship): Promise<void>;

  /**
   * Find a relationship by its unique ID.
   *
   * @param id The relationship ID
   * @returns The relationship if found, null otherwise
   * @throws PersistenceError if the query fails
   */
  findById(id: RelationshipId): Promise<Relationship | null>;

  /**
   * Find all relationships involving a specific table (as source or target).
   *
   * @param tableId The table ID
   * @returns Array of relationships involving the table
   * @throws PersistenceError if the query fails
   */
  findByTableId(tableId: TableId): Promise<Relationship[]>;

  /**
   * Find all relationships where a table is the source (foreign key side).
   *
   * @param tableId The source table ID
   * @returns Array of relationships with this table as source
   * @throws PersistenceError if the query fails
   */
  findBySourceTable(tableId: TableId): Promise<Relationship[]>;

  /**
   * Find all relationships where a table is the target (referenced side).
   *
   * @param tableId The target table ID
   * @returns Array of relationships with this table as target
   * @throws PersistenceError if the query fails
   */
  findByTargetTable(tableId: TableId): Promise<Relationship[]>;

  /**
   * Get all relationships.
   *
   * @returns Array of all relationships
   * @throws PersistenceError if the query fails
   */
  findAll(): Promise<Relationship[]>;

  /**
   * Delete a relationship by ID.
   *
   * @param id The relationship ID
   * @throws EntityNotFoundError if the relationship doesn't exist
   * @throws PersistenceError if the operation fails
   */
  delete(id: RelationshipId): Promise<void>;

  /**
   * Delete all relationships involving a specific table.
   * Used for cascade cleanup when a table is deleted.
   *
   * @param tableId The table ID
   * @returns Number of relationships deleted
   * @throws PersistenceError if the operation fails
   */
  deleteByTableId(tableId: TableId): Promise<number>;

  /**
   * Check if a relationship with the same source/target columns already exists.
   *
   * @param sourceTableId Source table ID
   * @param sourceColumn Source column name
   * @param targetTableId Target table ID
   * @param targetColumn Target column name
   * @returns True if such a relationship exists
   */
  exists(
    sourceTableId: TableId,
    sourceColumn: string,
    targetTableId: TableId,
    targetColumn: string
  ): Promise<boolean>;
}
