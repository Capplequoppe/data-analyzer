import { AggregateRoot, ChartId, QueryId, createChartId } from '@domain/shared';

import {
  ChartOptions,
  ChartType,
  DataMapping,
  getChartTypeInfo,
  isValidChartType,
} from '../value-objects';

/**
 * Domain errors for Chart entity
 */
export class ChartValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ChartValidationError';
  }
}

export class InvalidChartError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidChartError';
  }
}

/**
 * Properties for creating a new Chart
 */
export interface CreateChartProps {
  name: string;
  description?: string | null;
  type: ChartType;
  queryId: QueryId;
  mapping?: DataMapping;
  options?: ChartOptions;
}

/**
 * Properties for reconstituting a Chart from persistence
 */
export interface ReconstitutChartProps {
  id: string;
  name: string;
  description: string | null;
  type: ChartType;
  queryId: string;
  mapping: ReturnType<DataMapping['toJSON']>;
  options: ReturnType<ChartOptions['toJSON']>;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Chart Entity (Aggregate Root)
 *
 * Represents a visualization chart that displays data from a query.
 * Contains chart type, data mapping, and appearance configuration.
 */
export class Chart extends AggregateRoot<ChartId> {
  private _name: string;
  private _description: string | null;
  private _type: ChartType;
  private _queryId: QueryId;
  private _mapping: DataMapping;
  private _options: ChartOptions;

  private constructor(
    id: ChartId,
    name: string,
    description: string | null,
    type: ChartType,
    queryId: QueryId,
    mapping: DataMapping,
    options: ChartOptions,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
    this._name = name;
    this._description = description;
    this._type = type;
    this._queryId = queryId;
    this._mapping = mapping;
    this._options = options;
  }

  // Accessors

  get name(): string {
    return this._name;
  }

  get description(): string | null {
    return this._description;
  }

  get type(): ChartType {
    return this._type;
  }

  get queryId(): QueryId {
    return this._queryId;
  }

  get mapping(): DataMapping {
    return this._mapping;
  }

  get options(): ChartOptions {
    return this._options;
  }

  /**
   * Get chart type metadata
   */
  get typeInfo() {
    return getChartTypeInfo(this._type);
  }

  /**
   * Check if the chart has complete and valid mapping
   */
  get hasMappingCompleted(): boolean {
    const validation = this._mapping.validateForChartType(this._type);
    return validation.valid;
  }

  // Factory methods

  /**
   * Create a new Chart
   */
  static create(props: CreateChartProps): Chart {
    // Validate name
    if (!props.name || props.name.trim().length === 0) {
      throw new ChartValidationError('Chart name cannot be empty');
    }

    // Validate chart type
    if (!isValidChartType(props.type)) {
      throw new ChartValidationError(`Invalid chart type: ${props.type}`);
    }

    // Validate queryId
    if (!props.queryId) {
      throw new ChartValidationError('Chart must have a query ID');
    }

    // Use provided options or create defaults for the chart type
    const options = props.options ?? ChartOptions.defaultFor(props.type);
    const mapping = props.mapping ?? DataMapping.empty();

    return new Chart(
      createChartId(),
      props.name.trim(),
      props.description?.trim() || null,
      props.type,
      props.queryId,
      mapping,
      options
    );
  }

  /**
   * Reconstitute a Chart from persistence
   */
  static reconstitute(props: ReconstitutChartProps): Chart {
    return new Chart(
      createChartId(props.id),
      props.name,
      props.description,
      props.type,
      props.queryId as QueryId,
      DataMapping.reconstitute(props.mapping),
      ChartOptions.reconstitute(props.options),
      props.createdAt,
      props.updatedAt
    );
  }

  // Mutation methods

  /**
   * Rename the chart
   */
  rename(name: string): void {
    if (!name || name.trim().length === 0) {
      throw new ChartValidationError('Chart name cannot be empty');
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

  /**
   * Change the chart type
   * Note: This may invalidate the current mapping
   */
  setType(type: ChartType): void {
    if (!isValidChartType(type)) {
      throw new ChartValidationError(`Invalid chart type: ${type}`);
    }

    if (this._type !== type) {
      this._type = type;
      // Reset type-specific options to defaults for new type
      this._options = ChartOptions.defaultFor(type);
      this.markUpdated();
    }
  }

  /**
   * Change the source query
   * Note: This may invalidate the current mapping
   */
  setQueryId(queryId: QueryId): void {
    if (!queryId) {
      throw new ChartValidationError('Chart must have a query ID');
    }
    if (this._queryId !== queryId) {
      this._queryId = queryId;
      // Reset mapping when query changes
      this._mapping = DataMapping.empty();
      this.markUpdated();
    }
  }

  /**
   * Update the data mapping
   */
  setMapping(mapping: DataMapping): void {
    this._mapping = mapping;
    this.markUpdated();
  }

  /**
   * Set the category field
   */
  setCategoryField(field: string | null): void {
    this._mapping = this._mapping.withCategoryField(field);
    this.markUpdated();
  }

  /**
   * Add a value field
   */
  addValueField(field: string, label?: string, color?: string | null): void {
    this._mapping = this._mapping.addValueField(field, label, color);
    this.markUpdated();
  }

  /**
   * Remove a value field
   */
  removeValueField(fieldName: string): void {
    this._mapping = this._mapping.removeValueField(fieldName);
    this.markUpdated();
  }

  /**
   * Set the series field
   */
  setSeriesField(field: string | null): void {
    this._mapping = this._mapping.withSeriesField(field);
    this.markUpdated();
  }

  /**
   * Set the size field
   */
  setSizeField(field: string | null): void {
    this._mapping = this._mapping.withSizeField(field);
    this.markUpdated();
  }

  /**
   * Set the color field
   */
  setColorField(field: string | null): void {
    this._mapping = this._mapping.withColorField(field);
    this.markUpdated();
  }

  /**
   * Update the chart options
   */
  setOptions(options: ChartOptions): void {
    this._options = options;
    this.markUpdated();
  }

  /**
   * Update title options
   */
  updateTitle(
    options: Partial<{
      text: string | null;
      show: boolean;
      position: 'top' | 'bottom';
    }>
  ): void {
    this._options = this._options.withTitle(options);
    this.markUpdated();
  }

  /**
   * Update legend options
   */
  updateLegend(
    options: Partial<{
      show: boolean;
      position: 'top' | 'bottom' | 'left' | 'right';
      orientation: 'horizontal' | 'vertical';
    }>
  ): void {
    this._options = this._options.withLegend(options);
    this.markUpdated();
  }

  /**
   * Set color palette
   */
  setColorPalette(paletteName: string): void {
    this._options = this._options.withColorPalette(paletteName);
    this.markUpdated();
  }

  /**
   * Set custom colors
   */
  setColors(colors: string[]): void {
    this._options = this._options.withColors(colors);
    this.markUpdated();
  }

  // Validation

  /**
   * Validate the chart configuration
   */
  validate(): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Validate name
    if (!this._name || this._name.trim().length === 0) {
      errors.push('Chart name is required');
    }

    // Validate query ID
    if (!this._queryId) {
      errors.push('Chart must have a query ID');
    }

    // Validate chart type
    if (!isValidChartType(this._type)) {
      errors.push(`Invalid chart type: ${this._type}`);
    }

    // Validate mapping for chart type
    const mappingValidation = this._mapping.validateForChartType(this._type);
    errors.push(...mappingValidation.errors);

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Check if the chart is ready to render
   */
  isReadyToRender(): boolean {
    return this.validate().valid;
  }

  /**
   * Create a duplicate of this chart with a new ID and name
   */
  duplicate(newName: string): Chart {
    return new Chart(
      createChartId(),
      newName.trim(),
      this._description,
      this._type,
      this._queryId,
      this._mapping,
      this._options
    );
  }

  /**
   * Serialize to plain object for persistence
   */
  toJSON(): {
    id: string;
    name: string;
    description: string | null;
    type: ChartType;
    queryId: string;
    mapping: ReturnType<DataMapping['toJSON']>;
    options: ReturnType<ChartOptions['toJSON']>;
    createdAt: string;
    updatedAt: string;
  } {
    return {
      id: this.id,
      name: this._name,
      description: this._description,
      type: this._type,
      queryId: this._queryId,
      mapping: this._mapping.toJSON(),
      options: this._options.toJSON(),
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }
}
