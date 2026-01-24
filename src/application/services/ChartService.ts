/**
 * ChartService
 *
 * Application service for managing chart operations.
 * Provides business logic orchestration for chart CRUD operations.
 */

import { type ChartId, type QueryId } from '@domain/shared';
import {
  Chart,
  ChartType,
  ChartOptions,
  DataMapping,
  isValidChartType,
} from '@domain/visualization';

import type { ChartRepository } from '@application/ports/ChartRepository';
import type { QueryRepository } from '@application/ports/QueryRepository';
import { EntityNotFoundError } from '@application/ports/RepositoryErrors';

// ============================================================================
// Types
// ============================================================================

/**
 * Request to create a new chart
 */
export interface CreateChartRequest {
  name: string;
  description?: string | null;
  queryId: QueryId;
  type: ChartType;
  mapping?: DataMapping;
  options?: ChartOptions;
}

/**
 * Updates for an existing chart
 */
export interface ChartUpdates {
  name?: string;
  description?: string | null;
  type?: ChartType;
  mapping?: DataMapping;
  options?: ChartOptions;
}

/**
 * Chart dependency information
 */
export interface ChartDependencies {
  queryId: QueryId;
  queryName: string;
  queryExists: boolean;
}

/**
 * Validation error for chart operations
 */
export class ChartValidationError extends Error {
  constructor(
    message: string,
    public readonly errors: string[]
  ) {
    super(message);
    this.name = 'ChartValidationError';
  }
}

/**
 * Error when referenced query doesn't exist
 */
export class QueryNotFoundError extends Error {
  constructor(queryId: QueryId) {
    super(`Referenced query not found: ${queryId}`);
    this.name = 'QueryNotFoundError';
  }
}

// ============================================================================
// Service
// ============================================================================

/**
 * ChartService handles all chart-related business operations.
 */
export class ChartService {
  constructor(
    private readonly chartRepository: ChartRepository,
    private readonly queryRepository: QueryRepository
  ) {}

  /**
   * Create a new chart
   *
   * @param request Chart creation request
   * @returns Created chart
   * @throws ChartValidationError if validation fails
   * @throws QueryNotFoundError if referenced query doesn't exist
   */
  async createChart(request: CreateChartRequest): Promise<Chart> {
    // Validate request
    const errors = this.validateCreateRequest(request);
    if (errors.length > 0) {
      throw new ChartValidationError('Invalid chart creation request', errors);
    }

    // Verify query exists
    const queryExists = await this.queryRepository.exists(request.queryId);
    if (!queryExists) {
      throw new QueryNotFoundError(request.queryId);
    }

    // Create chart
    const chart = Chart.create({
      name: request.name,
      description: request.description,
      queryId: request.queryId,
      type: request.type,
      mapping: request.mapping,
      options: request.options,
    });

    // Save and return
    await this.chartRepository.save(chart);
    return chart;
  }

  /**
   * Update an existing chart
   *
   * @param id Chart ID
   * @param updates Updates to apply
   * @returns Updated chart
   * @throws EntityNotFoundError if chart doesn't exist
   * @throws ChartValidationError if validation fails
   */
  async updateChart(id: ChartId, updates: ChartUpdates): Promise<Chart> {
    // Find existing chart
    const chart = await this.chartRepository.findById(id);
    if (!chart) {
      throw new EntityNotFoundError('Chart', id);
    }

    // Apply updates
    if (updates.name !== undefined) {
      chart.rename(updates.name);
    }
    if (updates.description !== undefined) {
      chart.setDescription(updates.description);
    }
    if (updates.type !== undefined) {
      if (!isValidChartType(updates.type)) {
        throw new ChartValidationError('Invalid chart type', [
          `Invalid chart type: ${updates.type}`,
        ]);
      }
      chart.setType(updates.type);
    }
    if (updates.mapping !== undefined) {
      chart.setMapping(updates.mapping);
    }
    if (updates.options !== undefined) {
      chart.setOptions(updates.options);
    }

    // Validate final state
    const validation = chart.validate();
    if (!validation.valid) {
      throw new ChartValidationError('Chart validation failed', validation.errors);
    }

    // Save and return
    await this.chartRepository.save(chart);
    return chart;
  }

  /**
   * Delete a chart
   *
   * @param id Chart ID
   * @throws EntityNotFoundError if chart doesn't exist
   */
  async deleteChart(id: ChartId): Promise<void> {
    await this.chartRepository.delete(id);
  }

  /**
   * Duplicate a chart with a new name
   *
   * @param id Chart ID to duplicate
   * @param newName Name for the duplicated chart
   * @returns Duplicated chart
   * @throws EntityNotFoundError if chart doesn't exist
   * @throws ChartValidationError if validation fails
   */
  async duplicateChart(id: ChartId, newName: string): Promise<Chart> {
    // Find existing chart
    const chart = await this.chartRepository.findById(id);
    if (!chart) {
      throw new EntityNotFoundError('Chart', id);
    }

    // Validate name
    if (!newName || newName.trim().length === 0) {
      throw new ChartValidationError('Invalid chart name', ['Chart name cannot be empty']);
    }

    // Create duplicate
    const duplicated = chart.duplicate(newName);

    // Save and return
    await this.chartRepository.save(duplicated);
    return duplicated;
  }

  /**
   * Get a chart by ID
   *
   * @param id Chart ID
   * @returns Chart if found, null otherwise
   */
  async getChart(id: ChartId): Promise<Chart | null> {
    return this.chartRepository.findById(id);
  }

  /**
   * Get all charts
   *
   * @returns All saved charts
   */
  async getAllCharts(): Promise<Chart[]> {
    return this.chartRepository.findAll();
  }

  /**
   * Get charts using a specific query
   *
   * @param queryId Query ID
   * @returns Charts using the query
   */
  async getChartsByQueryId(queryId: QueryId): Promise<Chart[]> {
    return this.chartRepository.findByQueryId(queryId);
  }

  /**
   * Count charts using a specific query
   *
   * @param queryId Query ID
   * @returns Number of charts using the query
   */
  async countChartsByQueryId(queryId: QueryId): Promise<number> {
    return this.chartRepository.countByQueryId(queryId);
  }

  /**
   * Delete all charts using a specific query
   *
   * @param queryId Query ID
   * @returns Number of charts deleted
   */
  async deleteChartsByQueryId(queryId: QueryId): Promise<number> {
    return this.chartRepository.deleteByQueryId(queryId);
  }

  /**
   * Check if a chart exists
   *
   * @param id Chart ID
   * @returns True if the chart exists
   */
  async chartExists(id: ChartId): Promise<boolean> {
    return this.chartRepository.exists(id);
  }

  /**
   * Get chart dependencies (the query it references)
   *
   * @param id Chart ID
   * @returns Dependency information
   * @throws EntityNotFoundError if chart doesn't exist
   */
  async getChartDependencies(id: ChartId): Promise<ChartDependencies> {
    const chart = await this.chartRepository.findById(id);
    if (!chart) {
      throw new EntityNotFoundError('Chart', id);
    }

    const query = await this.queryRepository.findById(chart.queryId);

    return {
      queryId: chart.queryId,
      queryName: query?.name ?? 'Unknown Query',
      queryExists: query !== null,
    };
  }

  /**
   * Validate a create chart request
   */
  private validateCreateRequest(request: CreateChartRequest): string[] {
    const errors: string[] = [];

    if (!request.name || request.name.trim().length === 0) {
      errors.push('Chart name is required');
    }

    if (!request.queryId) {
      errors.push('Query ID is required');
    }

    if (!request.type) {
      errors.push('Chart type is required');
    } else if (!isValidChartType(request.type)) {
      errors.push(`Invalid chart type: ${request.type}`);
    }

    return errors;
  }
}

// ============================================================================
// Singleton Factory
// ============================================================================

let instance: ChartService | null = null;

/**
 * Get the singleton ChartService instance
 */
export function getChartService(
  chartRepository: ChartRepository,
  queryRepository: QueryRepository
): ChartService {
  if (!instance) {
    instance = new ChartService(chartRepository, queryRepository);
  }
  return instance;
}

/**
 * Reset the singleton (for testing)
 */
export function resetChartService(): void {
  instance = null;
}
