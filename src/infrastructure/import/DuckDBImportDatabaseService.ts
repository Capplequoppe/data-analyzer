/**
 * DuckDB Import Database Service
 *
 * Implements database import/restore functionality using DuckDB WASM.
 * Supports importing from Parquet-ZIP and CSV-ZIP formats.
 */

import JSZip from 'jszip';

import { Table } from '@domain/data-management/entities/Table';
import { DataType } from '@domain/data-management/value-objects';

import type { DatabaseService } from '@application/ports/DatabaseService';
import type { ExportManifest } from '@application/ports/ExportService';
import type {
  ImportDatabaseService,
  ImportAnalysis,
  ImportTableInfo,
  TableConflict,
  RestoreOptions,
  RestoreResult,
  ImportProgress,
  ImportFormat,
  ImportColumnInfo,
  ConflictResolution,
} from '@application/ports/ImportDatabaseService';
import type { TableRepository } from '@application/ports/TableRepository';

// ============================================================================
// Types
// ============================================================================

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

const MANIFEST_FILE = 'manifest.json';
const SCHEMAS_FILE = 'metadata/schemas.json';

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Map string data type to DataType enum
 */
function mapToDataType(typeString: string): DataType {
  const normalized = typeString.toUpperCase();

  if (normalized.includes('INT')) return DataType.INTEGER;
  if (
    normalized.includes('DECIMAL') ||
    normalized.includes('NUMERIC') ||
    normalized.includes('FLOAT') ||
    normalized.includes('DOUBLE')
  )
    return DataType.DECIMAL;
  if (normalized.includes('BOOL')) return DataType.BOOLEAN;
  if (normalized === 'DATE') return DataType.DATE;
  if (normalized.includes('TIME') || normalized.includes('TIMESTAMP')) return DataType.TIMESTAMP;

  return DataType.TEXT;
}

// ============================================================================
// Service Implementation
// ============================================================================

/**
 * DuckDB Import Database Service Implementation
 */
export class DuckDBImportDatabaseService implements ImportDatabaseService {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly tableRepository: TableRepository
  ) {}

  /**
   * Analyze an import file without making changes
   */
  async analyzeImport(file: File): Promise<ImportAnalysis> {
    // Validate file
    const validation = await this.validateImportFile(file);
    if (!validation.valid) {
      return {
        format: 'unknown',
        tables: [],
        exportedAt: null,
        version: '',
        application: '',
        conflicts: [],
        canImport: false,
        errors: [validation.error ?? 'Invalid file format'],
      };
    }

    try {
      // Load ZIP
      const zip = await JSZip.loadAsync(file);

      // Read manifest
      const manifestFile = zip.file(MANIFEST_FILE);
      if (!manifestFile) {
        return {
          format: validation.format,
          tables: [],
          exportedAt: null,
          version: '',
          application: '',
          conflicts: [],
          canImport: false,
          errors: ['Missing manifest.json in import file'],
        };
      }

      const manifestContent = await manifestFile.async('string');
      const manifest: ExportManifest = JSON.parse(manifestContent);

      // Get existing tables for conflict detection
      const existingTables = await this.tableRepository.findAll();
      const existingTableMap = new Map(existingTables.map((t) => [t.name.value.toLowerCase(), t]));

      // Read schema metadata if available
      let schemaMetadata: SchemaMetadata | null = null;
      const schemasFile = zip.file(SCHEMAS_FILE);
      if (schemasFile) {
        const schemasContent = await schemasFile.async('string');
        schemaMetadata = JSON.parse(schemasContent);
      }

      // Build table info and detect conflicts
      const tables: ImportTableInfo[] = [];
      const conflicts: TableConflict[] = [];

      for (const tableEntry of manifest.tables) {
        const existingTable = existingTableMap.get(tableEntry.name.toLowerCase());
        const schemaInfo = schemaMetadata?.tables.find(
          (t) => t.name.toLowerCase() === tableEntry.name.toLowerCase()
        );

        // Build column info
        const columns: ImportColumnInfo[] =
          schemaInfo?.columns.map((col) => ({
            name: col.name,
            dataType: col.dataType,
            nullable: col.nullable,
            description: col.description,
          })) ?? [];

        const tableInfo: ImportTableInfo = {
          name: tableEntry.name,
          columns,
          rowCount: tableEntry.rowCount,
          existsInDatabase: !!existingTable,
          existingTableId: existingTable?.id,
          existingRowCount: existingTable
            ? await this.getTableRowCount(existingTable.name.value)
            : undefined,
        };

        tables.push(tableInfo);

        // Add conflict if table exists
        if (existingTable) {
          conflicts.push({
            tableName: tableEntry.name,
            existingRowCount: tableInfo.existingRowCount ?? 0,
            importRowCount: tableEntry.rowCount,
            resolution: null,
          });
        }
      }

      return {
        format: validation.format,
        tables,
        exportedAt: manifest.exportedAt ? new Date(manifest.exportedAt) : null,
        version: manifest.version,
        application: manifest.application,
        conflicts,
        canImport: true,
        errors: [],
      };
    } catch (error) {
      return {
        format: validation.format,
        tables: [],
        exportedAt: null,
        version: '',
        application: '',
        conflicts: [],
        canImport: false,
        errors: [error instanceof Error ? error.message : 'Failed to analyze import file'],
      };
    }
  }

  /**
   * Execute the import operation
   */
  async executeImport(file: File, options: RestoreOptions): Promise<RestoreResult> {
    const startTime = Date.now();
    const errors: string[] = [];
    const warnings: string[] = [];
    let tablesRestored = 0;
    let tablesSkipped = 0;
    let rowsImported = 0;

    try {
      // Analyze first
      const analysis = await this.analyzeImport(file);
      if (!analysis.canImport) {
        return {
          success: false,
          tablesRestored: 0,
          tablesSkipped: 0,
          rowsImported: 0,
          errors: analysis.errors,
          warnings: [],
          duration: Date.now() - startTime,
        };
      }

      // Check for cancellation
      if (options.abortSignal?.aborted) {
        return {
          success: false,
          tablesRestored: 0,
          tablesSkipped: 0,
          rowsImported: 0,
          errors: ['Import cancelled'],
          warnings: [],
          duration: Date.now() - startTime,
          cancelled: true,
        };
      }

      // Load ZIP
      const zip = await JSZip.loadAsync(file);

      // Determine tables to import
      const tablesToImport = options.tables
        ? analysis.tables.filter((t) => options.tables!.includes(t.name))
        : analysis.tables;

      // Report initial progress
      this.reportProgress(options.onProgress, {
        phase: 'importing',
        tablesProcessed: 0,
        totalTables: tablesToImport.length,
        rowsImported: 0,
        percentage: 0,
      });

      // Import each table
      for (let i = 0; i < tablesToImport.length; i++) {
        const tableInfo = tablesToImport[i];

        // Check for cancellation
        if (options.abortSignal?.aborted) {
          return {
            success: false,
            tablesRestored,
            tablesSkipped,
            rowsImported,
            errors: ['Import cancelled'],
            warnings,
            duration: Date.now() - startTime,
            cancelled: true,
          };
        }

        // Report progress
        this.reportProgress(options.onProgress, {
          phase: 'importing',
          tablesProcessed: i,
          totalTables: tablesToImport.length,
          currentTable: tableInfo.name,
          rowsImported,
          percentage: Math.round((i / tablesToImport.length) * 100),
        });

        // Handle conflict if exists
        if (tableInfo.existsInDatabase) {
          const resolution = await this.resolveConflict(
            tableInfo,
            analysis.conflicts.find((c) => c.tableName === tableInfo.name)!,
            options
          );

          if (resolution === 'skip') {
            tablesSkipped++;
            continue;
          }

          if (resolution === 'replace' && tableInfo.existingTableId) {
            // Delete existing table
            await this.tableRepository.delete(tableInfo.existingTableId);
          }

          if (resolution === 'rename') {
            // Modify table name
            tableInfo.name = `${tableInfo.name}_imported`;
          }
        }

        try {
          // Import the table
          const imported = await this.importTable(zip, tableInfo, analysis.format);

          tablesRestored++;
          rowsImported += imported;
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : 'Unknown error';
          errors.push(`Failed to import table "${tableInfo.name}": ${errorMsg}`);
        }
      }

      // Report complete
      this.reportProgress(options.onProgress, {
        phase: 'complete',
        tablesProcessed: tablesToImport.length,
        totalTables: tablesToImport.length,
        rowsImported,
        percentage: 100,
      });

      return {
        success: errors.length === 0,
        tablesRestored,
        tablesSkipped,
        rowsImported,
        errors,
        warnings,
        duration: Date.now() - startTime,
      };
    } catch (error) {
      return {
        success: false,
        tablesRestored,
        tablesSkipped,
        rowsImported,
        errors: [error instanceof Error ? error.message : 'Import failed'],
        warnings,
        duration: Date.now() - startTime,
      };
    }
  }

  /**
   * Validate that a file is a valid import file
   */
  async validateImportFile(file: File): Promise<{
    valid: boolean;
    format: ImportFormat;
    error?: string;
  }> {
    // Check file type
    if (!file.name.endsWith('.zip')) {
      return {
        valid: false,
        format: 'unknown',
        error: 'Import file must be a ZIP archive',
      };
    }

    try {
      const zip = await JSZip.loadAsync(file);

      // Check for manifest
      if (!zip.file(MANIFEST_FILE)) {
        return {
          valid: false,
          format: 'unknown',
          error: 'Invalid import file: missing manifest.json',
        };
      }

      // Determine format by checking file types
      const files = Object.keys(zip.files);
      const hasParquet = files.some((f) => f.endsWith('.parquet'));
      const hasCsv = files.some((f) => f.endsWith('.csv'));

      if (hasParquet) {
        return { valid: true, format: 'parquet-zip' };
      }

      if (hasCsv) {
        return { valid: true, format: 'csv-zip' };
      }

      return {
        valid: false,
        format: 'unknown',
        error: 'Invalid import file: no data files found',
      };
    } catch (error) {
      return {
        valid: false,
        format: 'unknown',
        error: error instanceof Error ? error.message : 'Failed to read ZIP file',
      };
    }
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  /**
   * Get row count for a table
   */
  private async getTableRowCount(tableName: string): Promise<number> {
    try {
      const result = await this.databaseService.queryOne<{ count: number }>(
        `SELECT COUNT(*) as count FROM "${tableName}"`
      );
      return result?.count ?? 0;
    } catch {
      return 0;
    }
  }

  /**
   * Resolve a conflict based on options
   */
  private async resolveConflict(
    tableInfo: ImportTableInfo,
    conflict: TableConflict,
    options: RestoreOptions
  ): Promise<ConflictResolution> {
    // Check pre-resolved conflicts
    if (options.resolvedConflicts?.has(tableInfo.name)) {
      return options.resolvedConflicts.get(tableInfo.name)!;
    }

    // Check conflict resolution strategy
    switch (options.conflictResolution) {
      case 'replace':
        return 'replace';
      case 'skip':
        return 'skip';
      case 'ask':
        if (options.onConflict) {
          return options.onConflict(conflict);
        }
        // Default to skip if no callback
        return 'skip';
    }
  }

  /**
   * Import a single table
   */
  private async importTable(
    zip: JSZip,
    tableInfo: ImportTableInfo,
    format: ImportFormat
  ): Promise<number> {
    // Read schema metadata for column info
    let schemaInfo: SchemaMetadata['tables'][0] | undefined;
    const schemasFile = zip.file(SCHEMAS_FILE);
    if (schemasFile) {
      const schemasContent = await schemasFile.async('string');
      const schemas: SchemaMetadata = JSON.parse(schemasContent);
      schemaInfo = schemas.tables.find(
        (t) => t.name.toLowerCase() === tableInfo.name.toLowerCase()
      );
    }

    // Create table with schema
    const columns = tableInfo.columns.length > 0 ? tableInfo.columns : (schemaInfo?.columns ?? []);

    if (columns.length === 0) {
      throw new Error(`No schema information for table "${tableInfo.name}"`);
    }

    // Create the table entity
    const table = Table.create({
      name: tableInfo.name,
      columns: columns.map((col) => ({
        name: col.name,
        dataType: typeof col.dataType === 'string' ? mapToDataType(col.dataType) : col.dataType,
        nullable: col.nullable,
        description: col.description,
      })),
    });

    // Save table (creates schema in DB)
    await this.tableRepository.save(table);

    // Import data
    if (format === 'parquet-zip') {
      return this.importParquetData(zip, table.name.value, tableInfo.name);
    } else {
      return this.importCsvData(zip, table.name.value, tableInfo.name);
    }
  }

  /**
   * Import data from Parquet file
   */
  private async importParquetData(
    zip: JSZip,
    tableName: string,
    originalName: string
  ): Promise<number> {
    // Find the Parquet file
    const parquetFileName = `tables/${this.sanitizeFileName(originalName)}.parquet`;
    const parquetFile = zip.file(parquetFileName);

    if (!parquetFile) {
      throw new Error(`Parquet file not found: ${parquetFileName}`);
    }

    // Get file content
    const buffer = await parquetFile.async('uint8array');

    // Write to DuckDB's virtual filesystem
    const tempFileName = `import_${tableName}.parquet`;
    await this.writeVirtualFile(tempFileName, buffer);

    try {
      // Insert data from Parquet file
      await this.databaseService.execute(
        `INSERT INTO "${tableName}" SELECT * FROM read_parquet('${tempFileName}')`
      );

      // Get count of imported rows
      const result = await this.databaseService.queryOne<{ count: number }>(
        `SELECT COUNT(*) as count FROM "${tableName}"`
      );

      return result?.count ?? 0;
    } finally {
      // Clean up virtual file
      await this.deleteVirtualFile(tempFileName);
    }
  }

  /**
   * Import data from CSV file
   */
  private async importCsvData(
    zip: JSZip,
    tableName: string,
    originalName: string
  ): Promise<number> {
    // Find the CSV file
    const csvFileName = `${this.sanitizeFileName(originalName)}.csv`;
    const csvFile = zip.file(csvFileName);

    if (!csvFile) {
      throw new Error(`CSV file not found: ${csvFileName}`);
    }

    // Get file content
    const content = await csvFile.async('string');

    // Write to DuckDB's virtual filesystem
    const tempFileName = `import_${tableName}.csv`;
    const encoder = new TextEncoder();
    await this.writeVirtualFile(tempFileName, encoder.encode(content));

    try {
      // Insert data from CSV file
      await this.databaseService.execute(
        `INSERT INTO "${tableName}" SELECT * FROM read_csv_auto('${tempFileName}')`
      );

      // Get count of imported rows
      const result = await this.databaseService.queryOne<{ count: number }>(
        `SELECT COUNT(*) as count FROM "${tableName}"`
      );

      return result?.count ?? 0;
    } finally {
      // Clean up virtual file
      await this.deleteVirtualFile(tempFileName);
    }
  }

  /**
   * Write a file to DuckDB's virtual filesystem
   */
  private async writeVirtualFile(fileName: string, data: Uint8Array): Promise<void> {
    const db = (this.databaseService as { getUnderlyingDB?: () => unknown }).getUnderlyingDB?.();

    if (!db) {
      throw new Error('Cannot access underlying DuckDB instance');
    }

    const duckdbInstance = db as {
      registerFileBuffer?: (name: string, buffer: Uint8Array) => void;
    };

    if (typeof duckdbInstance.registerFileBuffer === 'function') {
      duckdbInstance.registerFileBuffer(fileName, data);
      return;
    }

    // Alternative approach: use base64 encoding through SQL
    // This is less efficient but more compatible
    throw new Error('Virtual file writing not supported in this DuckDB version');
  }

  /**
   * Delete a file from DuckDB's virtual filesystem
   */
  private async deleteVirtualFile(fileName: string): Promise<void> {
    try {
      const db = (this.databaseService as { getUnderlyingDB?: () => unknown }).getUnderlyingDB?.();

      if (!db) return;

      const duckdbInstance = db as { dropFile?: (name: string) => void };

      if (typeof duckdbInstance.dropFile === 'function') {
        duckdbInstance.dropFile(fileName);
      }
    } catch {
      // Ignore cleanup errors
    }
  }

  /**
   * Sanitize filename
   */
  private sanitizeFileName(name: string): string {
    return name
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .replace(/_+/g, '_')
      .toLowerCase();
  }

  /**
   * Report progress
   */
  private reportProgress(
    callback: ((progress: ImportProgress) => void) | undefined,
    progress: ImportProgress
  ): void {
    if (callback) {
      callback(progress);
    }
  }
}

// ============================================================================
// Factory Function
// ============================================================================

let instance: DuckDBImportDatabaseService | null = null;

/**
 * Create or get the import database service instance
 */
export function getImportDatabaseService(
  databaseService: DatabaseService,
  tableRepository: TableRepository
): ImportDatabaseService {
  if (!instance) {
    instance = new DuckDBImportDatabaseService(databaseService, tableRepository);
  }
  return instance;
}

/**
 * Reset the import database service instance (for testing)
 */
export function resetImportDatabaseService(): void {
  instance = null;
}
