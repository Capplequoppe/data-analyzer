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
} from './ports';

export type {
  DatabaseLifecycle,
  QueryExecutor,
  DatabaseService,
  TableRepository,
  TableDataRepository,
  QueryOptions,
  RowCriteria,
} from './ports';
