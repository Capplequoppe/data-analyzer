/**
 * Import Database Service Interface
 *
 * Defines the contract for importing/restoring database from exported files.
 */

import type { DataType } from '@domain/data-management/value-objects';
import type { TableId } from '@domain/shared';

// ============================================================================
// Types
// ============================================================================

/**
 * Supported import formats
 */
export type ImportFormat = 'parquet-zip' | 'csv-zip' | 'unknown';

/**
 * Conflict resolution strategies
 */
export type ConflictResolution = 'replace' | 'skip' | 'rename';

/**
 * Import progress phase
 */
export type ImportPhase = 'analyzing' | 'importing' | 'complete';

/**
 * Column information in import
 */
export interface ImportColumnInfo {
  /** Column name */
  name: string;
  /** Data type */
  dataType: DataType | string;
  /** Whether nullable */
  nullable: boolean;
  /** Column description */
  description?: string;
}

/**
 * Table information from import file
 */
export interface ImportTableInfo {
  /** Table name */
  name: string;
  /** Columns in the table */
  columns: ImportColumnInfo[];
  /** Number of rows */
  rowCount: number;
  /** Whether a table with this name exists in the database */
  existsInDatabase: boolean;
  /** Existing table ID if it exists */
  existingTableId?: TableId;
  /** Row count of existing table */
  existingRowCount?: number;
}

/**
 * Table conflict information
 */
export interface TableConflict {
  /** Table name */
  tableName: string;
  /** Row count in existing table */
  existingRowCount: number;
  /** Row count in import file */
  importRowCount: number;
  /** User's resolution choice */
  resolution: ConflictResolution | null;
}

/**
 * Import analysis result
 */
export interface ImportAnalysis {
  /** Detected file format */
  format: ImportFormat;
  /** Tables found in import */
  tables: ImportTableInfo[];
  /** When the export was created */
  exportedAt: Date | null;
  /** Export version */
  version: string;
  /** Application that created the export */
  application: string;
  /** Detected conflicts with existing tables */
  conflicts: TableConflict[];
  /** Whether the import can proceed */
  canImport: boolean;
  /** Validation errors (if canImport is false) */
  errors: string[];
}

/**
 * Import progress information
 */
export interface ImportProgress {
  /** Current phase */
  phase: ImportPhase;
  /** Number of tables processed */
  tablesProcessed: number;
  /** Total tables to process */
  totalTables: number;
  /** Current table being processed */
  currentTable?: string;
  /** Rows imported so far */
  rowsImported: number;
  /** Overall percentage (0-100) */
  percentage: number;
}

/**
 * Options for restore operation
 */
export interface RestoreOptions {
  /** Specific tables to import (default: all) */
  tables?: string[];
  /** How to handle conflicts */
  conflictResolution: 'ask' | 'replace' | 'skip';
  /** Progress callback */
  onProgress?: (progress: ImportProgress) => void;
  /** Conflict callback (when conflictResolution is 'ask') */
  onConflict?: (conflict: TableConflict) => Promise<ConflictResolution>;
  /** Pre-resolved conflicts */
  resolvedConflicts?: Map<string, ConflictResolution>;
  /** Abort signal for cancellation */
  abortSignal?: AbortSignal;
}

/**
 * Restore operation result
 */
export interface RestoreResult {
  /** Whether the restore was successful */
  success: boolean;
  /** Number of tables restored */
  tablesRestored: number;
  /** Number of tables skipped */
  tablesSkipped: number;
  /** Total rows imported */
  rowsImported: number;
  /** Any errors that occurred */
  errors: string[];
  /** Warnings (non-fatal issues) */
  warnings: string[];
  /** Duration in milliseconds */
  duration: number;
  /** Whether the import was cancelled */
  cancelled?: boolean;
}

// ============================================================================
// Service Interface
// ============================================================================

/**
 * Import Database Service Interface
 *
 * Provides functionality for restoring database from exported files.
 */
export interface ImportDatabaseService {
  /**
   * Analyze an import file without making changes
   */
  analyzeImport(file: File): Promise<ImportAnalysis>;

  /**
   * Execute the import operation
   */
  executeImport(file: File, options: RestoreOptions): Promise<RestoreResult>;

  /**
   * Validate that a file is a valid import file
   */
  validateImportFile(file: File): Promise<{
    valid: boolean;
    format: ImportFormat;
    error?: string;
  }>;
}
