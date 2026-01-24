import type { ChartId, QueryId } from '@domain/shared';
import type { Chart } from '@domain/visualization';

/**
 * Repository interface for Chart entity persistence.
 * Handles saving and retrieving chart definitions.
 */
export interface ChartRepository {
  /**
   * Save a chart (create or update).
   *
   * @param chart The chart entity to save
   * @throws PersistenceError if the operation fails
   */
  save(chart: Chart): Promise<void>;

  /**
   * Find a chart by its unique ID.
   *
   * @param id The chart ID
   * @returns The chart if found, null otherwise
   * @throws PersistenceError if the query fails
   */
  findById(id: ChartId): Promise<Chart | null>;

  /**
   * Find charts by query ID (charts that use a specific query as data source).
   *
   * @param queryId The query ID
   * @returns Array of charts using the query
   * @throws PersistenceError if the query fails
   */
  findByQueryId(queryId: QueryId): Promise<Chart[]>;

  /**
   * Get all saved charts.
   *
   * @returns Array of all saved charts
   * @throws PersistenceError if the query fails
   */
  findAll(): Promise<Chart[]>;

  /**
   * Delete a chart by ID.
   *
   * @param id The chart ID
   * @throws EntityNotFoundError if the chart doesn't exist
   * @throws PersistenceError if the operation fails
   */
  delete(id: ChartId): Promise<void>;

  /**
   * Delete all charts that use a specific query.
   *
   * @param queryId The query ID
   * @returns Number of charts deleted
   * @throws PersistenceError if the operation fails
   */
  deleteByQueryId(queryId: QueryId): Promise<number>;

  /**
   * Check if a chart exists by ID.
   *
   * @param id The chart ID
   * @returns True if the chart exists
   */
  exists(id: ChartId): Promise<boolean>;

  /**
   * Count charts using a specific query.
   *
   * @param queryId The query ID
   * @returns Number of charts using the query
   */
  countByQueryId(queryId: QueryId): Promise<number>;
}
