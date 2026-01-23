/**
 * Export Service Interface
 *
 * Defines the contract for database export functionality.
 * Implementations can export to various formats (Parquet, CSV, etc.)
 */

import type { TableId } from '@domain/shared';

// ============================================================================
// Types
// ============================================================================

/**
 * Supported compression algorithms for Parquet export
 */
export type CompressionType = 'none' | 'snappy' | 'gzip' | 'zstd';

/**
 * Export progress phase
 */
export type ExportPhase = 'preparing' | 'exporting' | 'packaging' | 'complete';

/**
 * Export progress information
 */
export interface ExportProgress {
  /** Current phase of export */
  phase: ExportPhase;
  /** Number of tables processed */
  tablesProcessed: number;
  /** Total number of tables to export */
  totalTables: number;
  /** Name of current table being exported */
  currentTable?: string;
  /** Estimated bytes written (approximate) */
  bytesWritten: number;
  /** Overall progress percentage (0-100) */
  percentage: number;
}

/**
 * Options for Parquet export
 */
export interface ParquetExportOptions {
  /** Specific tables to export (default: all) */
  tables?: TableId[];
  /** Whether to include metadata (default: true) */
  includeMetadata?: boolean;
  /** Compression algorithm (default: zstd) */
  compression?: CompressionType;
  /** Progress callback */
  onProgress?: (progress: ExportProgress) => void;
  /** Abort signal for cancellation */
  abortSignal?: AbortSignal;
}

/**
 * Options for CSV export
 */
export interface CsvExportOptions {
  /** Specific tables to export (default: all) */
  tables?: TableId[];
  /** Field delimiter (default: comma) */
  delimiter?: ',' | ';' | '\t' | '|';
  /** Whether to include header row (default: true) */
  includeHeader?: boolean;
  /** Whether to include UTF-8 BOM for Excel compatibility (default: true) */
  includeBOM?: boolean;
  /** Date format string (default: ISO 8601) */
  dateFormat?: 'iso' | 'locale' | string;
  /** Progress callback */
  onProgress?: (progress: ExportProgress) => void;
  /** Abort signal for cancellation */
  abortSignal?: AbortSignal;
}

/**
 * Export result
 */
export interface ExportResult {
  /** The exported data as a Blob */
  blob: Blob;
  /** Suggested filename */
  filename: string;
  /** Number of tables exported */
  tablesExported: number;
  /** Total rows exported */
  totalRows: number;
  /** Export duration in milliseconds */
  duration: number;
}

/**
 * Export size estimate
 */
export interface ExportSizeEstimate {
  /** Estimated uncompressed size in bytes */
  uncompressedSize: number;
  /** Estimated compressed size in bytes (if applicable) */
  compressedSize: number;
  /** Number of tables */
  tableCount: number;
  /** Total row count across all tables */
  rowCount: number;
}

/**
 * Export manifest entry for a table
 */
export interface ManifestTableEntry {
  /** Table ID */
  id: string;
  /** Table name */
  name: string;
  /** Relative path to Parquet file */
  file: string;
  /** Number of rows in the table */
  rowCount: number;
  /** Number of columns */
  columnCount: number;
}

/**
 * Export manifest file structure
 */
export interface ExportManifest {
  /** Manifest version */
  version: string;
  /** Export timestamp */
  exportedAt: string;
  /** Application identifier */
  application: string;
  /** Application version */
  applicationVersion: string;
  /** List of exported tables */
  tables: ManifestTableEntry[];
  /** Optional metadata */
  metadata?: {
    /** Description of the export */
    description?: string;
    /** Compression used */
    compression?: CompressionType;
  };
}

// ============================================================================
// Service Interface
// ============================================================================

/**
 * Export Service Interface
 *
 * Provides functionality for exporting database contents to various formats.
 */
export interface ExportService {
  /**
   * Export database to Parquet format (ZIP archive)
   */
  exportToParquet(options?: ParquetExportOptions): Promise<ExportResult>;

  /**
   * Export database to CSV format (ZIP archive with multiple CSV files)
   */
  exportToCsv(options?: CsvExportOptions): Promise<ExportResult>;

  /**
   * Estimate the export size without performing the export
   */
  getExportSizeEstimate(tableIds?: TableId[]): Promise<ExportSizeEstimate>;

  /**
   * Get list of available tables for export
   */
  getExportableTables(): Promise<Array<{ id: TableId; name: string; rowCount: number }>>;

  /**
   * Trigger browser download of a blob
   */
  downloadBlob(blob: Blob, filename: string): void;
}

// ============================================================================
// Constants
// ============================================================================

/** Default compression for Parquet export */
export const DEFAULT_PARQUET_COMPRESSION: CompressionType = 'zstd';

/** Export manifest version */
export const EXPORT_MANIFEST_VERSION = '1.0';

/** Application identifier for exports */
export const EXPORT_APPLICATION_ID = 'data-lens';
