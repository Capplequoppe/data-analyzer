import { DataType } from '@domain/data-management/value-objects';
import { ValueObject } from '@domain/shared/ValueObject';

import { ColumnReference } from './ColumnReference';
import {
  FilterOperator,
  getOperatorValueType,
  isOperatorCompatibleWithType,
  operatorRequiresValue,
} from './FilterOperator';
import { FilterValue, filterValueToJSON, filterValueFromJSON, createNoValue } from './FilterValue';
import { LogicalOperator } from './LogicalOperator';

// Generate unique IDs for filters
function generateFilterId(): string {
  return `filter-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Filter validation error
 */
export class FilterValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FilterValidationError';
  }
}

/**
 * Properties for Filter value object
 */
interface FilterProps {
  id: string;
  column: ColumnReference;
  operator: FilterOperator;
  value: FilterValue;
  logicalOperator: LogicalOperator;
}

/**
 * Create filter properties
 */
export interface CreateFilterProps {
  id?: string;
  column: ColumnReference;
  operator: FilterOperator;
  value: FilterValue;
  logicalOperator?: LogicalOperator;
  columnDataType?: DataType;
}

/**
 * Filter value object
 *
 * Represents a filter condition in a query.
 * Combines a column reference, an operator, and a value.
 */
export class Filter extends ValueObject<FilterProps> {
  private constructor(props: FilterProps) {
    super(props);
  }

  get id(): string {
    return this.props.id;
  }

  get column(): ColumnReference {
    return this.props.column;
  }

  get operator(): FilterOperator {
    return this.props.operator;
  }

  get value(): FilterValue {
    return this.props.value;
  }

  get logicalOperator(): LogicalOperator {
    return this.props.logicalOperator;
  }

  /**
   * Create a new Filter
   */
  static create(props: CreateFilterProps): Filter {
    const id = props.id ?? generateFilterId();
    const logicalOperator = props.logicalOperator ?? LogicalOperator.AND;

    // Validate operator/value combination
    const expectedValueType = getOperatorValueType(props.operator);
    const requiresValue = operatorRequiresValue(props.operator);

    if (requiresValue && props.value.type === 'none') {
      throw new FilterValidationError(`Operator '${props.operator}' requires a value`);
    }

    if (!requiresValue && props.value.type !== 'none') {
      // Auto-convert to no-value for null operators
      return new Filter({
        id,
        column: props.column,
        operator: props.operator,
        value: createNoValue(),
        logicalOperator,
      });
    }

    // Validate value type matches operator expectation
    if (requiresValue) {
      if (expectedValueType === 'single' && props.value.type !== 'single') {
        throw new FilterValidationError(
          `Operator '${props.operator}' requires a single value, got '${props.value.type}'`
        );
      }
      if (expectedValueType === 'list' && props.value.type !== 'list') {
        throw new FilterValidationError(
          `Operator '${props.operator}' requires a list value, got '${props.value.type}'`
        );
      }
      if (expectedValueType === 'range' && props.value.type !== 'range') {
        throw new FilterValidationError(
          `Operator '${props.operator}' requires a range value, got '${props.value.type}'`
        );
      }
    }

    // Validate operator compatibility with column type if provided
    if (props.columnDataType) {
      if (!isOperatorCompatibleWithType(props.operator, props.columnDataType)) {
        throw new FilterValidationError(
          `Operator '${props.operator}' is not compatible with column type '${props.columnDataType}'`
        );
      }
    }

    // Validate range order
    if (props.value.type === 'range') {
      const { from, to } = props.value;
      if (from !== null && to !== null) {
        if (typeof from === 'number' && typeof to === 'number' && from > to) {
          throw new FilterValidationError(
            `Range 'from' value (${from}) must be less than or equal to 'to' value (${to})`
          );
        }
        if (from instanceof Date && to instanceof Date && from > to) {
          throw new FilterValidationError(`Range 'from' date must be before or equal to 'to' date`);
        }
      }
    }

    return new Filter({
      id,
      column: props.column,
      operator: props.operator,
      value: props.value,
      logicalOperator,
    });
  }

  /**
   * Reconstitute a Filter from persistence
   */
  static reconstitute(json: {
    id: string;
    column: ReturnType<ColumnReference['toJSON']>;
    operator: FilterOperator;
    value: unknown;
    logicalOperator: LogicalOperator;
  }): Filter {
    const column = ColumnReference.create(
      json.column.tableId as Parameters<typeof ColumnReference.create>[0],
      json.column.columnName,
      json.column.tableAlias
    );

    return new Filter({
      id: json.id,
      column,
      operator: json.operator,
      value: filterValueFromJSON(json.value),
      logicalOperator: json.logicalOperator,
    });
  }

  /**
   * Create a copy with a different operator
   */
  withOperator(operator: FilterOperator): Filter {
    // If the new operator requires a different value type, we need to handle that
    const newValueType = getOperatorValueType(operator);
    let newValue = this.props.value;

    if (newValueType === 'none') {
      newValue = createNoValue();
    } else if (this.props.value.type !== newValueType) {
      // Can't automatically convert value types
      throw new FilterValidationError(
        `Cannot change operator: value type mismatch. Current value is '${this.props.value.type}', new operator requires '${newValueType}'`
      );
    }

    return new Filter({
      ...this.props,
      operator,
      value: newValue,
    });
  }

  /**
   * Create a copy with a different value
   */
  withValue(value: FilterValue): Filter {
    return Filter.create({
      id: this.props.id,
      column: this.props.column,
      operator: this.props.operator,
      value,
      logicalOperator: this.props.logicalOperator,
    });
  }

  /**
   * Create a copy with a different logical operator
   */
  withLogicalOperator(logicalOperator: LogicalOperator): Filter {
    return new Filter({
      ...this.props,
      logicalOperator,
    });
  }

  protected getEqualityComponents(): unknown[] {
    return [
      this.props.id,
      this.props.column,
      this.props.operator,
      this.props.value,
      this.props.logicalOperator,
    ];
  }

  /**
   * Serialize to plain object
   */
  toJSON(): {
    id: string;
    column: ReturnType<ColumnReference['toJSON']>;
    operator: FilterOperator;
    value: unknown;
    logicalOperator: LogicalOperator;
  } {
    return {
      id: this.props.id,
      column: this.props.column.toJSON(),
      operator: this.props.operator,
      value: filterValueToJSON(this.props.value),
      logicalOperator: this.props.logicalOperator,
    };
  }

  /**
   * Get a human-readable description of this filter
   */
  getDescription(): string {
    const columnName = this.props.column.columnName;
    const operatorLabels: Record<FilterOperator, string> = {
      [FilterOperator.EQUALS]: 'equals',
      [FilterOperator.NOT_EQUALS]: 'does not equal',
      [FilterOperator.GREATER_THAN]: 'is greater than',
      [FilterOperator.LESS_THAN]: 'is less than',
      [FilterOperator.GREATER_OR_EQUAL]: 'is at least',
      [FilterOperator.LESS_OR_EQUAL]: 'is at most',
      [FilterOperator.CONTAINS]: 'contains',
      [FilterOperator.NOT_CONTAINS]: 'does not contain',
      [FilterOperator.STARTS_WITH]: 'starts with',
      [FilterOperator.ENDS_WITH]: 'ends with',
      [FilterOperator.IN]: 'is one of',
      [FilterOperator.NOT_IN]: 'is not one of',
      [FilterOperator.IS_NULL]: 'is empty',
      [FilterOperator.IS_NOT_NULL]: 'is not empty',
      [FilterOperator.BETWEEN]: 'is between',
    };

    const opLabel = operatorLabels[this.props.operator];

    if (this.props.value.type === 'none') {
      return `${columnName} ${opLabel}`;
    }

    if (this.props.value.type === 'single') {
      const val = this.props.value.value;
      const valStr = val instanceof Date ? val.toLocaleDateString() : String(val);
      return `${columnName} ${opLabel} ${valStr}`;
    }

    if (this.props.value.type === 'list') {
      const vals = this.props.value.values.map((v) =>
        v instanceof Date ? v.toLocaleDateString() : String(v)
      );
      return `${columnName} ${opLabel} [${vals.join(', ')}]`;
    }

    if (this.props.value.type === 'range') {
      const from = this.props.value.from;
      const to = this.props.value.to;
      const fromStr = from instanceof Date ? from.toLocaleDateString() : String(from);
      const toStr = to instanceof Date ? to.toLocaleDateString() : String(to);
      return `${columnName} ${opLabel} ${fromStr} and ${toStr}`;
    }

    return `${columnName} ${opLabel}`;
  }
}
