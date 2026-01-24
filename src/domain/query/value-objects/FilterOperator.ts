import { DataType } from '@domain/data-management/value-objects';

/**
 * Filter operators supported in queries
 */
export enum FilterOperator {
  // Comparison
  EQUALS = 'EQUALS',
  NOT_EQUALS = 'NOT_EQUALS',
  GREATER_THAN = 'GREATER_THAN',
  LESS_THAN = 'LESS_THAN',
  GREATER_OR_EQUAL = 'GREATER_OR_EQUAL',
  LESS_OR_EQUAL = 'LESS_OR_EQUAL',

  // Text
  CONTAINS = 'CONTAINS',
  NOT_CONTAINS = 'NOT_CONTAINS',
  STARTS_WITH = 'STARTS_WITH',
  ENDS_WITH = 'ENDS_WITH',

  // List
  IN = 'IN',
  NOT_IN = 'NOT_IN',

  // Null
  IS_NULL = 'IS_NULL',
  IS_NOT_NULL = 'IS_NOT_NULL',

  // Range
  BETWEEN = 'BETWEEN',
}

/**
 * Operator category for UI grouping
 */
export type OperatorCategory = 'comparison' | 'text' | 'list' | 'null' | 'range';

/**
 * Operator metadata for display and validation
 */
interface OperatorMetadata {
  label: string;
  requiresValue: boolean;
  valueType: 'single' | 'list' | 'range' | 'none';
  category: OperatorCategory;
  compatibleTypes: DataType[];
}

/**
 * Metadata for all filter operators
 */
const OPERATOR_METADATA: Record<FilterOperator, OperatorMetadata> = {
  [FilterOperator.EQUALS]: {
    label: 'equals',
    requiresValue: true,
    valueType: 'single',
    category: 'comparison',
    compatibleTypes: [
      DataType.TEXT,
      DataType.INTEGER,
      DataType.DECIMAL,
      DataType.BOOLEAN,
      DataType.DATE,
      DataType.TIMESTAMP,
    ],
  },
  [FilterOperator.NOT_EQUALS]: {
    label: 'does not equal',
    requiresValue: true,
    valueType: 'single',
    category: 'comparison',
    compatibleTypes: [
      DataType.TEXT,
      DataType.INTEGER,
      DataType.DECIMAL,
      DataType.BOOLEAN,
      DataType.DATE,
      DataType.TIMESTAMP,
    ],
  },
  [FilterOperator.GREATER_THAN]: {
    label: 'is greater than',
    requiresValue: true,
    valueType: 'single',
    category: 'comparison',
    compatibleTypes: [DataType.INTEGER, DataType.DECIMAL, DataType.DATE, DataType.TIMESTAMP],
  },
  [FilterOperator.LESS_THAN]: {
    label: 'is less than',
    requiresValue: true,
    valueType: 'single',
    category: 'comparison',
    compatibleTypes: [DataType.INTEGER, DataType.DECIMAL, DataType.DATE, DataType.TIMESTAMP],
  },
  [FilterOperator.GREATER_OR_EQUAL]: {
    label: 'is at least',
    requiresValue: true,
    valueType: 'single',
    category: 'comparison',
    compatibleTypes: [DataType.INTEGER, DataType.DECIMAL, DataType.DATE, DataType.TIMESTAMP],
  },
  [FilterOperator.LESS_OR_EQUAL]: {
    label: 'is at most',
    requiresValue: true,
    valueType: 'single',
    category: 'comparison',
    compatibleTypes: [DataType.INTEGER, DataType.DECIMAL, DataType.DATE, DataType.TIMESTAMP],
  },
  [FilterOperator.CONTAINS]: {
    label: 'contains',
    requiresValue: true,
    valueType: 'single',
    category: 'text',
    compatibleTypes: [DataType.TEXT],
  },
  [FilterOperator.NOT_CONTAINS]: {
    label: 'does not contain',
    requiresValue: true,
    valueType: 'single',
    category: 'text',
    compatibleTypes: [DataType.TEXT],
  },
  [FilterOperator.STARTS_WITH]: {
    label: 'starts with',
    requiresValue: true,
    valueType: 'single',
    category: 'text',
    compatibleTypes: [DataType.TEXT],
  },
  [FilterOperator.ENDS_WITH]: {
    label: 'ends with',
    requiresValue: true,
    valueType: 'single',
    category: 'text',
    compatibleTypes: [DataType.TEXT],
  },
  [FilterOperator.IN]: {
    label: 'is one of',
    requiresValue: true,
    valueType: 'list',
    category: 'list',
    compatibleTypes: [
      DataType.TEXT,
      DataType.INTEGER,
      DataType.DECIMAL,
      DataType.BOOLEAN,
      DataType.DATE,
      DataType.TIMESTAMP,
    ],
  },
  [FilterOperator.NOT_IN]: {
    label: 'is not one of',
    requiresValue: true,
    valueType: 'list',
    category: 'list',
    compatibleTypes: [
      DataType.TEXT,
      DataType.INTEGER,
      DataType.DECIMAL,
      DataType.BOOLEAN,
      DataType.DATE,
      DataType.TIMESTAMP,
    ],
  },
  [FilterOperator.IS_NULL]: {
    label: 'is empty',
    requiresValue: false,
    valueType: 'none',
    category: 'null',
    compatibleTypes: [
      DataType.TEXT,
      DataType.INTEGER,
      DataType.DECIMAL,
      DataType.BOOLEAN,
      DataType.DATE,
      DataType.TIMESTAMP,
    ],
  },
  [FilterOperator.IS_NOT_NULL]: {
    label: 'is not empty',
    requiresValue: false,
    valueType: 'none',
    category: 'null',
    compatibleTypes: [
      DataType.TEXT,
      DataType.INTEGER,
      DataType.DECIMAL,
      DataType.BOOLEAN,
      DataType.DATE,
      DataType.TIMESTAMP,
    ],
  },
  [FilterOperator.BETWEEN]: {
    label: 'is between',
    requiresValue: true,
    valueType: 'range',
    category: 'range',
    compatibleTypes: [DataType.INTEGER, DataType.DECIMAL, DataType.DATE, DataType.TIMESTAMP],
  },
};

/**
 * Get the display label for an operator
 */
export function getOperatorLabel(operator: FilterOperator): string {
  return OPERATOR_METADATA[operator].label;
}

/**
 * Check if an operator requires a value
 */
export function operatorRequiresValue(operator: FilterOperator): boolean {
  return OPERATOR_METADATA[operator].requiresValue;
}

/**
 * Get the value type for an operator
 */
export function getOperatorValueType(
  operator: FilterOperator
): 'single' | 'list' | 'range' | 'none' {
  return OPERATOR_METADATA[operator].valueType;
}

/**
 * Check if an operator is a list operator (IN, NOT_IN)
 */
export function isListOperator(operator: FilterOperator): boolean {
  return OPERATOR_METADATA[operator].valueType === 'list';
}

/**
 * Check if an operator is a range operator (BETWEEN)
 */
export function isRangeOperator(operator: FilterOperator): boolean {
  return OPERATOR_METADATA[operator].valueType === 'range';
}

/**
 * Get the category of an operator
 */
export function getOperatorCategory(operator: FilterOperator): OperatorCategory {
  return OPERATOR_METADATA[operator].category;
}

/**
 * Check if an operator is compatible with a data type
 */
export function isOperatorCompatibleWithType(
  operator: FilterOperator,
  dataType: DataType
): boolean {
  return OPERATOR_METADATA[operator].compatibleTypes.includes(dataType);
}

/**
 * Get all operators compatible with a data type
 */
export function getOperatorsForDataType(dataType: DataType): FilterOperator[] {
  return Object.entries(OPERATOR_METADATA)
    .filter(([_, meta]) => meta.compatibleTypes.includes(dataType))
    .map(([op]) => op as FilterOperator);
}

/**
 * Get operators grouped by category for a data type
 */
export function getOperatorsGroupedByCategory(
  dataType: DataType
): Record<OperatorCategory, FilterOperator[]> {
  const compatible = getOperatorsForDataType(dataType);
  const grouped: Record<OperatorCategory, FilterOperator[]> = {
    comparison: [],
    text: [],
    list: [],
    null: [],
    range: [],
  };

  for (const op of compatible) {
    const category = OPERATOR_METADATA[op].category;
    grouped[category].push(op);
  }

  return grouped;
}

/**
 * Get all filter operators
 */
export function getAllFilterOperators(): FilterOperator[] {
  return Object.values(FilterOperator);
}
