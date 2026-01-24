import { describe, it, expect, beforeEach, vi } from 'vitest';

import { Relationship } from '@domain/data-management/entities';
import { RelationshipType } from '@domain/data-management/value-objects';
import type { TableId } from '@domain/shared';
import { createTableId, createRelationshipId } from '@domain/shared';

import {
  EntityNotFoundError,
  DuplicateEntityError,
  PersistenceError,
} from '@application/ports/RepositoryErrors';

import {
  DuckDBRelationshipRepository,
  resetDuckDBRelationshipRepository,
} from '../DuckDBRelationshipRepository';
import type { DuckDBService } from '../DuckDBService';

// Test UUIDs (version 4 format: xxxxxxxx-xxxx-4xxx-[89ab]xxx-xxxxxxxxxxxx)
const TABLE_1_ID = '11111111-1111-4111-8111-111111111111';
const TABLE_2_ID = '22222222-2222-4222-8222-222222222222';
const TABLE_3_ID = '33333333-3333-4333-8333-333333333333';
const TABLE_4_ID = '44444444-4444-4444-8444-444444444444';
const REL_1_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const REL_2_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const REL_123_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const NONEXISTENT_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

// ============================================================================
// Mocks
// ============================================================================

function createMockDuckDBService(): DuckDBService {
  return {
    execute: vi.fn().mockResolvedValue(undefined),
    query: vi.fn().mockResolvedValue([]),
    queryOne: vi.fn().mockResolvedValue(null),
    isReady: vi.fn().mockReturnValue(true),
    getDb: vi.fn(),
    initialize: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
  } as unknown as DuckDBService;
}

function createTestRelationship(overrides?: {
  sourceTableId?: TableId;
  targetTableId?: TableId;
  sourceColumn?: string;
  targetColumn?: string;
  type?: RelationshipType;
  name?: string | null;
}): Relationship {
  const sourceTableId = overrides?.sourceTableId ?? createTableId(TABLE_1_ID);
  const targetTableId = overrides?.targetTableId ?? createTableId(TABLE_2_ID);

  return Relationship.create({
    name: overrides?.name ?? null,
    sourceTableId,
    sourceColumnName: overrides?.sourceColumn ?? 'foreign_id',
    targetTableId,
    targetColumnName: overrides?.targetColumn ?? 'id',
    type: overrides?.type ?? RelationshipType.ONE_TO_MANY,
  });
}

// ============================================================================
// Tests
// ============================================================================

describe('DuckDBRelationshipRepository', () => {
  let mockDb: DuckDBService;
  let repository: DuckDBRelationshipRepository;

  beforeEach(() => {
    resetDuckDBRelationshipRepository();
    mockDb = createMockDuckDBService();
    repository = new DuckDBRelationshipRepository(mockDb);
  });

  describe('ensureMetadataTable', () => {
    it('should create the metadata table on first operation', async () => {
      const relationship = createTestRelationship();

      await repository.save(relationship);

      // Should have called execute for CREATE TABLE and CREATE INDEX
      expect(mockDb.execute).toHaveBeenCalledWith(
        expect.stringContaining('CREATE TABLE IF NOT EXISTS _data_lens_relationships')
      );
      expect(mockDb.execute).toHaveBeenCalledWith(
        expect.stringContaining('CREATE INDEX IF NOT EXISTS idx_rel_source_table')
      );
      expect(mockDb.execute).toHaveBeenCalledWith(
        expect.stringContaining('CREATE INDEX IF NOT EXISTS idx_rel_target_table')
      );
    });

    it('should only create the table once', async () => {
      const relationship1 = createTestRelationship();
      const relationship2 = createTestRelationship({
        sourceTableId: createTableId(TABLE_3_ID),
      });

      await repository.save(relationship1);
      const executeCallCount = (mockDb.execute as ReturnType<typeof vi.fn>).mock.calls.length;

      await repository.save(relationship2);

      // Only INSERT should be called, not CREATE TABLE again
      expect((mockDb.execute as ReturnType<typeof vi.fn>).mock.calls.length).toBe(
        executeCallCount + 1
      );
    });
  });

  describe('save', () => {
    it('should insert a new relationship', async () => {
      const relationship = createTestRelationship({ name: 'test_relationship' });
      vi.mocked(mockDb.queryOne).mockResolvedValueOnce(null); // findById returns null
      vi.mocked(mockDb.queryOne).mockResolvedValueOnce({ count: 0 }); // exists returns 0

      await repository.save(relationship);

      expect(mockDb.execute).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO _data_lens_relationships'),
        expect.arrayContaining([
          relationship.id,
          'test_relationship',
          relationship.sourceTableId,
          'foreign_id',
          relationship.targetTableId,
          'id',
          'ONE_TO_MANY',
        ])
      );
    });

    it('should update an existing relationship', async () => {
      const relationship = createTestRelationship();
      const existingRow = {
        id: relationship.id,
        name: null,
        source_table_id: relationship.sourceTableId,
        source_column: 'foreign_id',
        target_table_id: relationship.targetTableId,
        target_column: 'id',
        relationship_type: 'ONE_TO_MANY',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      vi.mocked(mockDb.queryOne).mockResolvedValueOnce(existingRow);

      await repository.save(relationship);

      expect(mockDb.execute).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE _data_lens_relationships'),
        expect.arrayContaining([relationship.id])
      );
    });

    it('should throw DuplicateEntityError if equivalent relationship exists', async () => {
      const relationship = createTestRelationship();
      vi.mocked(mockDb.queryOne).mockResolvedValueOnce(null); // findById returns null
      vi.mocked(mockDb.queryOne).mockResolvedValueOnce({ count: 1 }); // exists returns 1

      await expect(repository.save(relationship)).rejects.toThrow(DuplicateEntityError);
    });

    it('should throw PersistenceError on database error', async () => {
      const relationship = createTestRelationship();
      vi.mocked(mockDb.execute).mockRejectedValueOnce(new Error('DB error'));

      await expect(repository.save(relationship)).rejects.toThrow(PersistenceError);
    });
  });

  describe('findById', () => {
    it('should return relationship when found', async () => {
      const row = {
        id: REL_123_ID,
        name: 'test_rel',
        source_table_id: TABLE_1_ID,
        source_column: 'foreign_id',
        target_table_id: TABLE_2_ID,
        target_column: 'id',
        relationship_type: 'ONE_TO_MANY',
        created_at: '2024-01-01T00:00:00.000Z',
        updated_at: '2024-01-01T00:00:00.000Z',
      };
      vi.mocked(mockDb.queryOne).mockResolvedValueOnce(row);

      const result = await repository.findById(createRelationshipId(REL_123_ID));

      expect(result).not.toBeNull();
      expect(result?.id).toBe(REL_123_ID);
      expect(result?.name).toBe('test_rel');
      expect(result?.sourceColumnName.value).toBe('foreign_id');
      expect(result?.type).toBe(RelationshipType.ONE_TO_MANY);
    });

    it('should return null when not found', async () => {
      vi.mocked(mockDb.queryOne).mockResolvedValueOnce(null);

      const result = await repository.findById(createRelationshipId(NONEXISTENT_ID));

      expect(result).toBeNull();
    });

    it('should throw PersistenceError on database error', async () => {
      vi.mocked(mockDb.queryOne).mockRejectedValueOnce(new Error('DB error'));

      await expect(repository.findById(createRelationshipId(REL_123_ID))).rejects.toThrow(
        PersistenceError
      );
    });
  });

  describe('findByTableId', () => {
    it('should return relationships involving the table', async () => {
      const rows = [
        {
          id: REL_1_ID,
          name: null,
          source_table_id: TABLE_1_ID,
          source_column: 'col_a',
          target_table_id: TABLE_2_ID,
          target_column: 'col_b',
          relationship_type: 'ONE_TO_MANY',
          created_at: '2024-01-01T00:00:00.000Z',
          updated_at: '2024-01-01T00:00:00.000Z',
        },
        {
          id: REL_2_ID,
          name: null,
          source_table_id: TABLE_3_ID,
          source_column: 'col_c',
          target_table_id: TABLE_1_ID,
          target_column: 'col_d',
          relationship_type: 'ONE_TO_ONE',
          created_at: '2024-01-01T00:00:00.000Z',
          updated_at: '2024-01-01T00:00:00.000Z',
        },
      ];
      vi.mocked(mockDb.query).mockResolvedValueOnce(rows);

      const result = await repository.findByTableId(createTableId(TABLE_1_ID));

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe(REL_1_ID);
      expect(result[1].id).toBe(REL_2_ID);
    });

    it('should return empty array when no relationships found', async () => {
      vi.mocked(mockDb.query).mockResolvedValueOnce([]);

      const result = await repository.findByTableId(createTableId(TABLE_1_ID));

      expect(result).toEqual([]);
    });
  });

  describe('findBySourceTable', () => {
    it('should return relationships where table is source', async () => {
      const rows = [
        {
          id: REL_1_ID,
          name: null,
          source_table_id: TABLE_1_ID,
          source_column: 'col_a',
          target_table_id: TABLE_2_ID,
          target_column: 'col_b',
          relationship_type: 'ONE_TO_MANY',
          created_at: '2024-01-01T00:00:00.000Z',
          updated_at: '2024-01-01T00:00:00.000Z',
        },
      ];
      vi.mocked(mockDb.query).mockResolvedValueOnce(rows);

      const result = await repository.findBySourceTable(createTableId(TABLE_1_ID));

      expect(result).toHaveLength(1);
      expect(result[0].sourceTableId).toBe(TABLE_1_ID);
    });
  });

  describe('findByTargetTable', () => {
    it('should return relationships where table is target', async () => {
      const rows = [
        {
          id: REL_1_ID,
          name: null,
          source_table_id: TABLE_2_ID,
          source_column: 'col_a',
          target_table_id: TABLE_1_ID,
          target_column: 'col_b',
          relationship_type: 'MANY_TO_ONE',
          created_at: '2024-01-01T00:00:00.000Z',
          updated_at: '2024-01-01T00:00:00.000Z',
        },
      ];
      vi.mocked(mockDb.query).mockResolvedValueOnce(rows);

      const result = await repository.findByTargetTable(createTableId(TABLE_1_ID));

      expect(result).toHaveLength(1);
      expect(result[0].targetTableId).toBe(TABLE_1_ID);
    });
  });

  describe('findAll', () => {
    it('should return all relationships', async () => {
      const rows = [
        {
          id: REL_1_ID,
          name: null,
          source_table_id: TABLE_1_ID,
          source_column: 'col_a',
          target_table_id: TABLE_2_ID,
          target_column: 'col_b',
          relationship_type: 'ONE_TO_MANY',
          created_at: '2024-01-01T00:00:00.000Z',
          updated_at: '2024-01-01T00:00:00.000Z',
        },
        {
          id: REL_2_ID,
          name: 'named_rel',
          source_table_id: TABLE_3_ID,
          source_column: 'col_c',
          target_table_id: TABLE_4_ID,
          target_column: 'col_d',
          relationship_type: 'ONE_TO_ONE',
          created_at: '2024-01-02T00:00:00.000Z',
          updated_at: '2024-01-02T00:00:00.000Z',
        },
      ];
      vi.mocked(mockDb.query).mockResolvedValueOnce(rows);

      const result = await repository.findAll();

      expect(result).toHaveLength(2);
    });

    it('should return empty array when no relationships exist', async () => {
      vi.mocked(mockDb.query).mockResolvedValueOnce([]);

      const result = await repository.findAll();

      expect(result).toEqual([]);
    });
  });

  describe('delete', () => {
    it('should delete an existing relationship', async () => {
      const row = {
        id: REL_123_ID,
        name: null,
        source_table_id: TABLE_1_ID,
        source_column: 'col_a',
        target_table_id: TABLE_2_ID,
        target_column: 'col_b',
        relationship_type: 'ONE_TO_MANY',
        created_at: '2024-01-01T00:00:00.000Z',
        updated_at: '2024-01-01T00:00:00.000Z',
      };
      vi.mocked(mockDb.queryOne).mockResolvedValueOnce(row);

      await repository.delete(createRelationshipId(REL_123_ID));

      expect(mockDb.execute).toHaveBeenCalledWith(
        expect.stringContaining('DELETE FROM _data_lens_relationships WHERE id = $1'),
        [REL_123_ID]
      );
    });

    it('should throw EntityNotFoundError if relationship does not exist', async () => {
      vi.mocked(mockDb.queryOne).mockResolvedValueOnce(null);

      await expect(repository.delete(createRelationshipId(NONEXISTENT_ID))).rejects.toThrow(
        EntityNotFoundError
      );
    });
  });

  describe('deleteByTableId', () => {
    it('should delete all relationships involving the table', async () => {
      vi.mocked(mockDb.queryOne).mockResolvedValueOnce({ count: 3 });

      const result = await repository.deleteByTableId(createTableId(TABLE_1_ID));

      expect(result).toBe(3);
      expect(mockDb.execute).toHaveBeenCalledWith(
        expect.stringContaining('DELETE FROM _data_lens_relationships'),
        [TABLE_1_ID]
      );
    });

    it('should return 0 if no relationships to delete', async () => {
      vi.mocked(mockDb.queryOne).mockResolvedValueOnce({ count: 0 });

      const result = await repository.deleteByTableId(createTableId(TABLE_1_ID));

      expect(result).toBe(0);
    });
  });

  describe('exists', () => {
    it('should return true if relationship exists', async () => {
      vi.mocked(mockDb.queryOne).mockResolvedValueOnce({ count: 1 });

      const result = await repository.exists(
        createTableId(TABLE_1_ID),
        'col_a',
        createTableId(TABLE_2_ID),
        'col_b'
      );

      expect(result).toBe(true);
    });

    it('should return true for reverse direction relationship', async () => {
      // The exists method checks both directions
      vi.mocked(mockDb.queryOne).mockResolvedValueOnce({ count: 1 });

      const result = await repository.exists(
        createTableId(TABLE_2_ID),
        'col_b',
        createTableId(TABLE_1_ID),
        'col_a'
      );

      expect(result).toBe(true);
    });

    it('should return false if relationship does not exist', async () => {
      vi.mocked(mockDb.queryOne).mockResolvedValueOnce({ count: 0 });

      const result = await repository.exists(
        createTableId(TABLE_1_ID),
        'col_a',
        createTableId(TABLE_2_ID),
        'col_b'
      );

      expect(result).toBe(false);
    });
  });
});
