/**
 * Dashboard Entity (Aggregate Root)
 *
 * Represents a dashboard that combines multiple charts into a cohesive view.
 * Contains layout configuration and chart references.
 */

import { AggregateRoot, ChartId, DashboardId, createDashboardId } from '@domain/shared';

import { DashboardValidationError } from '../errors';
import {
  DashboardLayout,
  LayoutItemUpdates,
  LayoutPosition,
  type DashboardLayoutJSON,
} from '../value-objects';

/**
 * Properties for creating a new Dashboard
 */
export interface CreateDashboardProps {
  name: string;
  description?: string | null;
  layout?: DashboardLayout;
}

/**
 * Properties for reconstituting a Dashboard from persistence
 */
export interface ReconstituteDashboardProps {
  id: string;
  name: string;
  description: string | null;
  layout: DashboardLayoutJSON;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Dashboard Entity (Aggregate Root)
 *
 * A dashboard is a collection of charts arranged in a grid layout.
 * Users can create, edit, and view dashboards to monitor data.
 */
export class Dashboard extends AggregateRoot<DashboardId> {
  private _name: string;
  private _description: string | null;
  private _layout: DashboardLayout;

  private constructor(
    id: DashboardId,
    name: string,
    description: string | null,
    layout: DashboardLayout,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
    this._name = name;
    this._description = description;
    this._layout = layout;
  }

  // Accessors

  get name(): string {
    return this._name;
  }

  get description(): string | null {
    return this._description;
  }

  get layout(): DashboardLayout {
    return this._layout;
  }

  /**
   * Get all chart IDs in this dashboard
   */
  get chartIds(): ChartId[] {
    return this._layout.chartIds;
  }

  /**
   * Get the number of charts in this dashboard
   */
  get chartCount(): number {
    return this._layout.itemCount;
  }

  /**
   * Check if the dashboard is empty
   */
  get isEmpty(): boolean {
    return this._layout.isEmpty;
  }

  // Factory methods

  /**
   * Create a new Dashboard
   */
  static create(props: CreateDashboardProps): Dashboard {
    // Validate name
    if (!props.name || props.name.trim().length === 0) {
      throw new DashboardValidationError('Dashboard name cannot be empty');
    }

    const layout = props.layout ?? DashboardLayout.empty();

    return new Dashboard(
      createDashboardId(),
      props.name.trim(),
      props.description?.trim() || null,
      layout
    );
  }

  /**
   * Reconstitute a Dashboard from persistence
   */
  static reconstitute(props: ReconstituteDashboardProps): Dashboard {
    return new Dashboard(
      createDashboardId(props.id),
      props.name,
      props.description,
      DashboardLayout.reconstitute(props.layout),
      props.createdAt,
      props.updatedAt
    );
  }

  // Chart management

  /**
   * Add a chart to the dashboard
   * @param chartId The ID of the chart to add
   * @param position Optional position and size for the chart
   */
  addChart(chartId: ChartId, position?: Partial<LayoutPosition>): void {
    this._layout = this._layout.addItem(chartId, position);
    this.markUpdated();
  }

  /**
   * Remove a chart from the dashboard
   */
  removeChart(chartId: ChartId): void {
    this._layout = this._layout.removeItem(chartId);
    this.markUpdated();
  }

  /**
   * Check if a chart is in this dashboard
   */
  hasChart(chartId: ChartId): boolean {
    return this._layout.hasChart(chartId);
  }

  /**
   * Update a chart's position or size
   */
  updateChartPosition(chartId: ChartId, updates: LayoutItemUpdates): void {
    this._layout = this._layout.updateItem(chartId, updates);
    this.markUpdated();
  }

  /**
   * Update multiple charts' positions at once (for drag-drop operations)
   */
  updateChartPositions(updates: Array<{ chartId: ChartId; updates: LayoutItemUpdates }>): void {
    this._layout = this._layout.updateItems(updates);
    this.markUpdated();
  }

  // Layout management

  /**
   * Replace the entire layout (for bulk updates from grid library)
   */
  setLayout(layout: DashboardLayout): void {
    this._layout = layout;
    this.markUpdated();
  }

  /**
   * Update layout row height
   */
  setRowHeight(rowHeight: number): void {
    if (rowHeight < 50) {
      throw new DashboardValidationError('Row height must be at least 50 pixels');
    }
    this._layout = this._layout.withRowHeight(rowHeight);
    this.markUpdated();
  }

  // Dashboard properties

  /**
   * Rename the dashboard
   */
  rename(name: string): void {
    if (!name || name.trim().length === 0) {
      throw new DashboardValidationError('Dashboard name cannot be empty');
    }
    this._name = name.trim();
    this.markUpdated();
  }

  /**
   * Update the description
   */
  setDescription(description: string | null): void {
    this._description = description?.trim() || null;
    this.markUpdated();
  }

  // Validation

  /**
   * Validate the dashboard
   */
  validate(): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!this._name || this._name.trim().length === 0) {
      errors.push('Dashboard name is required');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  // Duplication

  /**
   * Create a duplicate of this dashboard with a new ID and name
   */
  duplicate(newName: string): Dashboard {
    return new Dashboard(createDashboardId(), newName.trim(), this._description, this._layout);
  }

  // Serialization

  /**
   * Serialize to plain object for persistence
   */
  toJSON(): {
    id: string;
    name: string;
    description: string | null;
    layout: DashboardLayoutJSON;
    createdAt: string;
    updatedAt: string;
  } {
    return {
      id: this.id,
      name: this._name,
      description: this._description,
      layout: this._layout.toJSON(),
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }
}
