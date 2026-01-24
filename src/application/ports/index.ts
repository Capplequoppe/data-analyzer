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
export type { RelationshipRepository } from './RelationshipRepository';
export type { QueryRepository } from './QueryRepository';
export type { ChartRepository } from './ChartRepository';
export type { DashboardRepository } from './DashboardRepository';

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

// Persistence interfaces
export type {
  PersistenceService,
  StorageBackend,
  StorageHealth,
  StorageInfo,
} from './PersistenceService';
export { STORAGE_WARNING_THRESHOLD, STORAGE_CRITICAL_THRESHOLD } from './PersistenceService';

// Export interfaces
export type {
  ExportService,
  CompressionType,
  ExportPhase,
  ExportProgress,
  ParquetExportOptions,
  CsvExportOptions,
  ExportResult,
  ExportSizeEstimate,
  ExportManifest,
  ManifestTableEntry,
} from './ExportService';
export {
  DEFAULT_PARQUET_COMPRESSION,
  EXPORT_MANIFEST_VERSION,
  EXPORT_APPLICATION_ID,
} from './ExportService';

// Import (Restore) interfaces
export type {
  ImportDatabaseService,
  ImportFormat,
  ConflictResolution,
  ImportPhase,
  ImportColumnInfo,
  ImportTableInfo,
  TableConflict,
  ImportAnalysis,
  ImportProgress,
  RestoreOptions,
  RestoreResult,
} from './ImportDatabaseService';

// SQL Generator interface
export type { SqlGenerator, SqlGenerationResult } from './SqlGenerator';
