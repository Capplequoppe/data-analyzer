/**
 * Schema Inference Engine
 *
 * Analyzes CSV data samples and determines appropriate data types for each column.
 * Uses a progressive type narrowing approach where we start with all types possible
 * and narrow down based on the values encountered.
 */

import { DataType } from '../value-objects/DataType';

// ============================================================================
// Types
// ============================================================================

/**
 * Input for schema inference
 */
export interface InferenceInput {
  headers: string[];
  sampleRows: Record<string, string>[];
  options?: InferenceOptions;
}

/**
 * Options for schema inference
 */
export interface InferenceOptions {
  /** Number of rows to sample (default: 1000) */
  sampleSize?: number;
  /** Values to treat as null */
  nullValues?: string[];
  /** Additional date formats to recognize */
  dateFormats?: string[];
  /** If true, any ambiguity results in TEXT type */
  strictMode?: boolean;
}

/**
 * Result of schema inference
 */
export interface InferredSchema {
  columns: InferredColumn[];
}

/**
 * Alternative type suggestion
 */
export interface AlternativeType {
  type: DataType | 'ENUM';
  confidence: number;
  values?: string[]; // For ENUM type
  precision?: number; // For DECIMAL type
  scale?: number; // For DECIMAL type
}

/**
 * Inferred column information
 */
export interface InferredColumn {
  name: string;
  inferredType: DataType;
  nullable: boolean;
  confidence: number;
  sampleValues: string[];
  alternativeTypes: AlternativeType[];
  /** For DECIMAL: detected precision */
  precision?: number;
  /** For DECIMAL: detected scale (decimal places) */
  scale?: number;
}

// ============================================================================
// Constants
// ============================================================================

const DEFAULT_SAMPLE_SIZE = 1000;
const MAX_SAMPLE_VALUES = 5;
const ENUM_THRESHOLD = 100; // Max unique values to suggest ENUM

const DEFAULT_NULL_VALUES = [
  '',
  'null',
  'NULL',
  'N/A',
  'n/a',
  'NA',
  'na',
  'NaN',
  'nan',
  '-',
  'undefined',
];

const BOOLEAN_TRUE_VALUES = ['true', 'TRUE', 'True', 'yes', 'YES', 'Yes', '1'];
const BOOLEAN_FALSE_VALUES = ['false', 'FALSE', 'False', 'no', 'NO', 'No', '0'];

// Currency symbols to detect
const CURRENCY_SYMBOLS = ['$', '€', '£', '¥', '₹', '₽', '₩', '฿', '₫', '₴'];

// Regex to match thousand separators (comma or space between digits)
const THOUSAND_SEPARATOR_PATTERN = /^-?[\d]{1,3}([,\s][\d]{3})+(\.\d+)?$/;

// Type specificity order (from most to least specific)
const TYPE_SPECIFICITY: DataType[] = [
  DataType.BOOLEAN,
  DataType.INTEGER,
  DataType.DECIMAL,
  DataType.DATE,
  DataType.TIMESTAMP,
  DataType.TEXT,
];

// ============================================================================
// Type Detection Functions
// ============================================================================

/**
 * Check if a value should be treated as null
 */
function isNullValue(value: string, nullValues: string[]): boolean {
  return nullValues.includes(value.trim());
}

/**
 * Check if a value is a valid boolean
 */
function isBoolean(value: string): boolean {
  const trimmed = value.trim();
  return BOOLEAN_TRUE_VALUES.includes(trimmed) || BOOLEAN_FALSE_VALUES.includes(trimmed);
}

/**
 * Check if a value has a currency symbol
 */
function hasCurrencySymbol(value: string): boolean {
  return CURRENCY_SYMBOLS.some((symbol) => value.includes(symbol));
}

/**
 * Strip currency symbols and normalize number
 */
function stripCurrencyAndNormalize(value: string): string {
  let result = value;
  // Remove currency symbols
  for (const symbol of CURRENCY_SYMBOLS) {
    result = result.replace(symbol, '');
  }
  // Remove thousand separators (comma or space between digit groups)
  if (THOUSAND_SEPARATOR_PATTERN.test(result.trim())) {
    result = result.replace(/[,\s](?=\d{3})/g, '');
  }
  return result.trim();
}

/**
 * Check if a value has thousand separators
 */
function hasThousandSeparator(value: string): boolean {
  return THOUSAND_SEPARATOR_PATTERN.test(value.trim());
}

/**
 * Check if a value is a valid integer
 */
function isInteger(value: string): boolean {
  const trimmed = value.trim();

  // Leading zeros indicate it's likely an ID or code - treat as TEXT
  if (trimmed.length > 1 && trimmed.startsWith('0') && !trimmed.startsWith('0.')) {
    return false;
  }

  // Check for valid integer pattern (optional negative sign, digits only)
  if (!/^-?\d+$/.test(trimmed)) {
    return false;
  }

  // Check if it fits in a reasonable integer range
  const num = parseInt(trimmed, 10);
  return !isNaN(num) && Number.isSafeInteger(num);
}

/**
 * Check if a value is a valid decimal
 */
function isDecimal(value: string): boolean {
  const trimmed = value.trim();

  // Leading zeros with no decimal indicate ID/code
  if (trimmed.length > 1 && trimmed.startsWith('0') && !trimmed.includes('.')) {
    return false;
  }

  // Scientific notation
  if (/^-?\d+\.?\d*[eE][+-]?\d+$/.test(trimmed)) {
    return true;
  }

  // Regular decimal
  if (!/^-?\d*\.?\d+$/.test(trimmed)) {
    return false;
  }

  const num = parseFloat(trimmed);
  return !isNaN(num) && isFinite(num);
}

/**
 * Check if a value with thousand separators is a valid number
 */
function isNumberWithThousandSeparator(value: string): { isNumber: boolean; isInteger: boolean } {
  const trimmed = value.trim();

  if (!THOUSAND_SEPARATOR_PATTERN.test(trimmed)) {
    return { isNumber: false, isInteger: false };
  }

  // Normalize by removing thousand separators
  const normalized = stripCurrencyAndNormalize(trimmed);

  if (isInteger(normalized)) {
    return { isNumber: true, isInteger: true };
  }

  if (isDecimal(normalized)) {
    return { isNumber: true, isInteger: false };
  }

  return { isNumber: false, isInteger: false };
}

/**
 * Get decimal precision info from a value
 */
function getDecimalPrecision(value: string): { precision: number; scale: number } | null {
  const trimmed = value.trim();
  const match = trimmed.match(/^-?(\d*)\.?(\d*)$/);

  if (!match) return null;

  const integerPart = match[1] || '0';
  const decimalPart = match[2] || '';

  const precision = integerPart.replace(/^0+/, '').length + decimalPart.length;
  const scale = decimalPart.length;

  return { precision: Math.max(precision, 1), scale };
}

/**
 * ISO 8601 date patterns
 */
const DATE_PATTERNS = [
  /^\d{4}-\d{2}-\d{2}$/, // YYYY-MM-DD
  /^\d{4}\/\d{2}\/\d{2}$/, // YYYY/MM/DD
];

/**
 * Additional common date patterns
 */
const ADDITIONAL_DATE_PATTERNS = [
  /^\d{2}\/\d{2}\/\d{4}$/, // MM/DD/YYYY or DD/MM/YYYY (ambiguous)
  /^\d{2}-\d{2}-\d{4}$/, // MM-DD-YYYY or DD-MM-YYYY (ambiguous)
  /^\d{2}\.\d{2}\.\d{4}$/, // DD.MM.YYYY
];

/**
 * Check if a value is a valid date
 */
function isDate(value: string): boolean {
  const trimmed = value.trim();

  // Check ISO format first
  for (const pattern of DATE_PATTERNS) {
    if (pattern.test(trimmed)) {
      const date = new Date(trimmed);
      return !isNaN(date.getTime());
    }
  }

  // Check additional formats
  for (const pattern of ADDITIONAL_DATE_PATTERNS) {
    if (pattern.test(trimmed)) {
      return true; // We accept these but with lower confidence
    }
  }

  return false;
}

/**
 * Check if a date format is ambiguous (could be MM/DD or DD/MM)
 */
function isAmbiguousDate(value: string): boolean {
  const trimmed = value.trim();
  const match = trimmed.match(/^(\d{2})[/-](\d{2})[/-]\d{4}$/);

  if (!match) return false;

  const first = parseInt(match[1], 10);
  const second = parseInt(match[2], 10);

  // If both parts could be either month or day
  return first <= 12 && second <= 12;
}

/**
 * ISO 8601 timestamp patterns
 */
const TIMESTAMP_PATTERNS = [
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/, // ISO 8601
  /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/, // YYYY-MM-DD HH:mm:ss
  /^\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2}/, // YYYY/MM/DD HH:mm:ss
];

/**
 * Check if a value is a valid timestamp
 */
function isTimestamp(value: string): boolean {
  const trimmed = value.trim();

  for (const pattern of TIMESTAMP_PATTERNS) {
    if (pattern.test(trimmed)) {
      const date = new Date(trimmed);
      return !isNaN(date.getTime());
    }
  }

  return false;
}

/**
 * Detect all compatible types for a value
 */
function detectTypes(value: string): Set<DataType> {
  const types = new Set<DataType>();

  // TEXT always works
  types.add(DataType.TEXT);

  const trimmed = value.trim();

  // Check each type
  if (isBoolean(trimmed)) {
    types.add(DataType.BOOLEAN);
  }

  // Check for currency values - these should remain as TEXT
  // (user can manually convert later)
  if (hasCurrencySymbol(trimmed)) {
    // Currency values are kept as TEXT but we note it's numeric
    // Users should explicitly choose to strip currency symbols
    return types;
  }

  // Check for thousand separators
  if (hasThousandSeparator(trimmed)) {
    const result = isNumberWithThousandSeparator(trimmed);
    if (result.isNumber) {
      if (result.isInteger) {
        types.add(DataType.INTEGER);
        types.add(DataType.DECIMAL);
      } else {
        types.add(DataType.DECIMAL);
      }
    }
    return types;
  }

  if (isInteger(trimmed)) {
    types.add(DataType.INTEGER);
    types.add(DataType.DECIMAL); // Integers are also valid decimals
  } else if (isDecimal(trimmed)) {
    types.add(DataType.DECIMAL);
  }

  // Timestamps and dates are mutually exclusive
  // Check timestamp first (more specific)
  if (isTimestamp(trimmed)) {
    types.add(DataType.TIMESTAMP);
  } else if (isDate(trimmed)) {
    types.add(DataType.DATE);
  }

  return types;
}

/**
 * Get the most specific type from a set of possible types
 */
function getMostSpecificType(types: Set<DataType>): DataType {
  for (const type of TYPE_SPECIFICITY) {
    if (types.has(type)) {
      return type;
    }
  }
  return DataType.TEXT;
}

// ============================================================================
// Schema Inference Engine
// ============================================================================

/**
 * Schema Inference Engine
 *
 * Analyzes sample data and determines appropriate data types for each column.
 */
export class SchemaInferenceEngine {
  /**
   * Infer schema from sample data
   */
  inferSchema(input: InferenceInput): InferredSchema {
    const { headers, sampleRows, options = {} } = input;

    const sampleSize = options.sampleSize ?? DEFAULT_SAMPLE_SIZE;
    const nullValues = options.nullValues ?? DEFAULT_NULL_VALUES;
    const strictMode = options.strictMode ?? false;

    // Limit sample size
    const rows = sampleRows.slice(0, sampleSize);

    const columns: InferredColumn[] = headers.map((header) => {
      return this.inferColumn(header, rows, nullValues, strictMode);
    });

    return { columns };
  }

  /**
   * Infer type for a single column
   */
  private inferColumn(
    name: string,
    rows: Record<string, string>[],
    nullValues: string[],
    strictMode: boolean
  ): InferredColumn {
    // Track possible types (start with all types)
    let possibleTypes = new Set<DataType>(TYPE_SPECIFICITY);
    let nullCount = 0;
    let valueCount = 0;
    const uniqueValues = new Set<string>();
    const sampleValues: string[] = [];
    let maxPrecision = 0;
    let maxScale = 0;
    let hasAmbiguousDate = false;

    for (const row of rows) {
      const value = row[name] ?? '';

      if (isNullValue(value, nullValues)) {
        nullCount++;
        continue;
      }

      valueCount++;
      uniqueValues.add(value);

      // Collect sample values
      if (sampleValues.length < MAX_SAMPLE_VALUES && !sampleValues.includes(value)) {
        sampleValues.push(value);
      }

      // Detect types for this value
      const valueTypes = detectTypes(value);

      // Narrow down possible types
      possibleTypes = new Set([...possibleTypes].filter((t) => valueTypes.has(t)));

      // Track decimal precision
      if (possibleTypes.has(DataType.DECIMAL) || possibleTypes.has(DataType.INTEGER)) {
        const precision = getDecimalPrecision(value);
        if (precision) {
          maxPrecision = Math.max(maxPrecision, precision.precision);
          maxScale = Math.max(maxScale, precision.scale);
        }
      }

      // Track ambiguous dates
      if (possibleTypes.has(DataType.DATE) && isAmbiguousDate(value)) {
        hasAmbiguousDate = true;
      }
    }

    // Handle all-null column
    if (valueCount === 0) {
      return {
        name,
        inferredType: DataType.TEXT,
        nullable: true,
        confidence: 0.1,
        sampleValues: [],
        alternativeTypes: [],
      };
    }

    // Determine final type
    let inferredType: DataType;
    let confidence: number;

    if (strictMode && possibleTypes.size > 2) {
      // In strict mode, ambiguity leads to TEXT
      // (size > 2 because TEXT is always present)
      inferredType = DataType.TEXT;
      confidence = 0.5;
    } else if (hasAmbiguousDate && possibleTypes.has(DataType.DATE)) {
      // Ambiguous date formats - fall back to TEXT
      inferredType = DataType.TEXT;
      confidence = 0.4;
    } else {
      inferredType = getMostSpecificType(possibleTypes);
      confidence = this.calculateConfidence(possibleTypes, nullCount, valueCount);
    }

    // Build alternative types
    const alternativeTypes: AlternativeType[] = [];

    // Add other possible types as alternatives
    for (const type of possibleTypes) {
      if (type !== inferredType && type !== DataType.TEXT) {
        alternativeTypes.push({
          type,
          confidence: confidence * 0.8,
        });
      }
    }

    // Suggest ENUM for low-cardinality TEXT columns
    if (
      inferredType === DataType.TEXT &&
      uniqueValues.size > 0 &&
      uniqueValues.size < ENUM_THRESHOLD &&
      uniqueValues.size < valueCount * 0.5 // Less than 50% unique
    ) {
      alternativeTypes.push({
        type: 'ENUM',
        confidence: 0.8,
        values: [...uniqueValues].slice(0, 50), // Limit to first 50 values
      });
    }

    // Add precision info for DECIMAL
    const result: InferredColumn = {
      name,
      inferredType,
      nullable: nullCount > 0,
      confidence,
      sampleValues,
      alternativeTypes,
    };

    if (inferredType === DataType.DECIMAL || inferredType === DataType.INTEGER) {
      result.precision = Math.max(maxPrecision, 18); // DuckDB default
      result.scale = maxScale;
    }

    return result;
  }

  /**
   * Calculate confidence score for an inference
   */
  private calculateConfidence(
    possibleTypes: Set<DataType>,
    nullCount: number,
    valueCount: number
  ): number {
    const totalRows = nullCount + valueCount;

    if (valueCount === 0) return 0.1;

    // Base confidence from type specificity
    // Fewer possible types = higher confidence
    const typeConfidence = 1 / possibleTypes.size;

    // Null ratio penalty
    const nullRatio = nullCount / totalRows;
    const nullPenalty = nullRatio * 0.2;

    // Combined confidence
    let confidence = typeConfidence - nullPenalty;

    // Clamp to reasonable range
    confidence = Math.max(0.1, Math.min(1.0, confidence));

    // Round to 2 decimal places
    return Math.round(confidence * 100) / 100;
  }
}

// ============================================================================
// Singleton
// ============================================================================

let instance: SchemaInferenceEngine | null = null;

/**
 * Get the singleton schema inference engine instance
 */
export function getSchemaInferenceEngine(): SchemaInferenceEngine {
  if (!instance) {
    instance = new SchemaInferenceEngine();
  }
  return instance;
}
