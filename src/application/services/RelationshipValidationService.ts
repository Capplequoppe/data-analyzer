import type { Relationship } from '@domain/data-management/entities';
import type { DataType } from '@domain/data-management/value-objects';
import { areTypesCompatible } from '@domain/data-management/value-objects';

import type { TableRepository } from '@application/ports/TableRepository';

/**
 * Validation error types for relationships
 */
export type RelationshipValidationErrorType =
  | 'SOURCE_TABLE_NOT_FOUND'
  | 'SOURCE_COLUMN_NOT_FOUND'
  | 'TARGET_TABLE_NOT_FOUND'
  | 'TARGET_COLUMN_NOT_FOUND'
  | 'TYPE_INCOMPATIBLE';

/**
 * Validation error for relationships
 */
export interface RelationshipValidationError {
  type: RelationshipValidationErrorType;
  message: string;
}

/**
 * Validation warning for relationships
 */
export interface RelationshipValidationWarning {
  message: string;
}

/**
 * Result of relationship validation
 */
export interface RelationshipValidationResult {
  valid: boolean;
  errors: RelationshipValidationError[];
  warnings: RelationshipValidationWarning[];
}

/**
 * Service for validating relationships against actual table schemas.
 *
 * This service checks:
 * - Source table exists
 * - Source column exists in source table
 * - Target table exists
 * - Target column exists in target table
 * - Data types are compatible
 */
export class RelationshipValidationService {
  constructor(private readonly tableRepository: TableRepository) {}

  /**
   * Validate a relationship against the current database schema.
   *
   * @param relationship The relationship to validate
   * @returns Validation result with errors and warnings
   */
  async validate(relationship: Relationship): Promise<RelationshipValidationResult> {
    const errors: RelationshipValidationError[] = [];
    const warnings: RelationshipValidationWarning[] = [];

    // Get source table
    const sourceTable = await this.tableRepository.findById(relationship.sourceTableId);
    if (!sourceTable) {
      errors.push({
        type: 'SOURCE_TABLE_NOT_FOUND',
        message: `Source table not found: ${relationship.sourceTableId}`,
      });
    }

    // Get target table
    const targetTable = await this.tableRepository.findById(relationship.targetTableId);
    if (!targetTable) {
      errors.push({
        type: 'TARGET_TABLE_NOT_FOUND',
        message: `Target table not found: ${relationship.targetTableId}`,
      });
    }

    // If tables don't exist, return early
    if (!sourceTable || !targetTable) {
      return { valid: false, errors, warnings };
    }

    // Check source column exists
    const sourceColumn = sourceTable.getColumn(relationship.sourceColumnName.value);
    if (!sourceColumn) {
      errors.push({
        type: 'SOURCE_COLUMN_NOT_FOUND',
        message: `Column '${relationship.sourceColumnName.value}' not found in table '${sourceTable.name.value}'`,
      });
    }

    // Check target column exists
    const targetColumn = targetTable.getColumn(relationship.targetColumnName.value);
    if (!targetColumn) {
      errors.push({
        type: 'TARGET_COLUMN_NOT_FOUND',
        message: `Column '${relationship.targetColumnName.value}' not found in table '${targetTable.name.value}'`,
      });
    }

    // If columns don't exist, return early
    if (!sourceColumn || !targetColumn) {
      return { valid: false, errors, warnings };
    }

    // Check type compatibility
    const sourceType = sourceColumn.dataType;
    const targetType = targetColumn.dataType;

    if (sourceType !== targetType) {
      if (areTypesCompatible(sourceType, targetType)) {
        warnings.push({
          message: `Column types differ but are compatible: ${sourceType} and ${targetType}`,
        });
      } else {
        errors.push({
          type: 'TYPE_INCOMPATIBLE',
          message: `Column types are incompatible: ${sourceType} and ${targetType}`,
        });
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validate a relationship and return a simple boolean.
   *
   * @param relationship The relationship to validate
   * @returns True if the relationship is valid
   */
  async isValid(relationship: Relationship): Promise<boolean> {
    const result = await this.validate(relationship);
    return result.valid;
  }

  /**
   * Get column information for a table to help with relationship creation.
   *
   * @param tableId The table ID
   * @returns Column information or null if table not found
   */
  async getTableColumns(
    tableId: string
  ): Promise<Array<{ name: string; dataType: DataType; nullable: boolean }> | null> {
    const table = await this.tableRepository.findById(tableId as import('@domain/shared').TableId);
    if (!table) {
      return null;
    }

    return table.columns.map((col) => ({
      name: col.name.value,
      dataType: col.dataType,
      nullable: col.nullable,
    }));
  }

  /**
   * Find potential matching columns between two tables.
   * Matches are based on column name similarity.
   *
   * @param sourceTableId The source table ID
   * @param targetTableId The target table ID
   * @returns Array of potential column matches
   */
  async findPotentialMatches(
    sourceTableId: string,
    targetTableId: string
  ): Promise<
    Array<{
      sourceColumn: string;
      targetColumn: string;
      score: 'exact' | 'similar' | 'type_match';
      compatible: boolean;
    }>
  > {
    const sourceTable = await this.tableRepository.findById(
      sourceTableId as import('@domain/shared').TableId
    );
    const targetTable = await this.tableRepository.findById(
      targetTableId as import('@domain/shared').TableId
    );

    if (!sourceTable || !targetTable) {
      return [];
    }

    const matches: Array<{
      sourceColumn: string;
      targetColumn: string;
      score: 'exact' | 'similar' | 'type_match';
      compatible: boolean;
    }> = [];

    for (const sourceCol of sourceTable.columns) {
      for (const targetCol of targetTable.columns) {
        const sourceNameLower = sourceCol.name.value.toLowerCase();
        const targetNameLower = targetCol.name.value.toLowerCase();
        const compatible = areTypesCompatible(sourceCol.dataType, targetCol.dataType);

        // Exact name match
        if (sourceNameLower === targetNameLower) {
          matches.push({
            sourceColumn: sourceCol.name.value,
            targetColumn: targetCol.name.value,
            score: 'exact',
            compatible,
          });
          continue;
        }

        // Similar name match (one contains the other, or _id suffix pattern)
        if (
          sourceNameLower.includes(targetNameLower) ||
          targetNameLower.includes(sourceNameLower) ||
          sourceNameLower.replace(/_id$/, '') === targetNameLower.replace(/_id$/, '') ||
          sourceNameLower.replace(/id$/, '') === targetNameLower.replace(/id$/, '')
        ) {
          matches.push({
            sourceColumn: sourceCol.name.value,
            targetColumn: targetCol.name.value,
            score: 'similar',
            compatible,
          });
          continue;
        }

        // Same type (only if types are identical and not TEXT to avoid too many matches)
        if (sourceCol.dataType === targetCol.dataType && sourceCol.dataType !== 'TEXT') {
          matches.push({
            sourceColumn: sourceCol.name.value,
            targetColumn: targetCol.name.value,
            score: 'type_match',
            compatible: true,
          });
        }
      }
    }

    // Sort by score priority: exact > similar > type_match
    const scoreOrder = { exact: 0, similar: 1, type_match: 2 };
    matches.sort((a, b) => scoreOrder[a.score] - scoreOrder[b.score]);

    return matches;
  }
}
