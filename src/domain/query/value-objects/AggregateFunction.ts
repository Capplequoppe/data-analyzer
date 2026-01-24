import { DataType, isNumericType } from '@domain/data-management/value-objects';

/**
 * Aggregate functions supported in queries
 */
export enum AggregateFunction {
  // Basic
  COUNT = 'COUNT',
  COUNT_DISTINCT = 'COUNT_DISTINCT',
  APPROX_COUNT_DISTINCT = 'APPROX_COUNT_DISTINCT',
  SUM = 'SUM',
  AVG = 'AVG',
  MIN = 'MIN',
  MAX = 'MAX',

  // Percentiles
  MEDIAN = 'MEDIAN',
  PERCENTILE_50 = 'PERCENTILE_50',
  PERCENTILE_75 = 'PERCENTILE_75',
  PERCENTILE_90 = 'PERCENTILE_90',
  PERCENTILE_95 = 'PERCENTILE_95',
  PERCENTILE_99 = 'PERCENTILE_99',
  APPROX_PERCENTILE_95 = 'APPROX_PERCENTILE_95',

  // Statistical
  STDDEV = 'STDDEV',
  VARIANCE = 'VARIANCE',
}

/**
 * Aggregate function category for UI grouping
 */
export type AggregateFunctionCategory = 'basic' | 'percentile' | 'statistical';

/**
 * Metadata for aggregate functions
 */
interface FunctionMetadata {
  label: string;
  description: string;
  requiresColumn: boolean;
  requiresNumeric: boolean;
  category: AggregateFunctionCategory;
  percentileValue?: number;
}

/**
 * Metadata for all aggregate functions
 */
const FUNCTION_METADATA: Record<AggregateFunction, FunctionMetadata> = {
  [AggregateFunction.COUNT]: {
    label: 'Count',
    description: 'Count all rows or non-null values',
    requiresColumn: false,
    requiresNumeric: false,
    category: 'basic',
  },
  [AggregateFunction.COUNT_DISTINCT]: {
    label: 'Count Distinct',
    description: 'Count unique values',
    requiresColumn: true,
    requiresNumeric: false,
    category: 'basic',
  },
  [AggregateFunction.APPROX_COUNT_DISTINCT]: {
    label: 'Approx Count Distinct',
    description: 'Fast approximate count of unique values (~1% error)',
    requiresColumn: true,
    requiresNumeric: false,
    category: 'basic',
  },
  [AggregateFunction.SUM]: {
    label: 'Sum',
    description: 'Sum of all values',
    requiresColumn: true,
    requiresNumeric: true,
    category: 'basic',
  },
  [AggregateFunction.AVG]: {
    label: 'Average',
    description: 'Mean of all values',
    requiresColumn: true,
    requiresNumeric: true,
    category: 'basic',
  },
  [AggregateFunction.MIN]: {
    label: 'Minimum',
    description: 'Smallest value',
    requiresColumn: true,
    requiresNumeric: false,
    category: 'basic',
  },
  [AggregateFunction.MAX]: {
    label: 'Maximum',
    description: 'Largest value',
    requiresColumn: true,
    requiresNumeric: false,
    category: 'basic',
  },
  [AggregateFunction.MEDIAN]: {
    label: 'Median',
    description: 'Middle value (50th percentile)',
    requiresColumn: true,
    requiresNumeric: true,
    category: 'percentile',
    percentileValue: 0.5,
  },
  [AggregateFunction.PERCENTILE_50]: {
    label: 'P50 (Median)',
    description: '50th percentile',
    requiresColumn: true,
    requiresNumeric: true,
    category: 'percentile',
    percentileValue: 0.5,
  },
  [AggregateFunction.PERCENTILE_75]: {
    label: 'P75',
    description: '75th percentile',
    requiresColumn: true,
    requiresNumeric: true,
    category: 'percentile',
    percentileValue: 0.75,
  },
  [AggregateFunction.PERCENTILE_90]: {
    label: 'P90',
    description: '90th percentile',
    requiresColumn: true,
    requiresNumeric: true,
    category: 'percentile',
    percentileValue: 0.9,
  },
  [AggregateFunction.PERCENTILE_95]: {
    label: 'P95',
    description: '95th percentile - typical maximum excluding outliers',
    requiresColumn: true,
    requiresNumeric: true,
    category: 'percentile',
    percentileValue: 0.95,
  },
  [AggregateFunction.PERCENTILE_99]: {
    label: 'P99',
    description: '99th percentile',
    requiresColumn: true,
    requiresNumeric: true,
    category: 'percentile',
    percentileValue: 0.99,
  },
  [AggregateFunction.APPROX_PERCENTILE_95]: {
    label: 'Approx P95',
    description: 'Fast approximate 95th percentile for large datasets',
    requiresColumn: true,
    requiresNumeric: true,
    category: 'percentile',
    percentileValue: 0.95,
  },
  [AggregateFunction.STDDEV]: {
    label: 'Std Deviation',
    description: 'Standard deviation of values',
    requiresColumn: true,
    requiresNumeric: true,
    category: 'statistical',
  },
  [AggregateFunction.VARIANCE]: {
    label: 'Variance',
    description: 'Statistical variance',
    requiresColumn: true,
    requiresNumeric: true,
    category: 'statistical',
  },
};

/**
 * Get the display label for an aggregate function
 */
export function getAggregateFunctionLabel(fn: AggregateFunction): string {
  return FUNCTION_METADATA[fn].label;
}

/**
 * Get the description for an aggregate function
 */
export function getAggregateFunctionDescription(fn: AggregateFunction): string {
  return FUNCTION_METADATA[fn].description;
}

/**
 * Check if an aggregate function requires a column
 */
export function functionRequiresColumn(fn: AggregateFunction): boolean {
  return FUNCTION_METADATA[fn].requiresColumn;
}

/**
 * Check if an aggregate function requires a numeric column
 */
export function functionRequiresNumeric(fn: AggregateFunction): boolean {
  return FUNCTION_METADATA[fn].requiresNumeric;
}

/**
 * Get the category of an aggregate function
 */
export function getAggregateFunctionCategory(fn: AggregateFunction): AggregateFunctionCategory {
  return FUNCTION_METADATA[fn].category;
}

/**
 * Get the percentile value for a percentile function
 */
export function getPercentileValue(fn: AggregateFunction): number | undefined {
  return FUNCTION_METADATA[fn].percentileValue;
}

/**
 * Check if an aggregate function is a percentile function
 */
export function isPercentileFunction(fn: AggregateFunction): boolean {
  return FUNCTION_METADATA[fn].percentileValue !== undefined;
}

/**
 * Check if an aggregate function is compatible with a data type
 */
export function isFunctionCompatibleWithType(fn: AggregateFunction, dataType: DataType): boolean {
  // COUNT is compatible with all types (or no column for COUNT(*))
  if (fn === AggregateFunction.COUNT) {
    return true;
  }

  // COUNT_DISTINCT and APPROX_COUNT_DISTINCT work with all types
  if (fn === AggregateFunction.COUNT_DISTINCT || fn === AggregateFunction.APPROX_COUNT_DISTINCT) {
    return true;
  }

  // MIN/MAX work with orderable types (all except boolean)
  if (fn === AggregateFunction.MIN || fn === AggregateFunction.MAX) {
    return dataType !== DataType.BOOLEAN;
  }

  // Numeric functions require numeric types
  if (FUNCTION_METADATA[fn].requiresNumeric) {
    return isNumericType(dataType);
  }

  return true;
}

/**
 * Get all aggregate functions compatible with a data type
 */
export function getFunctionsForDataType(dataType: DataType): AggregateFunction[] {
  return Object.values(AggregateFunction).filter((fn) =>
    isFunctionCompatibleWithType(fn, dataType)
  );
}

/**
 * Get aggregate functions grouped by category
 */
export function getFunctionsGroupedByCategory(): Record<
  AggregateFunctionCategory,
  AggregateFunction[]
> {
  const grouped: Record<AggregateFunctionCategory, AggregateFunction[]> = {
    basic: [],
    percentile: [],
    statistical: [],
  };

  for (const fn of Object.values(AggregateFunction)) {
    const category = FUNCTION_METADATA[fn].category;
    grouped[category].push(fn);
  }

  return grouped;
}

/**
 * Get all aggregate functions
 */
export function getAllAggregateFunctions(): AggregateFunction[] {
  return Object.values(AggregateFunction);
}
