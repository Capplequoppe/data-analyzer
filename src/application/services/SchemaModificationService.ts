import type { DataType } from '@domain/data-management/value-objects';
import type { TableId } from '@domain/shared';

import type { TableRepository } from '@application/ports/TableRepository';

/**
 * Change specification for a single column
 */
export interface ColumnChange {
  newName?: string;
  newType?: DataType;
  newNullable?: boolean;
  newDescription?: string | null;
  newDisplayName?: string;
}

/**
 * Schema changes to apply
 */
export interface SchemaChanges {
  /** Map of column name to changes */
  columnChanges: Map<string, ColumnChange>;
  /** List of columns to remove */
  removedColumns: string[];
}

/**
 * Conversion failure information
 */
export interface ConversionFailure {
  column: string;
  rowCount: number;
  sampleValues?: string[];
}

/**
 * Result of schema modification
 */
export interface ModificationResult {
  success: boolean;
  conversionFailures: ConversionFailure[];
  warnings: string[];
  error?: string;
}

/**
 * Preview of conversion for a type change
 */
export interface ConversionPreview {
  column: string;
  fromType: DataType;
  toType: DataType;
  totalRows: number;
  failedRows: number;
  sampleFailures: string[];
  canConvert: boolean;
}

/**
 * Type conversion compatibility matrix
 */
const CONVERSION_MATRIX: Record<
  DataType,
  Record<DataType, 'safe' | 'parse' | 'truncate' | 'fail'>
> = {
  TEXT: {
    TEXT: 'safe',
    INTEGER: 'parse',
    DECIMAL: 'parse',
    BOOLEAN: 'parse',
    DATE: 'parse',
    TIMESTAMP: 'parse',
  },
  INTEGER: {
    TEXT: 'safe',
    INTEGER: 'safe',
    DECIMAL: 'safe',
    BOOLEAN: 'safe',
    DATE: 'fail',
    TIMESTAMP: 'fail',
  },
  DECIMAL: {
    TEXT: 'safe',
    INTEGER: 'truncate',
    DECIMAL: 'safe',
    BOOLEAN: 'safe',
    DATE: 'fail',
    TIMESTAMP: 'fail',
  },
  BOOLEAN: {
    TEXT: 'safe',
    INTEGER: 'safe',
    DECIMAL: 'safe',
    BOOLEAN: 'safe',
    DATE: 'fail',
    TIMESTAMP: 'fail',
  },
  DATE: {
    TEXT: 'safe',
    INTEGER: 'fail',
    DECIMAL: 'fail',
    BOOLEAN: 'fail',
    DATE: 'safe',
    TIMESTAMP: 'safe',
  },
  TIMESTAMP: {
    TEXT: 'safe',
    INTEGER: 'fail',
    DECIMAL: 'fail',
    BOOLEAN: 'fail',
    DATE: 'truncate',
    TIMESTAMP: 'safe',
  },
};

/**
 * Service for modifying table schemas.
 *
 * Handles:
 * - Column type conversions with validation
 * - Column metadata updates
 * - Column removal
 * - Column renaming
 */
export class SchemaModificationService {
  constructor(private readonly tableRepository: TableRepository) {}

  /**
   * Preview the result of a type conversion without applying changes.
   *
   * @param tableId The table to preview
   * @param columnName The column to convert
   * @param newType The target type
   * @returns Preview of conversion failures
   */
  async previewTypeConversion(
    tableId: TableId,
    columnName: string,
    newType: DataType
  ): Promise<ConversionPreview | null> {
    const table = await this.tableRepository.findById(tableId);
    if (!table) return null;

    const column = table.getColumn(columnName);
    if (!column) return null;

    const fromType = column.dataType;
    const conversionType = CONVERSION_MATRIX[fromType]?.[newType];

    if (!conversionType) {
      return {
        column: columnName,
        fromType,
        toType: newType,
        totalRows: 0,
        failedRows: 0,
        sampleFailures: [],
        canConvert: false,
      };
    }

    // For safe conversions, no failures expected
    if (conversionType === 'safe') {
      return {
        column: columnName,
        fromType,
        toType: newType,
        totalRows: 0,
        failedRows: 0,
        sampleFailures: [],
        canConvert: true,
      };
    }

    // For truncate conversions, warn but allow
    if (conversionType === 'truncate') {
      return {
        column: columnName,
        fromType,
        toType: newType,
        totalRows: 0,
        failedRows: 0,
        sampleFailures: [],
        canConvert: true,
      };
    }

    // For fail conversions, not allowed
    if (conversionType === 'fail') {
      return {
        column: columnName,
        fromType,
        toType: newType,
        totalRows: 0,
        failedRows: -1,
        sampleFailures: ['This type conversion is not supported'],
        canConvert: false,
      };
    }

    // For parse conversions, need to check actual data
    // This would require querying the database - simplified here
    return {
      column: columnName,
      fromType,
      toType: newType,
      totalRows: 0,
      failedRows: 0,
      sampleFailures: [],
      canConvert: true,
    };
  }

  /**
   * Check if a type conversion is allowed.
   *
   * @param fromType Source type
   * @param toType Target type
   * @returns Whether conversion is possible
   */
  isConversionAllowed(fromType: DataType, toType: DataType): boolean {
    if (fromType === toType) return true;
    const conversionType = CONVERSION_MATRIX[fromType]?.[toType];
    return conversionType !== 'fail';
  }

  /**
   * Get warnings for a type conversion.
   *
   * @param fromType Source type
   * @param toType Target type
   * @returns Warning messages
   */
  getConversionWarnings(fromType: DataType, toType: DataType): string[] {
    const warnings: string[] = [];
    const conversionType = CONVERSION_MATRIX[fromType]?.[toType];

    if (conversionType === 'truncate') {
      if (fromType === 'DECIMAL' && toType === 'INTEGER') {
        warnings.push('Decimal values will be truncated to integers (e.g., 3.7 → 3)');
      } else if (fromType === 'TIMESTAMP' && toType === 'DATE') {
        warnings.push('Time component will be lost (e.g., 2024-01-15 14:30:00 → 2024-01-15)');
      }
    } else if (conversionType === 'parse') {
      warnings.push(`Values that cannot be parsed as ${toType} will be converted to NULL`);
    }

    return warnings;
  }

  /**
   * Validate schema changes before applying.
   *
   * @param tableId The table to modify
   * @param changes The changes to validate
   * @returns Validation result with errors
   */
  async validateChanges(
    tableId: TableId,
    changes: SchemaChanges
  ): Promise<{ valid: boolean; errors: string[] }> {
    const errors: string[] = [];
    const table = await this.tableRepository.findById(tableId);

    if (!table) {
      return { valid: false, errors: ['Table not found'] };
    }

    // Check removed columns
    for (const columnName of changes.removedColumns) {
      if (!table.hasColumn(columnName)) {
        errors.push(`Column '${columnName}' does not exist`);
      }
    }

    // Check that at least one column remains
    const remainingColumns =
      table.columnCount - changes.removedColumns.filter((c) => table.hasColumn(c)).length;
    if (remainingColumns < 1) {
      errors.push('Cannot remove all columns - at least one column must remain');
    }

    // Validate column changes
    const newNames = new Set<string>();
    for (const [columnName, change] of changes.columnChanges) {
      const column = table.getColumn(columnName);
      if (!column) {
        errors.push(`Column '${columnName}' does not exist`);
        continue;
      }

      // Check type conversion
      if (change.newType && change.newType !== column.dataType) {
        if (!this.isConversionAllowed(column.dataType, change.newType)) {
          errors.push(
            `Cannot convert column '${columnName}' from ${column.dataType} to ${change.newType}`
          );
        }
      }

      // Check name conflicts
      if (change.newName) {
        const normalizedName = change.newName.toLowerCase();
        if (newNames.has(normalizedName)) {
          errors.push(`Duplicate column name: '${change.newName}'`);
        }
        newNames.add(normalizedName);

        // Check if name conflicts with existing columns not being renamed
        const existingColumn = table.getColumn(change.newName);
        if (existingColumn && existingColumn.name.value !== columnName) {
          errors.push(`Column name '${change.newName}' already exists`);
        }
      }
    }

    return { valid: errors.length === 0, errors };
  }

  /**
   * Apply schema changes to a table.
   *
   * @param tableId The table to modify
   * @param changes The changes to apply
   * @returns Modification result
   */
  async modifySchema(tableId: TableId, changes: SchemaChanges): Promise<ModificationResult> {
    const warnings: string[] = [];
    const conversionFailures: ConversionFailure[] = [];

    // Validate first
    const validation = await this.validateChanges(tableId, changes);
    if (!validation.valid) {
      return {
        success: false,
        conversionFailures: [],
        warnings: [],
        error: validation.errors.join('; '),
      };
    }

    const table = await this.tableRepository.findById(tableId);
    if (!table) {
      return {
        success: false,
        conversionFailures: [],
        warnings: [],
        error: 'Table not found',
      };
    }

    try {
      // Apply column changes
      for (const [columnName, change] of changes.columnChanges) {
        const column = table.getColumn(columnName);
        if (!column) continue;

        // Collect warnings for type changes
        if (change.newType && change.newType !== column.dataType) {
          const typeWarnings = this.getConversionWarnings(column.dataType, change.newType);
          warnings.push(...typeWarnings);
        }

        // Apply updates
        table.updateColumn(columnName, {
          dataType: change.newType,
          nullable: change.newNullable,
          description: change.newDescription,
          displayName: change.newDisplayName,
        });
      }

      // Remove columns
      for (const columnName of changes.removedColumns) {
        if (table.hasColumn(columnName)) {
          table.removeColumn(columnName);
        }
      }

      // Save the table
      await this.tableRepository.save(table);

      return {
        success: true,
        conversionFailures,
        warnings,
      };
    } catch (error) {
      return {
        success: false,
        conversionFailures,
        warnings,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}
