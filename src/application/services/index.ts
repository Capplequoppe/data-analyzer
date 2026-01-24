// Application Services

export { ImportService } from './ImportService';

export type {
  PreviewOptions,
  ColumnDefinition,
  ImportPreview,
  ImportRequest,
  AppendRequest,
  ColumnMapping,
  ImportOptions,
  ImportProgress,
  ImportError,
  ImportResult,
  SchemaCompatibility,
  SchemaIssue,
} from './ImportService';

// Auto-Save Service
export { AutoSaveService, getAutoSaveService, resetAutoSaveService } from './AutoSaveService';

export type {
  SaveStatus,
  SaveStatusValue,
  SaveTrigger,
  AutoSaveConfig,
  SaveStatusListener,
} from './AutoSaveService';

// Relationship Validation Service
export { RelationshipValidationService } from './RelationshipValidationService';

export type {
  RelationshipValidationErrorType,
  RelationshipValidationError,
  RelationshipValidationWarning,
  RelationshipValidationResult,
} from './RelationshipValidationService';

// Schema Modification Service
export { SchemaModificationService } from './SchemaModificationService';

export type {
  ColumnChange,
  SchemaChanges,
  ConversionFailure,
  ModificationResult,
  ConversionPreview,
} from './SchemaModificationService';

// Query Execution Service
export {
  QueryExecutionService,
  QueryExecutionError,
  QueryTimeoutError,
  QueryCancelledError,
} from './QueryExecutionService';

export type {
  ResultColumn,
  QueryResult,
  ValidationErrorItem,
  ValidationResult,
  ExecutionOptions,
} from './QueryExecutionService';

// Chart Service
export {
  ChartService,
  ChartValidationError,
  QueryNotFoundError,
  getChartService,
  resetChartService,
} from './ChartService';

export type { CreateChartRequest, ChartUpdates, ChartDependencies } from './ChartService';

// Dashboard Service
export {
  DashboardService,
  DashboardValidationError,
  ChartNotFoundError,
  getDashboardService,
  resetDashboardService,
} from './DashboardService';

export type {
  CreateDashboardRequest,
  DashboardUpdates,
  DashboardSummary,
  DashboardChartInfo,
} from './DashboardService';

// Sample Data Service
export {
  SAMPLE_CUSTOMERS,
  SAMPLE_PRODUCTS,
  SAMPLE_ORDERS,
  SAMPLE_QUERIES,
  SAMPLE_CHARTS,
  generateCSV,
  getSampleDataCSV,
  isSampleDataLoaded,
} from './SampleDataService';
