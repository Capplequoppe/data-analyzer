/**
 * Domain errors for the Data Management bounded context
 */

/**
 * Error thrown when a column with the same name already exists
 */
export class DuplicateColumnError extends Error {
  constructor(columnName: string, tableName?: string) {
    const tableContext = tableName ? ` in table '${tableName}'` : '';
    super(`Column '${columnName}' already exists${tableContext}`);
    this.name = 'DuplicateColumnError';
  }
}

/**
 * Error thrown when trying to operate on a column that doesn't exist
 */
export class ColumnNotFoundError extends Error {
  constructor(columnName: string, tableName?: string) {
    const tableContext = tableName ? ` in table '${tableName}'` : '';
    super(`Column '${columnName}' not found${tableContext}`);
    this.name = 'ColumnNotFoundError';
  }
}

/**
 * Error thrown when trying to create a table with no columns
 * or when trying to remove the last column from a table
 */
export class EmptyTableError extends Error {
  constructor(tableName?: string) {
    const tableContext = tableName ? ` '${tableName}'` : '';
    super(`Table${tableContext} must have at least one column`);
    this.name = 'EmptyTableError';
  }
}

/**
 * Error thrown when an unsupported or invalid data type is specified
 */
export class InvalidDataTypeError extends Error {
  constructor(dataType: string) {
    super(`Invalid or unsupported data type: '${dataType}'`);
    this.name = 'InvalidDataTypeError';
  }
}

/**
 * Re-export name validation errors from value objects
 */
export { InvalidTableNameError } from '../value-objects/TableName';
export { InvalidColumnNameError } from '../value-objects/ColumnName';

/**
 * Re-export relationship errors from entity
 */
export {
  SelfReferentialRelationshipError,
  InvalidRelationshipTypeError,
  InvalidRelationshipError,
} from '../entities/Relationship';
