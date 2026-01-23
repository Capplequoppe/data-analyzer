import { describe, it, expect } from 'vitest';

import { Entity } from '../Entity';

// Concrete implementation for testing
class TestEntity extends Entity<string> {
  constructor(id: string, createdAt?: Date, updatedAt?: Date) {
    super(id, createdAt, updatedAt);
  }

  // Expose markUpdated for testing
  public update(): void {
    this.markUpdated();
  }
}

describe('Entity', () => {
  describe('constructor', () => {
    it('should create entity with provided id', () => {
      const entity = new TestEntity('test-123');
      expect(entity.id).toBe('test-123');
    });

    it('should set createdAt to current time if not provided', () => {
      const before = new Date();
      const entity = new TestEntity('test-123');
      const after = new Date();

      expect(entity.createdAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(entity.createdAt.getTime()).toBeLessThanOrEqual(after.getTime());
    });

    it('should use provided createdAt', () => {
      const createdAt = new Date('2024-01-01');
      const entity = new TestEntity('test-123', createdAt);
      expect(entity.createdAt).toEqual(createdAt);
    });

    it('should set updatedAt to createdAt if not provided', () => {
      const createdAt = new Date('2024-01-01');
      const entity = new TestEntity('test-123', createdAt);
      expect(entity.updatedAt).toEqual(createdAt);
    });

    it('should use provided updatedAt', () => {
      const createdAt = new Date('2024-01-01');
      const updatedAt = new Date('2024-06-01');
      const entity = new TestEntity('test-123', createdAt, updatedAt);
      expect(entity.updatedAt).toEqual(updatedAt);
    });
  });

  describe('equality', () => {
    it('should be equal to entity with same id', () => {
      const entity1 = new TestEntity('same-id');
      const entity2 = new TestEntity('same-id');
      expect(entity1.equals(entity2)).toBe(true);
    });

    it('should not be equal to entity with different id', () => {
      const entity1 = new TestEntity('id-1');
      const entity2 = new TestEntity('id-2');
      expect(entity1.equals(entity2)).toBe(false);
    });

    it('should not be equal to null', () => {
      const entity = new TestEntity('test-123');
      expect(entity.equals(null)).toBe(false);
    });

    it('should not be equal to undefined', () => {
      const entity = new TestEntity('test-123');
      expect(entity.equals(undefined)).toBe(false);
    });
  });

  describe('markUpdated', () => {
    it('should update updatedAt timestamp', async () => {
      const entity = new TestEntity('test-123');
      const originalUpdatedAt = entity.updatedAt;

      // Wait a tiny bit to ensure time difference
      await new Promise((resolve) => setTimeout(resolve, 10));

      entity.update();

      expect(entity.updatedAt.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
    });
  });
});
