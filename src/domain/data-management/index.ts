// Data Management Bounded Context
// Contains entities and value objects for tables, schemas, and columns

// Entities
export { Table } from './entities';
export type { CreateTableProps, ReconstitutTableProps } from './entities';

// Value Objects
export {
  DataType,
  isNumericType,
  isTemporalType,
  areTypesCompatible,
  getDataTypeDisplayName,
  parseDataType,
  getAllDataTypes,
  ColumnName,
  Column,
  TableName,
} from './value-objects';
export type { CreateColumnProps } from './value-objects';

// Domain Services
export { SchemaInferenceEngine, getSchemaInferenceEngine } from './services';
export type {
  InferenceInput,
  InferenceOptions,
  InferredSchema,
  InferredColumn,
  AlternativeType,
} from './services';

// Errors
export {
  DuplicateColumnError,
  ColumnNotFoundError,
  EmptyTableError,
  InvalidTableNameError,
  InvalidColumnNameError,
} from './errors';
