// Application Layer - Use cases and orchestration
// Imports only from Domain layer

// Ports (Interfaces)
export {
  // Database service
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
  // Repository errors
  RepositoryError,
  EntityNotFoundError,
  DuplicateEntityError,
  PersistenceError,
  DataValidationError,
  // CSV Parser constants
  MAX_FILE_SIZE,
  DEFAULT_SAMPLE_SIZE,
  DEFAULT_CHUNK_SIZE,
} from './ports';

export type {
  DatabaseLifecycle,
  QueryExecutor,
  DatabaseService,
  TableRepository,
  TableDataRepository,
  QueryOptions,
  RowCriteria,
  // CSV Parser types
  CsvParserService,
  ParseOptions,
  StreamParseOptions,
  ParseProgress,
  ParseError,
  ParseResult,
  ParsedRow,
  FileValidation,
} from './ports';

// Application Services
export { ImportService } from './services';

export type {
  PreviewOptions,
  ColumnDefinition,
  ImportPreview,
  ImportRequest,
  ImportOptions,
  ImportProgress,
  ImportError,
  ImportResult,
} from './services';
