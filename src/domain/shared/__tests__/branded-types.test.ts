import { describe, it, expect } from 'vitest';

import {
  createTableId,
  createQueryId,
  createChartId,
  createDashboardId,
  createRelationshipId,
  isValidUuid,
} from '../branded-types';

describe('Branded Types', () => {
  describe('createTableId', () => {
    it('should generate a valid UUID when no value provided', () => {
      const id = createTableId();
      expect(isValidUuid(id)).toBe(true);
    });

    it('should use provided value', () => {
      const uuid = '550e8400-e29b-41d4-a716-446655440000';
      const id = createTableId(uuid);
      expect(id).toBe(uuid);
    });

    it('should throw for invalid UUID', () => {
      expect(() => createTableId('not-a-uuid')).toThrow('Invalid TableId format');
    });
  });

  describe('createQueryId', () => {
    it('should generate a valid UUID when no value provided', () => {
      const id = createQueryId();
      expect(isValidUuid(id)).toBe(true);
    });

    it('should use provided value', () => {
      const uuid = '550e8400-e29b-41d4-a716-446655440000';
      const id = createQueryId(uuid);
      expect(id).toBe(uuid);
    });

    it('should throw for invalid UUID', () => {
      expect(() => createQueryId('invalid')).toThrow('Invalid QueryId format');
    });
  });

  describe('createChartId', () => {
    it('should generate a valid UUID when no value provided', () => {
      const id = createChartId();
      expect(isValidUuid(id)).toBe(true);
    });

    it('should throw for invalid UUID', () => {
      expect(() => createChartId('invalid')).toThrow('Invalid ChartId format');
    });
  });

  describe('createDashboardId', () => {
    it('should generate a valid UUID when no value provided', () => {
      const id = createDashboardId();
      expect(isValidUuid(id)).toBe(true);
    });

    it('should throw for invalid UUID', () => {
      expect(() => createDashboardId('invalid')).toThrow('Invalid DashboardId format');
    });
  });

  describe('createRelationshipId', () => {
    it('should generate a valid UUID when no value provided', () => {
      const id = createRelationshipId();
      expect(isValidUuid(id)).toBe(true);
    });

    it('should throw for invalid UUID', () => {
      expect(() => createRelationshipId('invalid')).toThrow('Invalid RelationshipId format');
    });
  });

  describe('isValidUuid', () => {
    it('should return true for valid UUID v4', () => {
      expect(isValidUuid('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
    });

    it('should return false for invalid format', () => {
      expect(isValidUuid('not-a-uuid')).toBe(false);
    });
  });

  // Type safety test (compile-time)
  // This test documents the intended behavior - these assignments should fail at compile time
  it('should provide type safety (documentation test)', () => {
    const tableId = createTableId();
    const queryId = createQueryId();

    // Both are strings at runtime
    expect(typeof tableId).toBe('string');
    expect(typeof queryId).toBe('string');

    // But TypeScript would prevent: const x: QueryId = tableId;
    // This is enforced at compile time, not runtime
  });
});
