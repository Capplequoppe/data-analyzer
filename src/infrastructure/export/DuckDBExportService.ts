/**
 * DuckDB Export Service
 *
 * Implements database export functionality using DuckDB WASM.
 * Supports Parquet and CSV export formats with ZIP packaging.
 */

import JSZip from 'jszip';

import type { TableId } from '@domain/shared';

import type { DatabaseService } from '@application/ports/DatabaseService';
import type {
  ExportService,
  ParquetExportOptions,
  CsvExportOptions,
  ExportResult,
  ExportSizeEstimate,
  ExportProgress,
  ExportManifest,
  CompressionType,
} from '@application/ports/ExportService';
import {
  DEFAULT_PARQUET_COMPRESSION,
  EXPORT_MANIFEST_VERSION,
  EXPORT_APPLICATION_ID,
} from '@application/ports/ExportService';
import type { TableRepository } from '@application/ports/TableRepository';

// ============================================================================
// Types
// ============================================================================

interface TableInfo {
  id: TableId;
  name: string;
  rowCount: number;
  columnCount: number;
}

interface SchemaMetadata {
  tables: Array<{
    id: string;
    name: string;
    description?: string;
    columns: Array<{
      name: string;
      dataType: string;
      nullable: boolean;
      description?: string;
    }>;
  }>;
}

// ============================================================================
// Constants
// ============================================================================

const APP_VERSION = '0.1.0';

// Map compression type to DuckDB compression parameter
const COMPRESSION_MAP: Record<CompressionType, string> = {
  none: 'UNCOMPRESSED',
  snappy: 'SNAPPY',
  gzip: 'GZIP',
  zstd: 'ZSTD',
};

// ============================================================================
// Service Implementation
// ============================================================================

/**
 * DuckDB Export Service Implementation
 */
export class DuckDBExportService implements ExportService {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly tableRepository: TableRepository
  ) {}

  /**
   * Export database to Parquet format
   */
  async exportToParquet(options?: ParquetExportOptions): Promise<ExportResult> {
    const startTime = Date.now();
    const compression = options?.compression ?? DEFAULT_PARQUET_COMPRESSION;
    const includeMetadata = options?.includeMetadata ?? true;
    const abortSignal = options?.abortSignal;

    // Get tables to export
    const allTables = await this.getExportableTables();
    const tablesToExport = options?.tables
      ? allTables.filter((t) => options.tables!.includes(t.id))
      : allTables;

    if (tablesToExport.length === 0) {
      throw new Error('No tables available for export');
    }

    // Report initial progress
    this.reportProgress(options?.onProgress, {
      phase: 'preparing',
      tablesProcessed: 0,
      totalTables: tablesToExport.length,
      bytesWritten: 0,
      percentage: 0,
    });

    // Check for cancellation
    if (abortSignal?.aborted) {
      throw new Error('Export cancelled');
    }

    // Create ZIP archive
    const zip = new JSZip();
    const tablesFolder = zip.folder('tables');
    const metadataFolder = zip.folder('metadata');

    if (!tablesFolder || !metadataFolder) {
      throw new Error('Failed to create ZIP structure');
    }

    // Export each table
    const manifestEntries: ExportManifest['tables'] = [];
    let totalRows = 0;

    for (let i = 0; i < tablesToExport.length; i++) {
      const table = tablesToExport[i];

      // Check for cancellation
      if (abortSignal?.aborted) {
        throw new Error('Export cancelled');
      }

      // Report progress
      this.reportProgress(options?.onProgress, {
        phase: 'exporting',
        tablesProcessed: i,
        totalTables: tablesToExport.length,
        currentTable: table.name,
        bytesWritten: 0, // Updated later
        percentage: Math.round((i / tablesToExport.length) * 80),
      });

      // Export table to Parquet buffer
      const parquetBuffer = await this.exportTableToParquet(table.name, compression);

      // Add to ZIP
      const fileName = `${this.sanitizeFileName(table.name)}.parquet`;
      tablesFolder.file(fileName, parquetBuffer);

      // Add to manifest
      manifestEntries.push({
        id: table.id,
        name: table.name,
        file: `tables/${fileName}`,
        rowCount: table.rowCount,
        columnCount: table.columnCount,
      });

      totalRows += table.rowCount;
    }

    // Report packaging phase
    this.reportProgress(options?.onProgress, {
      phase: 'packaging',
      tablesProcessed: tablesToExport.length,
      totalTables: tablesToExport.length,
      bytesWritten: 0,
      percentage: 85,
    });

    // Create manifest
    const manifest: ExportManifest = {
      version: EXPORT_MANIFEST_VERSION,
      exportedAt: new Date().toISOString(),
      application: EXPORT_APPLICATION_ID,
      applicationVersion: APP_VERSION,
      tables: manifestEntries,
      metadata: {
        compression,
      },
    };

    zip.file('manifest.json', JSON.stringify(manifest, null, 2));

    // Add schema metadata if requested
    if (includeMetadata) {
      const schemaMetadata = await this.generateSchemaMetadata(tablesToExport);
      metadataFolder.file('schemas.json', JSON.stringify(schemaMetadata, null, 2));
    }

    // Generate ZIP blob
    const blob = await zip.generateAsync({
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });

    // Report complete
    this.reportProgress(options?.onProgress, {
      phase: 'complete',
      tablesProcessed: tablesToExport.length,
      totalTables: tablesToExport.length,
      bytesWritten: blob.size,
      percentage: 100,
    });

    // Generate filename
    const date = new Date().toISOString().split('T')[0];
    const filename = `data-lens-export-${date}.zip`;

    return {
      blob,
      filename,
      tablesExported: tablesToExport.length,
      totalRows,
      duration: Date.now() - startTime,
    };
  }

  /**
   * Export database to CSV format
   */
  async exportToCsv(options?: CsvExportOptions): Promise<ExportResult> {
    const startTime = Date.now();
    const delimiter = options?.delimiter ?? ',';
    const includeHeader = options?.includeHeader ?? true;
    const includeBOM = options?.includeBOM ?? true; // Default true for Excel compatibility
    const abortSignal = options?.abortSignal;

    // Get tables to export
    const allTables = await this.getExportableTables();
    const tablesToExport = options?.tables
      ? allTables.filter((t) => options.tables!.includes(t.id))
      : allTables;

    if (tablesToExport.length === 0) {
      throw new Error('No tables available for export');
    }

    // Report initial progress
    this.reportProgress(options?.onProgress, {
      phase: 'preparing',
      tablesProcessed: 0,
      totalTables: tablesToExport.length,
      bytesWritten: 0,
      percentage: 0,
    });

    // Check for cancellation
    if (abortSignal?.aborted) {
      throw new Error('Export cancelled');
    }

    // Create ZIP archive
    const zip = new JSZip();
    let totalRows = 0;

    // Export each table
    for (let i = 0; i < tablesToExport.length; i++) {
      const table = tablesToExport[i];

      // Check for cancellation
      if (abortSignal?.aborted) {
        throw new Error('Export cancelled');
      }

      // Report progress
      this.reportProgress(options?.onProgress, {
        phase: 'exporting',
        tablesProcessed: i,
        totalTables: tablesToExport.length,
        currentTable: table.name,
        bytesWritten: 0,
        percentage: Math.round((i / tablesToExport.length) * 80),
      });

      // Export table to CSV
      const csvContent = await this.exportTableToCsv(table.name, delimiter, includeHeader);

      // Add UTF-8 BOM for Excel compatibility
      const contentWithBOM = includeBOM ? '\uFEFF' + csvContent : csvContent;

      // Add to ZIP
      const fileName = `${this.sanitizeFileName(table.name)}.csv`;
      zip.file(fileName, contentWithBOM);

      totalRows += table.rowCount;
    }

    // Report packaging phase
    this.reportProgress(options?.onProgress, {
      phase: 'packaging',
      tablesProcessed: tablesToExport.length,
      totalTables: tablesToExport.length,
      bytesWritten: 0,
      percentage: 90,
    });

    // Generate ZIP blob
    const blob = await zip.generateAsync({
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });

    // Report complete
    this.reportProgress(options?.onProgress, {
      phase: 'complete',
      tablesProcessed: tablesToExport.length,
      totalTables: tablesToExport.length,
      bytesWritten: blob.size,
      percentage: 100,
    });

    // Generate filename
    const date = new Date().toISOString().split('T')[0];
    const filename = `data-lens-csv-export-${date}.zip`;

    return {
      blob,
      filename,
      tablesExported: tablesToExport.length,
      totalRows,
      duration: Date.now() - startTime,
    };
  }

  /**
   * Estimate export size
   */
  async getExportSizeEstimate(tableIds?: TableId[]): Promise<ExportSizeEstimate> {
    const allTables = await this.getExportableTables();
    const tablesToEstimate = tableIds
      ? allTables.filter((t) => tableIds.includes(t.id))
      : allTables;

    // Get size estimates from DuckDB
    let totalUncompressedSize = 0;
    let totalRows = 0;

    for (const table of tablesToEstimate) {
      // Estimate based on row count and average row size
      // This is a rough estimate - actual size depends on data types and values
      const avgRowSize = await this.estimateAverageRowSize(table.name);
      totalUncompressedSize += table.rowCount * avgRowSize;
      totalRows += table.rowCount;
    }

    // Estimate compressed size (ZSTD typically achieves 3-4x compression)
    const compressedSize = Math.round(totalUncompressedSize / 3.5);

    return {
      uncompressedSize: totalUncompressedSize,
      compressedSize,
      tableCount: tablesToEstimate.length,
      rowCount: totalRows,
    };
  }

  /**
   * Get list of exportable tables
   */
  async getExportableTables(): Promise<TableInfo[]> {
    const tables = await this.tableRepository.findAll();

    const result: TableInfo[] = [];

    for (const table of tables) {
      // Get row count
      const countResult = await this.databaseService.queryOne<{ count: number }>(
        `SELECT COUNT(*) as count FROM "${table.name.value}"`
      );

      result.push({
        id: table.id,
        name: table.name.value,
        rowCount: countResult?.count ?? 0,
        columnCount: table.columns.length,
      });
    }

    return result;
  }

  /**
   * Trigger browser download
   */
  downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  /**
   * Export a single table to Parquet buffer
   */
  private async exportTableToParquet(
    tableName: string,
    compression: CompressionType
  ): Promise<Uint8Array> {
    const compressionParam = COMPRESSION_MAP[compression];
    const tempFileName = `${tableName}_export.parquet`;

    // Use DuckDB's COPY TO command with a virtual file
    await this.databaseService.execute(
      `COPY "${tableName}" TO '${tempFileName}' (FORMAT PARQUET, COMPRESSION '${compressionParam}')`
    );

    // Read the file from DuckDB's virtual filesystem
    const buffer = await this.readVirtualFile(tempFileName);

    // Clean up virtual file
    await this.deleteVirtualFile(tempFileName);

    return buffer;
  }

  /**
   * Export a single table to CSV string
   */
  private async exportTableToCsv(
    tableName: string,
    delimiter: string,
    includeHeader: boolean
  ): Promise<string> {
    const tempFileName = `${tableName}_export.csv`;

    // Use DuckDB's COPY TO command
    await this.databaseService.execute(
      `COPY "${tableName}" TO '${tempFileName}' (FORMAT CSV, DELIMITER '${delimiter}', HEADER ${includeHeader})`
    );

    // Read the file content
    const buffer = await this.readVirtualFile(tempFileName);

    // Clean up virtual file
    await this.deleteVirtualFile(tempFileName);

    // Convert to string
    const decoder = new TextDecoder('utf-8');
    return decoder.decode(buffer);
  }

  /**
   * Read a file from DuckDB's virtual filesystem
   */
  private async readVirtualFile(fileName: string): Promise<Uint8Array> {
    // DuckDB WASM uses a virtual file system
    // We need to access it through the underlying database
    const db = (this.databaseService as { getUnderlyingDB?: () => unknown }).getUnderlyingDB?.();

    if (!db) {
      throw new Error('Cannot access underlying DuckDB instance');
    }

    // Access the virtual filesystem
    const duckdbInstance = db as { copyFileToBuffer?: (name: string) => Promise<Uint8Array> };

    if (typeof duckdbInstance.copyFileToBuffer === 'function') {
      return duckdbInstance.copyFileToBuffer(fileName);
    }

    // Alternative: Use DuckDB's read_blob function
    const result = await this.databaseService.queryOne<{ data: Uint8Array }>(
      `SELECT read_blob('${fileName}') as data`
    );

    if (!result?.data) {
      throw new Error(`Failed to read file: ${fileName}`);
    }

    return result.data;
  }

  /**
   * Delete a file from DuckDB's virtual filesystem
   */
  private async deleteVirtualFile(fileName: string): Promise<void> {
    try {
      // Try to remove the file from the virtual filesystem
      await this.databaseService.execute(`CALL remove_file('${fileName}')`);
    } catch {
      // Ignore errors - file may not exist or function may not be available
      console.warn(`[Export] Could not delete virtual file: ${fileName}`);
    }
  }

  /**
   * Estimate average row size for a table
   */
  private async estimateAverageRowSize(tableName: string): Promise<number> {
    // Get column types and estimate based on types
    const result = await this.databaseService.query<{
      column_name: string;
      data_type: string;
    }>(
      `SELECT column_name, data_type FROM information_schema.columns WHERE table_name = '${tableName}'`
    );

    let estimatedSize = 0;

    for (const col of result) {
      const type = col.data_type.toUpperCase();

      if (type.includes('INT')) {
        estimatedSize += 8;
      } else if (type.includes('FLOAT') || type.includes('DOUBLE') || type.includes('DECIMAL')) {
        estimatedSize += 8;
      } else if (type.includes('BOOL')) {
        estimatedSize += 1;
      } else if (type.includes('DATE')) {
        estimatedSize += 4;
      } else if (type.includes('TIME')) {
        estimatedSize += 8;
      } else if (type.includes('VARCHAR') || type.includes('TEXT')) {
        estimatedSize += 50; // Assume average string length of 50
      } else {
        estimatedSize += 16; // Default estimate
      }
    }

    // Add some overhead for Parquet encoding
    return Math.round(estimatedSize * 1.2);
  }

  /**
   * Generate schema metadata for export
   */
  private async generateSchemaMetadata(tables: TableInfo[]): Promise<SchemaMetadata> {
    const metadata: SchemaMetadata = {
      tables: [],
    };

    for (const tableInfo of tables) {
      const table = await this.tableRepository.findById(tableInfo.id);
      if (!table) continue;

      metadata.tables.push({
        id: table.id,
        name: table.name.value,
        description: table.description ?? undefined,
        columns: table.columns.map((col) => ({
          name: col.name.value,
          dataType: col.dataType,
          nullable: col.nullable,
          description: col.description ?? undefined,
        })),
      });
    }

    return metadata;
  }

  /**
   * Sanitize filename for use in ZIP
   */
  private sanitizeFileName(name: string): string {
    return name
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .replace(/_+/g, '_')
      .toLowerCase();
  }

  /**
   * Report progress to callback
   */
  private reportProgress(
    callback: ((progress: ExportProgress) => void) | undefined,
    progress: ExportProgress
  ): void {
    if (callback) {
      callback(progress);
    }
  }
}

// ============================================================================
// Factory Function
// ============================================================================

let instance: DuckDBExportService | null = null;

/**
 * Create or get the export service instance
 */
export function getExportService(
  databaseService: DatabaseService,
  tableRepository: TableRepository
): ExportService {
  if (!instance) {
    instance = new DuckDBExportService(databaseService, tableRepository);
  }
  return instance;
}

/**
 * Reset the export service instance (for testing)
 */
export function resetExportService(): void {
  instance = null;
}
