import { describe, it, expect, beforeEach, vi } from 'vitest';

import { Relationship, Table } from '@domain/data-management/entities';
import { RelationshipType, DataType } from '@domain/data-management/value-objects';
import { createTableId } from '@domain/shared';

import type { TableRepository } from '@application/ports/TableRepository';

import { RelationshipValidationService } from '../RelationshipValidationService';

// Test UUIDs (version 4 format: xxxxxxxx-xxxx-4xxx-[89ab]xxx-xxxxxxxxxxxx)
const TABLE_1_ID = '11111111-1111-4111-8111-111111111111';
const TABLE_2_ID = '22222222-2222-4222-8222-222222222222';
const NONEXISTENT_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

// ============================================================================
// Mocks
// ============================================================================

function createMockTableRepository(): TableRepository {
  return {
    save: vi.fn(),
    findById: vi.fn(),
    findAll: vi.fn(),
    findByName: vi.fn(),
    delete: vi.fn(),
    exists: vi.fn(),
    count: vi.fn(),
  } as unknown as TableRepository;
}

function createTestTable(
  _id: string,
  name: string,
  columns: Array<{ name: string; dataType: DataType; nullable?: boolean }>
): Table {
  return Table.create({
    name,
    columns: columns.map((col) => ({
      name: col.name,
      dataType: col.dataType,
      nullable: col.nullable ?? true,
    })),
  });
}

function createTestRelationship(
  sourceTableId: string,
  sourceColumn: string,
  targetTableId: string,
  targetColumn: string
): Relationship {
  return Relationship.create({
    sourceTableId: createTableId(sourceTableId),
    sourceColumnName: sourceColumn,
    targetTableId: createTableId(targetTableId),
    targetColumnName: targetColumn,
    type: RelationshipType.ONE_TO_MANY,
  });
}

// ============================================================================
// Tests
// ============================================================================

describe('RelationshipValidationService', () => {
  let mockTableRepository: TableRepository;
  let service: RelationshipValidationService;

  beforeEach(() => {
    mockTableRepository = createMockTableRepository();
    service = new RelationshipValidationService(mockTableRepository);
  });

  describe('validate', () => {
    it('should return valid when all checks pass', async () => {
      const sourceTable = createTestTable(TABLE_1_ID, 'orders', [
        { name: 'order_id', dataType: DataType.INTEGER },
        { name: 'customer_id', dataType: DataType.INTEGER },
      ]);
      const targetTable = createTestTable(TABLE_2_ID, 'customers', [
        { name: 'customer_id', dataType: DataType.INTEGER },
        { name: 'name', dataType: DataType.TEXT },
      ]);

      vi.mocked(mockTableRepository.findById)
        .mockResolvedValueOnce(sourceTable)
        .mockResolvedValueOnce(targetTable);

      const relationship = createTestRelationship(
        TABLE_1_ID,
        'customer_id',
        TABLE_2_ID,
        'customer_id'
      );

      const result = await service.validate(relationship);

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.warnings).toHaveLength(0);
    });

    it('should return error when source table not found', async () => {
      vi.mocked(mockTableRepository.findById)
        .mockResolvedValueOnce(null) // source not found
        .mockResolvedValueOnce(
          createTestTable(TABLE_2_ID, 'customers', [
            { name: 'customer_id', dataType: DataType.INTEGER },
          ])
        );

      const relationship = createTestRelationship(
        TABLE_1_ID,
        'customer_id',
        TABLE_2_ID,
        'customer_id'
      );

      const result = await service.validate(relationship);

      expect(result.valid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].type).toBe('SOURCE_TABLE_NOT_FOUND');
    });

    it('should return error when target table not found', async () => {
      vi.mocked(mockTableRepository.findById)
        .mockResolvedValueOnce(
          createTestTable(TABLE_1_ID, 'orders', [
            { name: 'customer_id', dataType: DataType.INTEGER },
          ])
        )
        .mockResolvedValueOnce(null); // target not found

      const relationship = createTestRelationship(
        TABLE_1_ID,
        'customer_id',
        TABLE_2_ID,
        'customer_id'
      );

      const result = await service.validate(relationship);

      expect(result.valid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].type).toBe('TARGET_TABLE_NOT_FOUND');
    });

    it('should return error when source column not found', async () => {
      const sourceTable = createTestTable(TABLE_1_ID, 'orders', [
        { name: 'order_id', dataType: DataType.INTEGER },
      ]);
      const targetTable = createTestTable(TABLE_2_ID, 'customers', [
        { name: 'customer_id', dataType: DataType.INTEGER },
      ]);

      vi.mocked(mockTableRepository.findById)
        .mockResolvedValueOnce(sourceTable)
        .mockResolvedValueOnce(targetTable);

      const relationship = createTestRelationship(
        TABLE_1_ID,
        'nonexistent_column',
        TABLE_2_ID,
        'customer_id'
      );

      const result = await service.validate(relationship);

      expect(result.valid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].type).toBe('SOURCE_COLUMN_NOT_FOUND');
    });

    it('should return error when target column not found', async () => {
      const sourceTable = createTestTable(TABLE_1_ID, 'orders', [
        { name: 'customer_id', dataType: DataType.INTEGER },
      ]);
      const targetTable = createTestTable(TABLE_2_ID, 'customers', [
        { name: 'id', dataType: DataType.INTEGER },
      ]);

      vi.mocked(mockTableRepository.findById)
        .mockResolvedValueOnce(sourceTable)
        .mockResolvedValueOnce(targetTable);

      const relationship = createTestRelationship(
        TABLE_1_ID,
        'customer_id',
        TABLE_2_ID,
        'nonexistent_column'
      );

      const result = await service.validate(relationship);

      expect(result.valid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].type).toBe('TARGET_COLUMN_NOT_FOUND');
    });

    it('should return error when column types are incompatible', async () => {
      const sourceTable = createTestTable(TABLE_1_ID, 'orders', [
        { name: 'customer_id', dataType: DataType.TEXT },
      ]);
      const targetTable = createTestTable(TABLE_2_ID, 'customers', [
        { name: 'customer_id', dataType: DataType.DATE },
      ]);

      vi.mocked(mockTableRepository.findById)
        .mockResolvedValueOnce(sourceTable)
        .mockResolvedValueOnce(targetTable);

      const relationship = createTestRelationship(
        TABLE_1_ID,
        'customer_id',
        TABLE_2_ID,
        'customer_id'
      );

      const result = await service.validate(relationship);

      expect(result.valid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].type).toBe('TYPE_INCOMPATIBLE');
    });

    it('should return warning when column types differ but are compatible', async () => {
      const sourceTable = createTestTable(TABLE_1_ID, 'orders', [
        { name: 'amount', dataType: DataType.INTEGER },
      ]);
      const targetTable = createTestTable(TABLE_2_ID, 'products', [
        { name: 'price', dataType: DataType.DECIMAL },
      ]);

      vi.mocked(mockTableRepository.findById)
        .mockResolvedValueOnce(sourceTable)
        .mockResolvedValueOnce(targetTable);

      const relationship = createTestRelationship(TABLE_1_ID, 'amount', TABLE_2_ID, 'price');

      const result = await service.validate(relationship);

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.warnings).toHaveLength(1);
      expect(result.warnings[0].message).toContain('compatible');
    });

    it('should return multiple errors when multiple validations fail', async () => {
      vi.mocked(mockTableRepository.findById)
        .mockResolvedValueOnce(null) // source not found
        .mockResolvedValueOnce(null); // target not found

      const relationship = createTestRelationship(
        TABLE_1_ID,
        'customer_id',
        TABLE_2_ID,
        'customer_id'
      );

      const result = await service.validate(relationship);

      expect(result.valid).toBe(false);
      expect(result.errors).toHaveLength(2);
      expect(result.errors.map((e) => e.type)).toContain('SOURCE_TABLE_NOT_FOUND');
      expect(result.errors.map((e) => e.type)).toContain('TARGET_TABLE_NOT_FOUND');
    });
  });

  describe('isValid', () => {
    it('should return true when relationship is valid', async () => {
      const sourceTable = createTestTable(TABLE_1_ID, 'orders', [
        { name: 'customer_id', dataType: DataType.INTEGER },
      ]);
      const targetTable = createTestTable(TABLE_2_ID, 'customers', [
        { name: 'customer_id', dataType: DataType.INTEGER },
      ]);

      vi.mocked(mockTableRepository.findById)
        .mockResolvedValueOnce(sourceTable)
        .mockResolvedValueOnce(targetTable);

      const relationship = createTestRelationship(
        TABLE_1_ID,
        'customer_id',
        TABLE_2_ID,
        'customer_id'
      );

      const result = await service.isValid(relationship);

      expect(result).toBe(true);
    });

    it('should return false when relationship is invalid', async () => {
      vi.mocked(mockTableRepository.findById).mockResolvedValue(null);

      const relationship = createTestRelationship(
        TABLE_1_ID,
        'customer_id',
        TABLE_2_ID,
        'customer_id'
      );

      const result = await service.isValid(relationship);

      expect(result).toBe(false);
    });
  });

  describe('getTableColumns', () => {
    it('should return column information for existing table', async () => {
      const table = createTestTable(TABLE_1_ID, 'orders', [
        { name: 'order_id', dataType: DataType.INTEGER, nullable: false },
        { name: 'customer_id', dataType: DataType.INTEGER, nullable: true },
        { name: 'amount', dataType: DataType.DECIMAL, nullable: true },
      ]);

      vi.mocked(mockTableRepository.findById).mockResolvedValueOnce(table);

      const result = await service.getTableColumns(TABLE_1_ID);

      expect(result).not.toBeNull();
      expect(result).toHaveLength(3);
      expect(result?.[0]).toEqual({
        name: 'order_id',
        dataType: DataType.INTEGER,
        nullable: false,
      });
    });

    it('should return null for non-existing table', async () => {
      vi.mocked(mockTableRepository.findById).mockResolvedValueOnce(null);

      const result = await service.getTableColumns(NONEXISTENT_ID);

      expect(result).toBeNull();
    });
  });

  describe('findPotentialMatches', () => {
    it('should find exact name matches', async () => {
      const sourceTable = createTestTable(TABLE_1_ID, 'orders', [
        { name: 'customer_id', dataType: DataType.INTEGER },
        { name: 'product_id', dataType: DataType.INTEGER },
      ]);
      const targetTable = createTestTable(TABLE_2_ID, 'customers', [
        { name: 'customer_id', dataType: DataType.INTEGER },
        { name: 'name', dataType: DataType.TEXT },
      ]);

      vi.mocked(mockTableRepository.findById)
        .mockResolvedValueOnce(sourceTable)
        .mockResolvedValueOnce(targetTable);

      const result = await service.findPotentialMatches(TABLE_1_ID, TABLE_2_ID);

      expect(result.length).toBeGreaterThan(0);
      const exactMatch = result.find((m) => m.score === 'exact');
      expect(exactMatch).toBeDefined();
      expect(exactMatch?.sourceColumn).toBe('customer_id');
      expect(exactMatch?.targetColumn).toBe('customer_id');
      expect(exactMatch?.compatible).toBe(true);
    });

    it('should find similar name matches', async () => {
      const sourceTable = createTestTable(TABLE_1_ID, 'orders', [
        { name: 'customer_id', dataType: DataType.INTEGER },
      ]);
      const targetTable = createTestTable(TABLE_2_ID, 'customers', [
        { name: 'id', dataType: DataType.INTEGER },
      ]);

      vi.mocked(mockTableRepository.findById)
        .mockResolvedValueOnce(sourceTable)
        .mockResolvedValueOnce(targetTable);

      const result = await service.findPotentialMatches(TABLE_1_ID, TABLE_2_ID);

      const similarMatch = result.find((m) => m.score === 'similar');
      expect(similarMatch).toBeDefined();
    });

    it('should find type matches for non-TEXT columns', async () => {
      const sourceTable = createTestTable(TABLE_1_ID, 'orders', [
        { name: 'amount', dataType: DataType.DECIMAL },
      ]);
      const targetTable = createTestTable(TABLE_2_ID, 'products', [
        { name: 'price', dataType: DataType.DECIMAL },
      ]);

      vi.mocked(mockTableRepository.findById)
        .mockResolvedValueOnce(sourceTable)
        .mockResolvedValueOnce(targetTable);

      const result = await service.findPotentialMatches(TABLE_1_ID, TABLE_2_ID);

      const typeMatch = result.find((m) => m.score === 'type_match');
      expect(typeMatch).toBeDefined();
      expect(typeMatch?.sourceColumn).toBe('amount');
      expect(typeMatch?.targetColumn).toBe('price');
    });

    it('should return empty array when source table not found', async () => {
      vi.mocked(mockTableRepository.findById)
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(
          createTestTable(TABLE_2_ID, 'customers', [{ name: 'id', dataType: DataType.INTEGER }])
        );

      const result = await service.findPotentialMatches(TABLE_1_ID, TABLE_2_ID);

      expect(result).toEqual([]);
    });

    it('should return empty array when target table not found', async () => {
      vi.mocked(mockTableRepository.findById)
        .mockResolvedValueOnce(
          createTestTable(TABLE_1_ID, 'orders', [{ name: 'id', dataType: DataType.INTEGER }])
        )
        .mockResolvedValueOnce(null);

      const result = await service.findPotentialMatches(TABLE_1_ID, TABLE_2_ID);

      expect(result).toEqual([]);
    });

    it('should sort matches by score priority (exact > similar > type_match)', async () => {
      const sourceTable = createTestTable(TABLE_1_ID, 'orders', [
        { name: 'customer_id', dataType: DataType.INTEGER },
        { name: 'amount', dataType: DataType.DECIMAL },
      ]);
      const targetTable = createTestTable(TABLE_2_ID, 'customers', [
        { name: 'customer_id', dataType: DataType.INTEGER },
        { name: 'id', dataType: DataType.INTEGER },
        { name: 'balance', dataType: DataType.DECIMAL },
      ]);

      vi.mocked(mockTableRepository.findById)
        .mockResolvedValueOnce(sourceTable)
        .mockResolvedValueOnce(targetTable);

      const result = await service.findPotentialMatches(TABLE_1_ID, TABLE_2_ID);

      // Exact matches should come first
      const firstExactIndex = result.findIndex((m) => m.score === 'exact');
      const firstSimilarIndex = result.findIndex((m) => m.score === 'similar');
      const firstTypeMatchIndex = result.findIndex((m) => m.score === 'type_match');

      if (firstExactIndex >= 0 && firstSimilarIndex >= 0) {
        expect(firstExactIndex).toBeLessThan(firstSimilarIndex);
      }
      if (firstSimilarIndex >= 0 && firstTypeMatchIndex >= 0) {
        expect(firstSimilarIndex).toBeLessThan(firstTypeMatchIndex);
      }
    });
  });
});
