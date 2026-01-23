/**
 * DataType represents the supported column data types.
 * This is a pure domain concept - no DuckDB knowledge here.
 */

export enum DataType {
  TEXT = 'TEXT',
  INTEGER = 'INTEGER',
  DECIMAL = 'DECIMAL',
  BOOLEAN = 'BOOLEAN',
  DATE = 'DATE',
  TIMESTAMP = 'TIMESTAMP',
}

/**
 * Check if a data type is numeric
 */
export function isNumericType(type: DataType): boolean {
  return type === DataType.INTEGER || type === DataType.DECIMAL;
}

/**
 * Check if a data type is temporal (date/time)
 */
export function isTemporalType(type: DataType): boolean {
  return type === DataType.DATE || type === DataType.TIMESTAMP;
}

/**
 * Check if two data types are compatible for schema evolution.
 * Compatible means data can be reasonably converted between types.
 */
export function areTypesCompatible(source: DataType, target: DataType): boolean {
  if (source === target) return true;

  // Numeric types are compatible with each other
  if (isNumericType(source) && isNumericType(target)) return true;

  // Temporal types are compatible with each other
  if (isTemporalType(source) && isTemporalType(target)) return true;

  // Everything can become TEXT
  if (target === DataType.TEXT) return true;

  return false;
}

/**
 * Get the display name for a data type
 */
export function getDataTypeDisplayName(type: DataType): string {
  switch (type) {
    case DataType.TEXT:
      return 'Text';
    case DataType.INTEGER:
      return 'Integer';
    case DataType.DECIMAL:
      return 'Decimal';
    case DataType.BOOLEAN:
      return 'Boolean';
    case DataType.DATE:
      return 'Date';
    case DataType.TIMESTAMP:
      return 'Timestamp';
    default:
      return type;
  }
}

/**
 * Parse a string to DataType
 */
export function parseDataType(value: string): DataType | null {
  const normalized = value.toUpperCase();
  if (Object.values(DataType).includes(normalized as DataType)) {
    return normalized as DataType;
  }
  return null;
}

/**
 * Get all available data types
 */
export function getAllDataTypes(): DataType[] {
  return Object.values(DataType);
}
