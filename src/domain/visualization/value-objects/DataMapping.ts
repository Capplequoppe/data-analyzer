import { ValueObject } from '@domain/shared';

import { ChartType, getChartTypeInfo } from './ChartType';

/**
 * ValueFieldMapping - maps a query column to a chart value
 */
export interface ValueFieldMappingProps {
  field: string;
  label: string;
  color: string | null;
}

export class ValueFieldMapping extends ValueObject<ValueFieldMappingProps> {
  private constructor(props: ValueFieldMappingProps) {
    super(props);
  }

  get field(): string {
    return this.props.field;
  }

  get label(): string {
    return this.props.label;
  }

  get color(): string | null {
    return this.props.color;
  }

  static create(field: string, label?: string, color?: string | null): ValueFieldMapping {
    if (!field || field.trim().length === 0) {
      throw new Error('Value field mapping requires a field name');
    }

    return new ValueFieldMapping({
      field: field.trim(),
      label: (label?.trim() || field).trim(),
      color: color ?? null,
    });
  }

  withLabel(label: string): ValueFieldMapping {
    return new ValueFieldMapping({
      ...this.props,
      label: label.trim(),
    });
  }

  withColor(color: string | null): ValueFieldMapping {
    return new ValueFieldMapping({
      ...this.props,
      color,
    });
  }

  protected getEqualityComponents(): unknown[] {
    return [this.props.field, this.props.label, this.props.color];
  }

  toJSON(): ValueFieldMappingProps {
    return { ...this.props };
  }
}

/**
 * DataMapping - maps query result columns to chart dimensions
 */
export interface DataMappingProps {
  categoryField: string | null;
  valueFields: ValueFieldMapping[];
  seriesField: string | null;
  sizeField: string | null;
  colorField: string | null;
}

export class DataMappingValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DataMappingValidationError';
  }
}

export class DataMapping extends ValueObject<DataMappingProps> {
  private constructor(props: DataMappingProps) {
    super(props);
  }

  get categoryField(): string | null {
    return this.props.categoryField;
  }

  get valueFields(): readonly ValueFieldMapping[] {
    return [...this.props.valueFields];
  }

  get seriesField(): string | null {
    return this.props.seriesField;
  }

  get sizeField(): string | null {
    return this.props.sizeField;
  }

  get colorField(): string | null {
    return this.props.colorField;
  }

  /**
   * Create a new DataMapping
   */
  static create(props: {
    categoryField?: string | null;
    valueFields: Array<{ field: string; label?: string; color?: string | null }>;
    seriesField?: string | null;
    sizeField?: string | null;
    colorField?: string | null;
  }): DataMapping {
    const valueFieldMappings = props.valueFields.map((vf) =>
      ValueFieldMapping.create(vf.field, vf.label, vf.color)
    );

    return new DataMapping({
      categoryField: props.categoryField?.trim() || null,
      valueFields: valueFieldMappings,
      seriesField: props.seriesField?.trim() || null,
      sizeField: props.sizeField?.trim() || null,
      colorField: props.colorField?.trim() || null,
    });
  }

  /**
   * Create an empty DataMapping
   */
  static empty(): DataMapping {
    return new DataMapping({
      categoryField: null,
      valueFields: [],
      seriesField: null,
      sizeField: null,
      colorField: null,
    });
  }

  /**
   * Reconstitute from persistence
   */
  static reconstitute(data: {
    categoryField: string | null;
    valueFields: ValueFieldMappingProps[];
    seriesField: string | null;
    sizeField: string | null;
    colorField: string | null;
  }): DataMapping {
    const valueFieldMappings = data.valueFields.map((vf) =>
      ValueFieldMapping.create(vf.field, vf.label, vf.color)
    );

    return new DataMapping({
      categoryField: data.categoryField,
      valueFields: valueFieldMappings,
      seriesField: data.seriesField,
      sizeField: data.sizeField,
      colorField: data.colorField,
    });
  }

  /**
   * Validate the mapping for a specific chart type
   */
  validateForChartType(chartType: ChartType): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    const info = getChartTypeInfo(chartType);

    // Check category field
    if (info.requiresCategory && !this.props.categoryField) {
      errors.push(`${info.label} requires a category field`);
    }

    // Check value fields count
    if (this.props.valueFields.length < info.minValueFields) {
      errors.push(
        `${info.label} requires at least ${info.minValueFields} value field(s), got ${this.props.valueFields.length}`
      );
    }

    if (info.maxValueFields !== null && this.props.valueFields.length > info.maxValueFields) {
      errors.push(
        `${info.label} allows at most ${info.maxValueFields} value field(s), got ${this.props.valueFields.length}`
      );
    }

    // Scatter chart specific validation
    if (chartType === ChartType.SCATTER && this.props.valueFields.length !== 2) {
      errors.push('Scatter chart requires exactly 2 value fields (X and Y coordinates)');
    }

    // Heatmap specific validation
    if (chartType === ChartType.HEATMAP && !this.props.seriesField) {
      errors.push('Heatmap requires a series field (Y-axis categories)');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Set the category field
   */
  withCategoryField(field: string | null): DataMapping {
    return new DataMapping({
      ...this.props,
      categoryField: field?.trim() || null,
    });
  }

  /**
   * Add a value field
   */
  addValueField(field: string, label?: string, color?: string | null): DataMapping {
    return new DataMapping({
      ...this.props,
      valueFields: [...this.props.valueFields, ValueFieldMapping.create(field, label, color)],
    });
  }

  /**
   * Remove a value field by field name
   */
  removeValueField(fieldName: string): DataMapping {
    return new DataMapping({
      ...this.props,
      valueFields: this.props.valueFields.filter((vf) => vf.field !== fieldName),
    });
  }

  /**
   * Update a value field
   */
  updateValueField(
    fieldName: string,
    updates: { label?: string; color?: string | null }
  ): DataMapping {
    return new DataMapping({
      ...this.props,
      valueFields: this.props.valueFields.map((vf) => {
        if (vf.field === fieldName) {
          let updated = vf;
          if (updates.label !== undefined) {
            updated = updated.withLabel(updates.label);
          }
          if (updates.color !== undefined) {
            updated = updated.withColor(updates.color);
          }
          return updated;
        }
        return vf;
      }),
    });
  }

  /**
   * Set the series field
   */
  withSeriesField(field: string | null): DataMapping {
    return new DataMapping({
      ...this.props,
      seriesField: field?.trim() || null,
    });
  }

  /**
   * Set the size field
   */
  withSizeField(field: string | null): DataMapping {
    return new DataMapping({
      ...this.props,
      sizeField: field?.trim() || null,
    });
  }

  /**
   * Set the color field
   */
  withColorField(field: string | null): DataMapping {
    return new DataMapping({
      ...this.props,
      colorField: field?.trim() || null,
    });
  }

  protected getEqualityComponents(): unknown[] {
    return [
      this.props.categoryField,
      this.props.valueFields.map((vf) => vf.toJSON()),
      this.props.seriesField,
      this.props.sizeField,
      this.props.colorField,
    ];
  }

  toJSON(): {
    categoryField: string | null;
    valueFields: ValueFieldMappingProps[];
    seriesField: string | null;
    sizeField: string | null;
    colorField: string | null;
  } {
    return {
      categoryField: this.props.categoryField,
      valueFields: this.props.valueFields.map((vf) => vf.toJSON()),
      seriesField: this.props.seriesField,
      sizeField: this.props.sizeField,
      colorField: this.props.colorField,
    };
  }
}
