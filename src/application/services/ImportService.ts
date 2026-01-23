/**
 * Import Application Service
 *
 * Orchestrates the data import workflow, coordinating between parsing,
 * inference, and persistence to provide a clean API for the presentation layer.
 */

import { Table } from '@domain/data-management/entities/Table';
import type { InferredSchema } from '@domain/data-management/services';
import { SchemaInferenceEngine } from '@domain/data-management/services';
import { DataType, TableName } from '@domain/data-management/value-objects';
import type { TableId } from '@domain/shared';

import type { CsvParserService } from '@application/ports/CsvParserService';
import { DuplicateEntityError } from '@application/ports/RepositoryErrors';
import type { TableDataRepository } from '@application/ports/TableDataRepository';
import type { TableRepository } from '@application/ports/TableRepository';

// ============================================================================
// Types
// ============================================================================

/**
 * Options for import preview
 */
export interface PreviewOptions {
  /** Number of rows to sample (default: 100) */
  sampleSize?: number;
  /** Override auto-detected delimiter */
  delimiter?: string;
  /** Whether the file has a header row (default: true) */
  hasHeader?: boolean;
}

/**
 * Column definition for import (user-confirmed schema)
 */
export interface ColumnDefinition {
  name: string;
  type: DataType;
  nullable?: boolean;
}

/**
 * Import preview result
 */
export interface ImportPreview {
  fileName: string;
  fileSize: number;
  estimatedRows: number;
  inferredSchema: InferredSchema;
  sampleData: Record<string, string>[];
  warnings: string[];
  delimiter: string;
  hasHeader: boolean;
}

/**
 * Import request (create new table)
 */
export interface ImportRequest {
  file: File;
  tableName: string;
  columns: ColumnDefinition[];
  options?: ImportOptions;
}

/**
 * Append request (append to existing table)
 */
export interface AppendRequest {
  file: File;
  tableId: TableId;
  columnMapping: ColumnMapping[];
  options?: ImportOptions;
}

/**
 * Column mapping for append operations
 */
export interface ColumnMapping {
  /** Column name in the CSV file */
  sourceColumn: string;
  /** Column name in the target table */
  targetColumn: string;
  /** Data type of the target column */
  type: DataType;
  /** Whether the column allows null values */
  nullable: boolean;
}

/**
 * Import options
 */
export interface ImportOptions {
  /** Override auto-detected delimiter */
  delimiter?: string;
  /** Progress callback */
  onProgress?: (progress: ImportProgress) => void;
  /** Rows per insert batch (default: 1000) */
  batchSize?: number;
  /** Maximum allowed error rate (0-1, default: 0.1) */
  errorThreshold?: number;
  /** AbortSignal for cancellation support */
  abortSignal?: AbortSignal;
}

/**
 * Import progress
 */
export interface ImportProgress {
  phase: 'parsing' | 'inserting';
  rowsProcessed: number;
  totalRows: number;
  percentage: number;
}

/**
 * Import error
 */
export interface ImportError {
  row: number;
  column?: string;
  message: string;
  value?: string;
}

/**
 * Import result
 */
export interface ImportResult {
  success: boolean;
  tableId: TableId;
  rowsImported: number;
  errors: ImportError[];
  warnings: string[];
  duration: number;
  /** Whether the import was cancelled by user */
  cancelled?: boolean;
}

/**
 * Schema compatibility result
 */
export interface SchemaCompatibility {
  compatible: boolean;
  suggestedMapping: ColumnMapping[];
  issues: SchemaIssue[];
}

/**
 * Schema compatibility issue
 */
export interface SchemaIssue {
  severity: 'error' | 'warning';
  column: string;
  message: string;
}

// ============================================================================
// Constants
// ============================================================================

const DEFAULT_SAMPLE_SIZE = 100;
const DEFAULT_BATCH_SIZE = 1000;
const DEFAULT_ERROR_THRESHOLD = 0.1; // 10% error rate allowed

// ============================================================================
// Import Service
// ============================================================================

/**
 * Import Application Service
 *
 * Orchestrates the import workflow:
 * 1. Parse CSV file (sample for preview)
 * 2. Infer schema from sample
 * 3. User reviews/modifies schema
 * 4. Create table with final schema
 * 5. Import all data rows
 * 6. Report success/failure
 */
export class ImportService {
  constructor(
    private readonly csvParser: CsvParserService,
    private readonly schemaInference: SchemaInferenceEngine,
    private readonly tableRepository: TableRepository,
    private readonly tableDataRepository: TableDataRepository
  ) {}

  /**
   * Preview an import - parse sample and infer schema
   */
  async previewImport(file: File, options?: PreviewOptions): Promise<ImportPreview> {
    const sampleSize = options?.sampleSize ?? DEFAULT_SAMPLE_SIZE;
    const warnings: string[] = [];

    // Validate file
    const validation = this.csvParser.validateFile(file);
    if (!validation.valid) {
      throw new Error(validation.error ?? 'Invalid file');
    }

    // Parse sample
    const parseResult = await this.csvParser.parse(file, {
      delimiter: options?.delimiter,
      hasHeader: options?.hasHeader ?? true,
      maxRows: sampleSize,
    });

    // Check for parse errors
    if (parseResult.errors.length > 0) {
      warnings.push(
        `Found ${parseResult.errors.length} parsing issue(s) in sample. Some rows may not import correctly.`
      );
    }

    // Infer schema
    const inferredSchema = this.schemaInference.inferSchema({
      headers: parseResult.headers,
      sampleRows: parseResult.rows,
    });

    // Add warnings for low-confidence inferences
    for (const col of inferredSchema.columns) {
      if (col.confidence < 0.5) {
        warnings.push(
          `Column "${col.name}" has uncertain type inference (${Math.round(col.confidence * 100)}% confidence). Please review.`
        );
      }
    }

    // Estimate total rows based on file size and sample
    const bytesPerRow = file.size / Math.max(parseResult.totalRows, 1);
    const estimatedRows = Math.round(file.size / bytesPerRow);

    return {
      fileName: file.name,
      fileSize: file.size,
      estimatedRows,
      inferredSchema,
      sampleData: parseResult.rows,
      warnings,
      delimiter: parseResult.delimiter,
      hasHeader: parseResult.hasHeader,
    };
  }

  /**
   * Execute the import - create table and insert all data
   */
  async executeImport(request: ImportRequest): Promise<ImportResult> {
    const startTime = Date.now();
    const errors: ImportError[] = [];
    const warnings: string[] = [];

    const batchSize = request.options?.batchSize ?? DEFAULT_BATCH_SIZE;
    const errorThreshold = request.options?.errorThreshold ?? DEFAULT_ERROR_THRESHOLD;
    const onProgress = request.options?.onProgress;
    const abortSignal = request.options?.abortSignal;

    // Validate request
    this.validateImportRequest(request);

    // Check table name uniqueness
    const tableName = TableName.create(request.tableName);
    const existingTable = await this.tableRepository.findByName(tableName);
    if (existingTable) {
      throw new DuplicateEntityError('Table', 'name', request.tableName);
    }

    // Create table entity with plain column objects (Table.create handles Column creation)
    const table = Table.create({
      name: request.tableName,
      columns: request.columns.map((col) => ({
        name: col.name,
        dataType: col.type,
        nullable: col.nullable ?? true,
      })),
    });

    // Save table (creates schema in DB)
    await this.tableRepository.save(table);

    // Parse and import data
    let rowsImported = 0;
    let rowsProcessed = 0;

    try {
      // Parse full file as string first to get total rows
      const fullContent = await this.readFileAsText(request.file);
      const fullParse = this.csvParser.parseString(fullContent, {
        delimiter: request.options?.delimiter,
        hasHeader: true,
      });

      const totalRows = fullParse.rows.length;

      // Process in batches
      let cancelled = false;
      for (let i = 0; i < fullParse.rows.length; i += batchSize) {
        // Check for cancellation
        if (abortSignal?.aborted) {
          cancelled = true;
          warnings.push('Import cancelled by user.');
          break;
        }

        const batch = fullParse.rows.slice(i, i + batchSize);
        const convertedBatch: Record<string, unknown>[] = [];

        for (const row of batch) {
          rowsProcessed++;

          try {
            const convertedRow = this.convertRow(row, request.columns, rowsProcessed);
            convertedBatch.push(convertedRow);
          } catch (error) {
            errors.push({
              row: rowsProcessed,
              message: error instanceof Error ? error.message : 'Unknown conversion error',
            });
          }
        }

        // Insert batch first (valid rows should still be imported)
        if (convertedBatch.length > 0) {
          const inserted = await this.tableDataRepository.insertRows(table.id, convertedBatch);
          rowsImported += inserted;
        }

        // Check error threshold after inserting
        const errorRate = errors.length / rowsProcessed;
        if (errorRate > errorThreshold) {
          warnings.push(
            `Import stopped: error rate (${Math.round(errorRate * 100)}%) exceeded threshold (${Math.round(errorThreshold * 100)}%)`
          );
          break;
        }

        // Report progress
        if (onProgress) {
          onProgress({
            phase: 'inserting',
            rowsProcessed,
            totalRows,
            percentage: Math.round((rowsProcessed / totalRows) * 100),
          });
        }
      }

      // Add warning if there were errors
      if (errors.length > 0) {
        warnings.push(`${errors.length} row(s) had conversion errors and were skipped.`);
      }

      return {
        success: !cancelled,
        tableId: table.id,
        rowsImported,
        errors,
        warnings,
        duration: Date.now() - startTime,
        cancelled,
      };
    } catch (error) {
      // If import fails after table creation, we should delete the table
      // In a real system we might want to keep it for debugging
      try {
        await this.tableRepository.delete(table.id);
      } catch {
        // Ignore cleanup errors
      }

      return {
        success: false,
        tableId: table.id,
        rowsImported,
        errors: [
          ...errors,
          {
            row: rowsProcessed,
            message: error instanceof Error ? error.message : 'Unknown error',
          },
        ],
        warnings,
        duration: Date.now() - startTime,
      };
    }
  }

  /**
   * Check schema compatibility between CSV and existing table
   */
  async checkSchemaCompatibility(
    tableId: TableId,
    inferredSchema: InferredSchema
  ): Promise<SchemaCompatibility> {
    const table = await this.tableRepository.findById(tableId);
    if (!table) {
      return {
        compatible: false,
        suggestedMapping: [],
        issues: [{ severity: 'error', column: '', message: 'Table not found' }],
      };
    }

    const tableColumns = table.columns;
    const issues: SchemaIssue[] = [];
    const suggestedMapping: ColumnMapping[] = [];

    // Check each inferred column against table columns
    for (const inferredCol of inferredSchema.columns) {
      // Find matching table column (case-insensitive)
      const tableCol = tableColumns.find(
        (tc) => tc.name.value.toLowerCase() === inferredCol.name.toLowerCase()
      );

      if (!tableCol) {
        issues.push({
          severity: 'warning',
          column: inferredCol.name,
          message: `CSV column "${inferredCol.name}" does not exist in the target table. It will be ignored.`,
        });
        continue;
      }

      // Check type compatibility
      const typeCompatible = this.areTypesCompatible(inferredCol.inferredType, tableCol.dataType);
      if (!typeCompatible) {
        issues.push({
          severity: 'warning',
          column: inferredCol.name,
          message: `Type mismatch: CSV has ${inferredCol.inferredType}, table expects ${tableCol.dataType}. Conversion will be attempted.`,
        });
      }

      // Check nullability
      if (!tableCol.nullable && inferredCol.nullable) {
        issues.push({
          severity: 'warning',
          column: inferredCol.name,
          message: `Column "${inferredCol.name}" is not nullable in table but may contain null values.`,
        });
      }

      suggestedMapping.push({
        sourceColumn: inferredCol.name,
        targetColumn: tableCol.name.value,
        type: tableCol.dataType,
        nullable: tableCol.nullable,
      });
    }

    // Check for required table columns not in CSV
    for (const tableCol of tableColumns) {
      const tableColName = tableCol.name.value;
      const hasMapping = suggestedMapping.some(
        (m) => m.targetColumn.toLowerCase() === tableColName.toLowerCase()
      );

      if (!hasMapping && !tableCol.nullable) {
        issues.push({
          severity: 'error',
          column: tableColName,
          message: `Required column "${tableColName}" is not present in CSV file.`,
        });
      } else if (!hasMapping) {
        issues.push({
          severity: 'warning',
          column: tableColName,
          message: `Column "${tableColName}" is not in CSV file. Null values will be used.`,
        });
      }
    }

    // Determine overall compatibility
    const hasErrors = issues.some((i) => i.severity === 'error');
    const hasAnyMapping = suggestedMapping.length > 0;

    return {
      compatible: !hasErrors && hasAnyMapping,
      suggestedMapping,
      issues,
    };
  }

  /**
   * Check if two data types are compatible for conversion
   */
  private areTypesCompatible(source: DataType, target: DataType): boolean {
    if (source === target) return true;

    // TEXT can be converted to anything
    if (source === DataType.TEXT) return true;

    // INTEGER can be converted to DECIMAL
    if (source === DataType.INTEGER && target === DataType.DECIMAL) return true;

    // DATE can be part of TIMESTAMP
    if (source === DataType.DATE && target === DataType.TIMESTAMP) return true;

    return false;
  }

  /**
   * Append data to an existing table
   */
  async appendToTable(request: AppendRequest): Promise<ImportResult> {
    const startTime = Date.now();
    const errors: ImportError[] = [];
    const warnings: string[] = [];

    const batchSize = request.options?.batchSize ?? DEFAULT_BATCH_SIZE;
    const errorThreshold = request.options?.errorThreshold ?? DEFAULT_ERROR_THRESHOLD;
    const onProgress = request.options?.onProgress;
    const abortSignal = request.options?.abortSignal;

    // Validate request
    this.validateAppendRequest(request);

    // Get existing table
    const table = await this.tableRepository.findById(request.tableId);
    if (!table) {
      throw new Error('Table not found');
    }

    // Parse and import data
    let rowsImported = 0;
    let rowsProcessed = 0;

    try {
      // Parse full file
      const fullContent = await this.readFileAsText(request.file);
      const fullParse = this.csvParser.parseString(fullContent, {
        delimiter: request.options?.delimiter,
        hasHeader: true,
      });

      const totalRows = fullParse.rows.length;

      // Process in batches
      let cancelled = false;
      for (let i = 0; i < fullParse.rows.length; i += batchSize) {
        // Check for cancellation
        if (abortSignal?.aborted) {
          cancelled = true;
          warnings.push('Import cancelled by user.');
          break;
        }

        const batch = fullParse.rows.slice(i, i + batchSize);
        const convertedBatch: Record<string, unknown>[] = [];

        for (const row of batch) {
          rowsProcessed++;

          try {
            const convertedRow = this.convertRowWithMapping(
              row,
              request.columnMapping,
              rowsProcessed
            );
            convertedBatch.push(convertedRow);
          } catch (error) {
            errors.push({
              row: rowsProcessed,
              message: error instanceof Error ? error.message : 'Unknown conversion error',
            });
          }
        }

        // Insert batch
        if (convertedBatch.length > 0) {
          const inserted = await this.tableDataRepository.insertRows(
            request.tableId,
            convertedBatch
          );
          rowsImported += inserted;
        }

        // Check error threshold
        const errorRate = errors.length / rowsProcessed;
        if (errorRate > errorThreshold) {
          warnings.push(
            `Import stopped: error rate (${Math.round(errorRate * 100)}%) exceeded threshold (${Math.round(errorThreshold * 100)}%)`
          );
          break;
        }

        // Report progress
        if (onProgress) {
          onProgress({
            phase: 'inserting',
            rowsProcessed,
            totalRows,
            percentage: Math.round((rowsProcessed / totalRows) * 100),
          });
        }
      }

      // Add warning if there were errors
      if (errors.length > 0) {
        warnings.push(`${errors.length} row(s) had conversion errors and were skipped.`);
      }

      return {
        success: !cancelled,
        tableId: request.tableId,
        rowsImported,
        errors,
        warnings,
        duration: Date.now() - startTime,
        cancelled,
      };
    } catch (error) {
      return {
        success: false,
        tableId: request.tableId,
        rowsImported,
        errors: [
          ...errors,
          {
            row: rowsProcessed,
            message: error instanceof Error ? error.message : 'Unknown error',
          },
        ],
        warnings,
        duration: Date.now() - startTime,
      };
    }
  }

  /**
   * Validate append request
   */
  private validateAppendRequest(request: AppendRequest): void {
    if (!request.tableId) {
      throw new Error('Table ID is required');
    }

    if (!request.columnMapping || request.columnMapping.length === 0) {
      throw new Error('At least one column mapping is required');
    }

    // Validate each mapping
    for (const mapping of request.columnMapping) {
      if (!mapping.sourceColumn || mapping.sourceColumn.trim() === '') {
        throw new Error('Source column name cannot be empty');
      }

      if (!mapping.targetColumn || mapping.targetColumn.trim() === '') {
        throw new Error('Target column name cannot be empty');
      }

      if (!Object.values(DataType).includes(mapping.type)) {
        throw new Error(`Invalid data type for column "${mapping.targetColumn}": ${mapping.type}`);
      }
    }
  }

  /**
   * Convert a row using column mapping
   */
  private convertRowWithMapping(
    row: Record<string, string>,
    mapping: ColumnMapping[],
    rowIndex: number
  ): Record<string, unknown> {
    const result: Record<string, unknown> = {};

    for (const col of mapping) {
      const value = row[col.sourceColumn];

      try {
        result[col.targetColumn] = this.convertValue(value, col.type, col.nullable);
      } catch (error) {
        throw new Error(
          `Row ${rowIndex}, column "${col.sourceColumn}": ${error instanceof Error ? error.message : 'conversion failed'}`
        );
      }
    }

    return result;
  }

  /**
   * Validate import request
   */
  private validateImportRequest(request: ImportRequest): void {
    // Validate table name
    if (!request.tableName || request.tableName.trim() === '') {
      throw new Error('Table name is required');
    }

    // Validate columns
    if (!request.columns || request.columns.length === 0) {
      throw new Error('At least one column is required');
    }

    // Validate each column
    const columnNames = new Set<string>();
    for (const col of request.columns) {
      if (!col.name || col.name.trim() === '') {
        throw new Error('Column name cannot be empty');
      }

      if (columnNames.has(col.name.toLowerCase())) {
        throw new Error(`Duplicate column name: ${col.name}`);
      }
      columnNames.add(col.name.toLowerCase());

      if (!Object.values(DataType).includes(col.type)) {
        throw new Error(`Invalid data type for column "${col.name}": ${col.type}`);
      }
    }
  }

  /**
   * Convert a row's values to appropriate types
   */
  private convertRow(
    row: Record<string, string>,
    columns: ColumnDefinition[],
    rowIndex: number
  ): Record<string, unknown> {
    const result: Record<string, unknown> = {};

    for (const col of columns) {
      const value = row[col.name];

      try {
        result[col.name] = this.convertValue(value, col.type, col.nullable ?? true);
      } catch (error) {
        throw new Error(
          `Row ${rowIndex}, column "${col.name}": ${error instanceof Error ? error.message : 'conversion failed'}`
        );
      }
    }

    return result;
  }

  /**
   * Convert a string value to the appropriate type
   */
  private convertValue(value: string | undefined, type: DataType, nullable: boolean): unknown {
    // Handle null/empty values
    if (this.isNullValue(value)) {
      if (!nullable) {
        throw new Error('Null value in non-nullable column');
      }
      return null;
    }

    const trimmed = value!.trim();

    switch (type) {
      case DataType.BOOLEAN:
        return this.parseBoolean(trimmed);

      case DataType.INTEGER:
        return this.parseInteger(trimmed);

      case DataType.DECIMAL:
        return this.parseDecimal(trimmed);

      case DataType.DATE:
        return this.parseDate(trimmed);

      case DataType.TIMESTAMP:
        return this.parseTimestamp(trimmed);

      case DataType.TEXT:
      default:
        return trimmed;
    }
  }

  /**
   * Check if a value should be treated as null
   */
  private isNullValue(value: string | undefined): boolean {
    if (value === undefined || value === null) return true;
    const normalized = value.trim().toLowerCase();
    return (
      normalized === '' ||
      normalized === 'null' ||
      normalized === 'n/a' ||
      normalized === 'na' ||
      normalized === 'nan' ||
      normalized === '-' ||
      normalized === 'undefined'
    );
  }

  /**
   * Parse a boolean value
   */
  private parseBoolean(value: string): boolean {
    const lower = value.toLowerCase();
    if (['true', 'yes', '1'].includes(lower)) return true;
    if (['false', 'no', '0'].includes(lower)) return false;
    throw new Error(`Cannot convert "${value}" to boolean`);
  }

  /**
   * Parse an integer value
   */
  private parseInteger(value: string): number {
    const num = parseInt(value, 10);
    if (isNaN(num)) {
      throw new Error(`Cannot convert "${value}" to integer`);
    }
    return num;
  }

  /**
   * Parse a decimal value
   */
  private parseDecimal(value: string): number {
    const num = parseFloat(value);
    if (isNaN(num)) {
      throw new Error(`Cannot convert "${value}" to decimal`);
    }
    return num;
  }

  /**
   * Parse a date value
   */
  private parseDate(value: string): string {
    // Try to parse as a date and return in ISO format
    const date = new Date(value);
    if (isNaN(date.getTime())) {
      throw new Error(`Cannot convert "${value}" to date`);
    }
    return date.toISOString().split('T')[0];
  }

  /**
   * Parse a timestamp value
   */
  private parseTimestamp(value: string): string {
    const date = new Date(value);
    if (isNaN(date.getTime())) {
      throw new Error(`Cannot convert "${value}" to timestamp`);
    }
    return date.toISOString();
  }

  /**
   * Read file content as text
   */
  private readFileAsText(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  }
}
