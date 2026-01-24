/**
 * DashboardService
 *
 * Application service for managing dashboard operations.
 * Provides business logic orchestration for dashboard CRUD operations.
 */

import { Dashboard, DashboardLayout } from '@domain/dashboard';
import { type ChartId, type DashboardId } from '@domain/shared';

import type { ChartRepository } from '@application/ports/ChartRepository';
import type { DashboardRepository } from '@application/ports/DashboardRepository';
import { EntityNotFoundError } from '@application/ports/RepositoryErrors';

// ============================================================================
// Types
// ============================================================================

/**
 * Request to create a new dashboard
 */
export interface CreateDashboardRequest {
  name: string;
  description?: string | null;
  layout?: DashboardLayout;
}

/**
 * Updates for an existing dashboard
 */
export interface DashboardUpdates {
  name?: string;
  description?: string | null;
  layout?: DashboardLayout;
}

/**
 * Dashboard summary for listing
 */
export interface DashboardSummary {
  id: DashboardId;
  name: string;
  description: string | null;
  chartCount: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Dashboard chart info
 */
export interface DashboardChartInfo {
  chartId: ChartId;
  chartName: string;
  chartExists: boolean;
}

/**
 * Validation error for dashboard operations
 */
export class DashboardValidationError extends Error {
  constructor(
    message: string,
    public readonly errors: string[]
  ) {
    super(message);
    this.name = 'DashboardValidationError';
  }
}

/**
 * Error when referenced chart doesn't exist
 */
export class ChartNotFoundError extends Error {
  constructor(chartId: ChartId) {
    super(`Referenced chart not found: ${chartId}`);
    this.name = 'ChartNotFoundError';
  }
}

// ============================================================================
// Service
// ============================================================================

/**
 * DashboardService handles all dashboard-related business operations.
 */
export class DashboardService {
  constructor(
    private readonly dashboardRepository: DashboardRepository,
    private readonly chartRepository: ChartRepository
  ) {}

  /**
   * Create a new dashboard
   *
   * @param request Dashboard creation request
   * @returns Created dashboard
   * @throws DashboardValidationError if validation fails
   */
  async createDashboard(request: CreateDashboardRequest): Promise<Dashboard> {
    // Validate request
    const errors = this.validateCreateRequest(request);
    if (errors.length > 0) {
      throw new DashboardValidationError('Invalid dashboard creation request', errors);
    }

    // Create dashboard
    const dashboard = Dashboard.create({
      name: request.name,
      description: request.description,
      layout: request.layout ?? DashboardLayout.empty(),
    });

    // Save and return
    await this.dashboardRepository.save(dashboard);
    return dashboard;
  }

  /**
   * Update an existing dashboard
   *
   * @param id Dashboard ID
   * @param updates Updates to apply
   * @returns Updated dashboard
   * @throws EntityNotFoundError if dashboard doesn't exist
   * @throws DashboardValidationError if validation fails
   */
  async updateDashboard(id: DashboardId, updates: DashboardUpdates): Promise<Dashboard> {
    // Find existing dashboard
    const dashboard = await this.dashboardRepository.findById(id);
    if (!dashboard) {
      throw new EntityNotFoundError('Dashboard', id);
    }

    // Apply updates
    if (updates.name !== undefined) {
      if (!updates.name || updates.name.trim().length === 0) {
        throw new DashboardValidationError('Invalid dashboard name', [
          'Dashboard name cannot be empty',
        ]);
      }
      dashboard.rename(updates.name);
    }
    if (updates.description !== undefined) {
      dashboard.setDescription(updates.description);
    }
    if (updates.layout !== undefined) {
      dashboard.setLayout(updates.layout);
    }

    // Save and return
    await this.dashboardRepository.save(dashboard);
    return dashboard;
  }

  /**
   * Delete a dashboard
   *
   * @param id Dashboard ID
   * @throws EntityNotFoundError if dashboard doesn't exist
   */
  async deleteDashboard(id: DashboardId): Promise<void> {
    await this.dashboardRepository.delete(id);
  }

  /**
   * Delete multiple dashboards
   *
   * @param ids Dashboard IDs to delete
   * @returns Number of dashboards deleted
   */
  async deleteDashboards(ids: DashboardId[]): Promise<number> {
    let deleted = 0;
    for (const id of ids) {
      try {
        await this.dashboardRepository.delete(id);
        deleted++;
      } catch (err) {
        // Skip dashboards that don't exist
        if (!(err instanceof EntityNotFoundError)) {
          throw err;
        }
      }
    }
    return deleted;
  }

  /**
   * Duplicate a dashboard with a new name
   *
   * @param id Dashboard ID to duplicate
   * @param newName Name for the duplicated dashboard
   * @returns Duplicated dashboard
   * @throws EntityNotFoundError if dashboard doesn't exist
   * @throws DashboardValidationError if validation fails
   */
  async duplicateDashboard(id: DashboardId, newName: string): Promise<Dashboard> {
    // Find existing dashboard
    const dashboard = await this.dashboardRepository.findById(id);
    if (!dashboard) {
      throw new EntityNotFoundError('Dashboard', id);
    }

    // Validate name
    if (!newName || newName.trim().length === 0) {
      throw new DashboardValidationError('Invalid dashboard name', [
        'Dashboard name cannot be empty',
      ]);
    }

    // Create duplicate
    const duplicated = dashboard.duplicate(newName);

    // Save and return
    await this.dashboardRepository.save(duplicated);
    return duplicated;
  }

  /**
   * Get a dashboard by ID
   *
   * @param id Dashboard ID
   * @returns Dashboard if found, null otherwise
   */
  async getDashboard(id: DashboardId): Promise<Dashboard | null> {
    return this.dashboardRepository.findById(id);
  }

  /**
   * Get all dashboards
   *
   * @returns All saved dashboards
   */
  async getAllDashboards(): Promise<Dashboard[]> {
    return this.dashboardRepository.findAll();
  }

  /**
   * Get dashboard summaries for listing
   *
   * @returns Dashboard summaries
   */
  async getDashboardSummaries(): Promise<DashboardSummary[]> {
    const dashboards = await this.dashboardRepository.findAll();
    return dashboards.map((dashboard) => ({
      id: dashboard.id as DashboardId,
      name: dashboard.name,
      description: dashboard.description,
      chartCount: dashboard.layout.chartIds.length,
      createdAt: dashboard.createdAt,
      updatedAt: dashboard.updatedAt,
    }));
  }

  /**
   * Get dashboards containing a specific chart
   *
   * @param chartId Chart ID
   * @returns Dashboards containing the chart
   */
  async getDashboardsByChartId(chartId: ChartId): Promise<Dashboard[]> {
    return this.dashboardRepository.findByChartId(chartId);
  }

  /**
   * Count dashboards containing a specific chart
   *
   * @param chartId Chart ID
   * @returns Number of dashboards containing the chart
   */
  async countDashboardsByChartId(chartId: ChartId): Promise<number> {
    return this.dashboardRepository.countByChartId(chartId);
  }

  /**
   * Check if a dashboard exists
   *
   * @param id Dashboard ID
   * @returns True if the dashboard exists
   */
  async dashboardExists(id: DashboardId): Promise<boolean> {
    return this.dashboardRepository.exists(id);
  }

  /**
   * Add a chart to a dashboard
   *
   * @param dashboardId Dashboard ID
   * @param chartId Chart ID to add
   * @returns Updated dashboard
   * @throws EntityNotFoundError if dashboard doesn't exist
   * @throws ChartNotFoundError if chart doesn't exist
   */
  async addChartToDashboard(dashboardId: DashboardId, chartId: ChartId): Promise<Dashboard> {
    const dashboard = await this.dashboardRepository.findById(dashboardId);
    if (!dashboard) {
      throw new EntityNotFoundError('Dashboard', dashboardId);
    }

    // Verify chart exists
    const chartExists = await this.chartRepository.exists(chartId);
    if (!chartExists) {
      throw new ChartNotFoundError(chartId);
    }

    // Add chart to layout
    const newLayout = dashboard.layout.addItem(chartId);
    dashboard.setLayout(newLayout);

    await this.dashboardRepository.save(dashboard);
    return dashboard;
  }

  /**
   * Remove a chart from a dashboard
   *
   * @param dashboardId Dashboard ID
   * @param chartId Chart ID to remove
   * @returns Updated dashboard
   * @throws EntityNotFoundError if dashboard doesn't exist
   */
  async removeChartFromDashboard(dashboardId: DashboardId, chartId: ChartId): Promise<Dashboard> {
    const dashboard = await this.dashboardRepository.findById(dashboardId);
    if (!dashboard) {
      throw new EntityNotFoundError('Dashboard', dashboardId);
    }

    // Remove chart from layout
    const newLayout = dashboard.layout.removeItem(chartId);
    dashboard.setLayout(newLayout);

    await this.dashboardRepository.save(dashboard);
    return dashboard;
  }

  /**
   * Remove a chart from all dashboards
   * Called when a chart is deleted
   *
   * @param chartId Chart ID to remove
   * @returns Number of dashboards modified
   */
  async removeChartFromAllDashboards(chartId: ChartId): Promise<number> {
    return this.dashboardRepository.removeChartFromAll(chartId);
  }

  /**
   * Get chart info for all charts in a dashboard
   *
   * @param id Dashboard ID
   * @returns Chart info for each chart in the dashboard
   * @throws EntityNotFoundError if dashboard doesn't exist
   */
  async getDashboardChartInfo(id: DashboardId): Promise<DashboardChartInfo[]> {
    const dashboard = await this.dashboardRepository.findById(id);
    if (!dashboard) {
      throw new EntityNotFoundError('Dashboard', id);
    }

    const chartInfos: DashboardChartInfo[] = [];
    for (const chartId of dashboard.layout.chartIds) {
      const chart = await this.chartRepository.findById(chartId);
      chartInfos.push({
        chartId,
        chartName: chart?.name ?? 'Unknown Chart',
        chartExists: chart !== null,
      });
    }

    return chartInfos;
  }

  /**
   * Validate charts in a dashboard
   * Returns info about which charts exist and which don't
   *
   * @param id Dashboard ID
   * @returns Object with valid and invalid chart IDs
   * @throws EntityNotFoundError if dashboard doesn't exist
   */
  async validateDashboardCharts(id: DashboardId): Promise<{
    valid: ChartId[];
    invalid: ChartId[];
  }> {
    const chartInfos = await this.getDashboardChartInfo(id);
    return {
      valid: chartInfos.filter((info) => info.chartExists).map((info) => info.chartId),
      invalid: chartInfos.filter((info) => !info.chartExists).map((info) => info.chartId),
    };
  }

  /**
   * Validate a create dashboard request
   */
  private validateCreateRequest(request: CreateDashboardRequest): string[] {
    const errors: string[] = [];

    if (!request.name || request.name.trim().length === 0) {
      errors.push('Dashboard name is required');
    }

    return errors;
  }
}

// ============================================================================
// Singleton Factory
// ============================================================================

let instance: DashboardService | null = null;

/**
 * Get the singleton DashboardService instance
 */
export function getDashboardService(
  dashboardRepository: DashboardRepository,
  chartRepository: ChartRepository
): DashboardService {
  if (!instance) {
    instance = new DashboardService(dashboardRepository, chartRepository);
  }
  return instance;
}

/**
 * Reset the singleton (for testing)
 */
export function resetDashboardService(): void {
  instance = null;
}
