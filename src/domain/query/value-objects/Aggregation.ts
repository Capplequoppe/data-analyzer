import { DataType } from '@domain/data-management/value-objects';
import { ValueObject } from '@domain/shared/ValueObject';

import {
  AggregateFunction,
  functionRequiresColumn,
  isFunctionCompatibleWithType,
  getAggregateFunctionLabel,
} from './AggregateFunction';
import { ColumnReference } from './ColumnReference';

// Generate unique IDs for aggregations
function generateAggregationId(): string {
  return `agg-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Aggregation validation error
 */
export class AggregationValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AggregationValidationError';
  }
}

/**
 * Options for aggregation (currently for custom percentile values)
 */
export interface AggregationOptions {
  percentile?: number;
  distinct?: boolean;
}

/**
 * Properties for Aggregation value object
 */
interface AggregationProps {
  id: string;
  function: AggregateFunction;
  column: ColumnReference | null;
  alias: string;
  options: AggregationOptions | null;
}

/**
 * Create aggregation properties
 */
export interface CreateAggregationProps {
  id?: string;
  function: AggregateFunction;
  column?: ColumnReference | null;
  alias?: string;
  options?: AggregationOptions | null;
  columnDataType?: DataType;
}

/**
 * Aggregation value object
 *
 * Represents an aggregate operation in a query.
 * Combines a function, optional column, and alias.
 */
export class Aggregation extends ValueObject<AggregationProps> {
  private constructor(props: AggregationProps) {
    super(props);
  }

  get id(): string {
    return this.props.id;
  }

  get function(): AggregateFunction {
    return this.props.function;
  }

  get column(): ColumnReference | null {
    return this.props.column;
  }

  get alias(): string {
    return this.props.alias;
  }

  get options(): AggregationOptions | null {
    return this.props.options;
  }

  /**
   * Check if this is a COUNT(*) aggregation
   */
  get isCountAll(): boolean {
    return this.props.function === AggregateFunction.COUNT && this.props.column === null;
  }

  /**
   * Create a new Aggregation
   */
  static create(props: CreateAggregationProps): Aggregation {
    const id = props.id ?? generateAggregationId();
    const column = props.column ?? null;
    const options = props.options ?? null;

    // Validate column requirement
    if (functionRequiresColumn(props.function) && column === null) {
      throw new AggregationValidationError(`Function '${props.function}' requires a column`);
    }

    // Validate column compatibility with function
    if (column !== null && props.columnDataType) {
      if (!isFunctionCompatibleWithType(props.function, props.columnDataType)) {
        throw new AggregationValidationError(
          `Function '${props.function}' is not compatible with column type '${props.columnDataType}'`
        );
      }
    }

    // Generate alias if not provided
    let alias = props.alias?.trim();
    if (!alias) {
      alias = Aggregation.generateAlias(props.function, column);
    }

    // Validate alias format
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(alias)) {
      throw new AggregationValidationError(
        `Invalid alias: '${alias}'. Alias must start with a letter or underscore and contain only letters, numbers, and underscores.`
      );
    }

    return new Aggregation({
      id,
      function: props.function,
      column,
      alias,
      options,
    });
  }

  /**
   * Reconstitute an Aggregation from persistence
   */
  static reconstitute(json: {
    id: string;
    function: AggregateFunction;
    column: ReturnType<ColumnReference['toJSON']> | null;
    alias: string;
    options: AggregationOptions | null;
  }): Aggregation {
    const column = json.column
      ? ColumnReference.create(
          json.column.tableId as Parameters<typeof ColumnReference.create>[0],
          json.column.columnName,
          json.column.tableAlias
        )
      : null;

    return new Aggregation({
      id: json.id,
      function: json.function,
      column,
      alias: json.alias,
      options: json.options,
    });
  }

  /**
   * Generate an alias from function and column
   */
  private static generateAlias(fn: AggregateFunction, column: ColumnReference | null): string {
    const fnName = fn.toLowerCase().replace(/_/g, '');

    if (column === null) {
      // COUNT(*) case
      if (fn === AggregateFunction.COUNT) {
        return 'count_all';
      }
      return fnName;
    }

    const colName = column.columnName.toLowerCase().replace(/[^a-z0-9]/g, '_');
    return `${fnName}_${colName}`;
  }

  /**
   * Create a copy with a different alias
   */
  withAlias(alias: string): Aggregation {
    return Aggregation.create({
      id: this.props.id,
      function: this.props.function,
      column: this.props.column,
      alias,
      options: this.props.options,
    });
  }

  /**
   * Create a copy with a different column
   */
  withColumn(column: ColumnReference | null, columnDataType?: DataType): Aggregation {
    return Aggregation.create({
      id: this.props.id,
      function: this.props.function,
      column,
      alias: this.props.alias,
      options: this.props.options,
      columnDataType,
    });
  }

  protected getEqualityComponents(): unknown[] {
    return [
      this.props.id,
      this.props.function,
      this.props.column,
      this.props.alias,
      this.props.options,
    ];
  }

  /**
   * Serialize to plain object
   */
  toJSON(): {
    id: string;
    function: AggregateFunction;
    column: ReturnType<ColumnReference['toJSON']> | null;
    alias: string;
    options: AggregationOptions | null;
  } {
    return {
      id: this.props.id,
      function: this.props.function,
      column: this.props.column ? this.props.column.toJSON() : null,
      alias: this.props.alias,
      options: this.props.options,
    };
  }

  /**
   * Get a preview of this aggregation (e.g., "AVG(mrr)")
   */
  getPreview(): string {
    const fnLabel = getAggregateFunctionLabel(this.props.function);

    if (this.props.column === null) {
      if (this.props.function === AggregateFunction.COUNT) {
        return 'COUNT(*)';
      }
      return fnLabel.toUpperCase();
    }

    return `${fnLabel.toUpperCase()}(${this.props.column.columnName})`;
  }

  /**
   * Get a human-readable description
   */
  getDescription(): string {
    const fnLabel = getAggregateFunctionLabel(this.props.function);

    if (this.props.column === null) {
      if (this.props.function === AggregateFunction.COUNT) {
        return 'Count of all rows';
      }
      return fnLabel;
    }

    return `${fnLabel} of ${this.props.column.columnName}`;
  }
}
