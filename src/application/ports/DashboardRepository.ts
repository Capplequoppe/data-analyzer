import type { Dashboard } from '@domain/dashboard';
import type { ChartId, DashboardId } from '@domain/shared';

/**
 * Repository interface for Dashboard entity persistence.
 * Handles saving and retrieving dashboard definitions and layouts.
 */
export interface DashboardRepository {
  /**
   * Save a dashboard (create or update).
   *
   * @param dashboard The dashboard entity to save
   * @throws PersistenceError if the operation fails
   */
  save(dashboard: Dashboard): Promise<void>;

  /**
   * Find a dashboard by its unique ID.
   *
   * @param id The dashboard ID
   * @returns The dashboard if found, null otherwise
   * @throws PersistenceError if the query fails
   */
  findById(id: DashboardId): Promise<Dashboard | null>;

  /**
   * Get all saved dashboards.
   *
   * @returns Array of all saved dashboards
   * @throws PersistenceError if the query fails
   */
  findAll(): Promise<Dashboard[]>;

  /**
   * Find dashboards containing a specific chart.
   *
   * @param chartId The chart ID
   * @returns Array of dashboards that include the chart
   * @throws PersistenceError if the query fails
   */
  findByChartId(chartId: ChartId): Promise<Dashboard[]>;

  /**
   * Delete a dashboard by ID.
   *
   * @param id The dashboard ID
   * @throws EntityNotFoundError if the dashboard doesn't exist
   * @throws PersistenceError if the operation fails
   */
  delete(id: DashboardId): Promise<void>;

  /**
   * Check if a dashboard exists by ID.
   *
   * @param id The dashboard ID
   * @returns True if the dashboard exists
   */
  exists(id: DashboardId): Promise<boolean>;

  /**
   * Count dashboards containing a specific chart.
   *
   * @param chartId The chart ID
   * @returns Number of dashboards containing the chart
   */
  countByChartId(chartId: ChartId): Promise<number>;

  /**
   * Remove a chart from all dashboards that contain it.
   * This is called when a chart is deleted.
   *
   * @param chartId The chart ID to remove
   * @returns Number of dashboards modified
   */
  removeChartFromAll(chartId: ChartId): Promise<number>;
}
