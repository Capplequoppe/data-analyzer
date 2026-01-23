import { describe, it, expect } from 'vitest';

import { Identifier } from '../Identifier';

describe('Identifier', () => {
  describe('create', () => {
    it('should generate a valid UUID', () => {
      const id = Identifier.create();
      expect(Identifier.isValid(id.value)).toBe(true);
    });

    it('should generate unique UUIDs', () => {
      const id1 = Identifier.create();
      const id2 = Identifier.create();
      expect(id1.value).not.toBe(id2.value);
    });
  });

  describe('from', () => {
    it('should create identifier from valid UUID', () => {
      const uuid = '550e8400-e29b-41d4-a716-446655440000';
      const id = Identifier.from(uuid);
      expect(id.value).toBe(uuid);
    });

    it('should throw for invalid UUID format', () => {
      expect(() => Identifier.from('not-a-uuid')).toThrow('Invalid UUID format');
    });

    it('should throw for empty string', () => {
      expect(() => Identifier.from('')).toThrow('Invalid UUID format');
    });

    it('should throw for UUID with wrong version', () => {
      // Version 1 UUID (not v4)
      expect(() => Identifier.from('550e8400-e29b-11d4-a716-446655440000')).toThrow(
        'Invalid UUID format'
      );
    });
  });

  describe('isValid', () => {
    it('should return true for valid UUID v4', () => {
      expect(Identifier.isValid('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
    });

    it('should return true for uppercase UUID', () => {
      expect(Identifier.isValid('550E8400-E29B-41D4-A716-446655440000')).toBe(true);
    });

    it('should return false for invalid format', () => {
      expect(Identifier.isValid('not-a-uuid')).toBe(false);
    });

    it('should return false for UUID without hyphens', () => {
      expect(Identifier.isValid('550e8400e29b41d4a716446655440000')).toBe(false);
    });
  });

  describe('equality', () => {
    it('should be equal for same UUID value', () => {
      const uuid = '550e8400-e29b-41d4-a716-446655440000';
      const id1 = Identifier.from(uuid);
      const id2 = Identifier.from(uuid);
      expect(id1.equals(id2)).toBe(true);
    });

    it('should not be equal for different UUID values', () => {
      const id1 = Identifier.create();
      const id2 = Identifier.create();
      expect(id1.equals(id2)).toBe(false);
    });
  });

  describe('toString', () => {
    it('should return the UUID string', () => {
      const uuid = '550e8400-e29b-41d4-a716-446655440000';
      const id = Identifier.from(uuid);
      expect(id.toString()).toBe(uuid);
    });
  });
});
