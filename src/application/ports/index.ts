// Database service interfaces
export type { DatabaseLifecycle, QueryExecutor, DatabaseService } from './DatabaseService';

// Database errors
export {
  DatabaseError,
  DatabaseNotInitializedError,
  DatabaseInitializationError,
  QueryExecutionError,
  QueryCancelledError,
  MemoryExceededError,
  StorageError,
  TableNotFoundError,
  SqlSyntaxError,
  QueryValidationError,
  mapDuckDBError,
} from './DatabaseErrors';

// Repository errors
export {
  RepositoryError,
  EntityNotFoundError,
  DuplicateEntityError,
  PersistenceError,
  DataValidationError,
} from './RepositoryErrors';

// Repository interfaces
export type { TableRepository } from './TableRepository';
export type { TableDataRepository, QueryOptions, RowCriteria } from './TableDataRepository';

// CSV Parser interfaces
export type {
  CsvParserService,
  ParseOptions,
  StreamParseOptions,
  ParseProgress,
  ParseError,
  ParseResult,
  ParsedRow,
  FileValidation,
} from './CsvParserService';
export { MAX_FILE_SIZE, DEFAULT_SAMPLE_SIZE, DEFAULT_CHUNK_SIZE } from './CsvParserService';
