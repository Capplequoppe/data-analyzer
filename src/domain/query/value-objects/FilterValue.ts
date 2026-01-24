/**
 * Single filter value types
 */
export type SingleValueType = string | number | boolean | Date | null;

/**
 * Single filter value
 */
export interface SingleFilterValue {
  type: 'single';
  value: SingleValueType;
}

/**
 * List filter value (for IN, NOT_IN operators)
 */
export interface ListFilterValue {
  type: 'list';
  values: SingleValueType[];
}

/**
 * Range filter value (for BETWEEN operator)
 */
export interface RangeFilterValue {
  type: 'range';
  from: SingleValueType;
  to: SingleValueType;
}

/**
 * No value (for IS_NULL, IS_NOT_NULL operators)
 */
export interface NoFilterValue {
  type: 'none';
}

/**
 * Union type for all filter value types
 */
export type FilterValue = SingleFilterValue | ListFilterValue | RangeFilterValue | NoFilterValue;

/**
 * Create a single filter value
 */
export function createSingleValue(value: SingleValueType): SingleFilterValue {
  return { type: 'single', value };
}

/**
 * Create a list filter value
 */
export function createListValue(values: SingleValueType[]): ListFilterValue {
  if (!Array.isArray(values) || values.length === 0) {
    throw new Error('List value must be a non-empty array');
  }
  return { type: 'list', values };
}

/**
 * Create a range filter value
 */
export function createRangeValue(from: SingleValueType, to: SingleValueType): RangeFilterValue {
  if (from === null || to === null) {
    throw new Error('Range values cannot be null');
  }
  return { type: 'range', from, to };
}

/**
 * Create a no-value filter (for IS_NULL, IS_NOT_NULL)
 */
export function createNoValue(): NoFilterValue {
  return { type: 'none' };
}

/**
 * Type guard for single value
 */
export function isSingleValue(value: FilterValue): value is SingleFilterValue {
  return value.type === 'single';
}

/**
 * Type guard for list value
 */
export function isListValue(value: FilterValue): value is ListFilterValue {
  return value.type === 'list';
}

/**
 * Type guard for range value
 */
export function isRangeValue(value: FilterValue): value is RangeFilterValue {
  return value.type === 'range';
}

/**
 * Type guard for no value
 */
export function isNoValue(value: FilterValue): value is NoFilterValue {
  return value.type === 'none';
}

/**
 * Serialize a filter value to JSON
 */
export function filterValueToJSON(value: FilterValue): unknown {
  if (value.type === 'single') {
    return {
      type: 'single',
      value: value.value instanceof Date ? value.value.toISOString() : value.value,
    };
  }
  if (value.type === 'list') {
    return {
      type: 'list',
      values: value.values.map((v) => (v instanceof Date ? v.toISOString() : v)),
    };
  }
  if (value.type === 'range') {
    return {
      type: 'range',
      from: value.from instanceof Date ? value.from.toISOString() : value.from,
      to: value.to instanceof Date ? value.to.toISOString() : value.to,
    };
  }
  return { type: 'none' };
}

/**
 * Parse a filter value from JSON
 */
export function filterValueFromJSON(json: unknown): FilterValue {
  if (!json || typeof json !== 'object' || !('type' in json)) {
    throw new Error('Invalid filter value JSON');
  }

  const typed = json as {
    type: string;
    value?: unknown;
    values?: unknown[];
    from?: unknown;
    to?: unknown;
  };

  switch (typed.type) {
    case 'single':
      return { type: 'single', value: typed.value as SingleValueType };
    case 'list':
      return { type: 'list', values: typed.values as SingleValueType[] };
    case 'range':
      return {
        type: 'range',
        from: typed.from as SingleValueType,
        to: typed.to as SingleValueType,
      };
    case 'none':
      return { type: 'none' };
    default:
      throw new Error(`Unknown filter value type: ${typed.type}`);
  }
}
