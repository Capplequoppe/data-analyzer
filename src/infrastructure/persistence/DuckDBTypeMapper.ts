import { DataType } from '@domain/data-management/value-objects';

/**
 * Maps between domain DataType and DuckDB SQL types.
 * This class isolates all DuckDB type knowledge in the infrastructure layer.
 */
export class DuckDBTypeMapper {
  /**
   * Map from domain DataType to DuckDB SQL type
   */
  private static readonly DOMAIN_TO_DUCKDB: Record<DataType, string> = {
    [DataType.TEXT]: 'VARCHAR',
    [DataType.INTEGER]: 'BIGINT',
    [DataType.DECIMAL]: 'DOUBLE',
    [DataType.BOOLEAN]: 'BOOLEAN',
    [DataType.DATE]: 'DATE',
    [DataType.TIMESTAMP]: 'TIMESTAMP',
  };

  /**
   * Map from DuckDB type names to domain DataType
   * Includes aliases and variations that DuckDB might return
   */
  private static readonly DUCKDB_TO_DOMAIN: Record<string, DataType> = {
    // Text types
    VARCHAR: DataType.TEXT,
    STRING: DataType.TEXT,
    TEXT: DataType.TEXT,
    CHAR: DataType.TEXT,
    BPCHAR: DataType.TEXT,

    // Integer types
    BIGINT: DataType.INTEGER,
    INT64: DataType.INTEGER,
    LONG: DataType.INTEGER,
    INTEGER: DataType.INTEGER,
    INT32: DataType.INTEGER,
    INT: DataType.INTEGER,
    SMALLINT: DataType.INTEGER,
    INT16: DataType.INTEGER,
    SHORT: DataType.INTEGER,
    TINYINT: DataType.INTEGER,
    INT8: DataType.INTEGER,
    HUGEINT: DataType.INTEGER,
    INT128: DataType.INTEGER,
    UBIGINT: DataType.INTEGER,
    UINT64: DataType.INTEGER,
    UINTEGER: DataType.INTEGER,
    UINT32: DataType.INTEGER,
    USMALLINT: DataType.INTEGER,
    UINT16: DataType.INTEGER,
    UTINYINT: DataType.INTEGER,
    UINT8: DataType.INTEGER,

    // Decimal/Float types
    DOUBLE: DataType.DECIMAL,
    FLOAT8: DataType.DECIMAL,
    NUMERIC: DataType.DECIMAL,
    DECIMAL: DataType.DECIMAL,
    REAL: DataType.DECIMAL,
    FLOAT4: DataType.DECIMAL,
    FLOAT: DataType.DECIMAL,

    // Boolean
    BOOLEAN: DataType.BOOLEAN,
    BOOL: DataType.BOOLEAN,
    LOGICAL: DataType.BOOLEAN,

    // Date/Time types
    DATE: DataType.DATE,
    TIMESTAMP: DataType.TIMESTAMP,
    DATETIME: DataType.TIMESTAMP,
    'TIMESTAMP WITH TIME ZONE': DataType.TIMESTAMP,
    TIMESTAMPTZ: DataType.TIMESTAMP,
  };

  /**
   * Convert a domain DataType to DuckDB SQL type
   * @param dataType Domain data type
   * @returns DuckDB SQL type string
   */
  static toDuckDBType(dataType: DataType): string {
    const duckdbType = this.DOMAIN_TO_DUCKDB[dataType];
    if (!duckdbType) {
      throw new Error(`Unknown domain DataType: ${dataType}`);
    }
    return duckdbType;
  }

  /**
   * Convert a DuckDB type to domain DataType
   * @param dbType DuckDB type string (as returned by DuckDB)
   * @returns Domain DataType
   */
  static fromDuckDBType(dbType: string): DataType {
    // Normalize: uppercase and strip parameters like VARCHAR(255)
    const normalized = dbType
      .toUpperCase()
      .replace(/\(.*\)/, '')
      .trim();

    const dataType = this.DUCKDB_TO_DOMAIN[normalized];
    if (dataType === undefined) {
      // Default to TEXT for unknown types
      console.warn(`Unknown DuckDB type '${dbType}', defaulting to TEXT`);
      return DataType.TEXT;
    }
    return dataType;
  }

  /**
   * Convert a JavaScript value to a DuckDB-compatible value
   * @param value The JavaScript value
   * @param dataType The domain data type
   * @returns The DuckDB-compatible value
   */
  static toDuckDBValue(value: unknown, dataType: DataType): unknown {
    if (value === null || value === undefined) {
      return null;
    }

    switch (dataType) {
      case DataType.TEXT:
        return String(value);

      case DataType.INTEGER:
        if (typeof value === 'bigint') {
          return value;
        }
        return BigInt(Math.floor(Number(value)));

      case DataType.DECIMAL:
        return Number(value);

      case DataType.BOOLEAN:
        return Boolean(value);

      case DataType.DATE:
      case DataType.TIMESTAMP:
        if (value instanceof Date) {
          return value.toISOString();
        }
        if (typeof value === 'string') {
          return value;
        }
        return new Date(value as number).toISOString();

      default:
        return value;
    }
  }

  /**
   * Convert a DuckDB value to a JavaScript value
   * @param value The DuckDB value
   * @param dataType The domain data type
   * @returns The JavaScript value
   */
  static fromDuckDBValue(value: unknown, dataType: DataType): unknown {
    if (value === null || value === undefined) {
      return null;
    }

    switch (dataType) {
      case DataType.TEXT:
        return String(value);

      case DataType.INTEGER:
        // DuckDB BigInt comes as BigInt or number
        if (typeof value === 'bigint') {
          // Convert to number if safe, otherwise keep as bigint
          if (value >= Number.MIN_SAFE_INTEGER && value <= Number.MAX_SAFE_INTEGER) {
            return Number(value);
          }
          return value;
        }
        return Number(value);

      case DataType.DECIMAL:
        return Number(value);

      case DataType.BOOLEAN:
        return Boolean(value);

      case DataType.DATE:
      case DataType.TIMESTAMP:
        if (value instanceof Date) {
          return value;
        }
        return new Date(value as string);

      default:
        return value;
    }
  }

  /**
   * Generate a SQL column definition
   * @param columnName The column name (should be already validated)
   * @param dataType The domain data type
   * @param nullable Whether the column allows NULL
   * @returns SQL column definition fragment
   */
  static toColumnDefinition(columnName: string, dataType: DataType, nullable: boolean): string {
    const duckdbType = this.toDuckDBType(dataType);
    const nullConstraint = nullable ? '' : ' NOT NULL';
    return `"${columnName}" ${duckdbType}${nullConstraint}`;
  }
}
