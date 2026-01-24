import { describe, it, expect } from 'vitest';

import {
  RelationshipType,
  isValidRelationshipType,
  parseRelationshipType,
  getRelationshipTypeDisplayName,
  getRelationshipTypeDescription,
  getInverseRelationshipType,
  getAllRelationshipTypes,
} from '../RelationshipType';

describe('RelationshipType', () => {
  describe('enum values', () => {
    it('should have ONE_TO_ONE type', () => {
      expect(RelationshipType.ONE_TO_ONE).toBe('ONE_TO_ONE');
    });

    it('should have ONE_TO_MANY type', () => {
      expect(RelationshipType.ONE_TO_MANY).toBe('ONE_TO_MANY');
    });

    it('should have MANY_TO_ONE type', () => {
      expect(RelationshipType.MANY_TO_ONE).toBe('MANY_TO_ONE');
    });
  });

  describe('isValidRelationshipType', () => {
    it('should return true for valid types', () => {
      expect(isValidRelationshipType('ONE_TO_ONE')).toBe(true);
      expect(isValidRelationshipType('ONE_TO_MANY')).toBe(true);
      expect(isValidRelationshipType('MANY_TO_ONE')).toBe(true);
    });

    it('should return false for invalid types', () => {
      expect(isValidRelationshipType('MANY_TO_MANY')).toBe(false);
      expect(isValidRelationshipType('invalid')).toBe(false);
      expect(isValidRelationshipType('')).toBe(false);
    });
  });

  describe('parseRelationshipType', () => {
    it('should parse valid types', () => {
      expect(parseRelationshipType('ONE_TO_ONE')).toBe(RelationshipType.ONE_TO_ONE);
      expect(parseRelationshipType('ONE_TO_MANY')).toBe(RelationshipType.ONE_TO_MANY);
      expect(parseRelationshipType('MANY_TO_ONE')).toBe(RelationshipType.MANY_TO_ONE);
    });

    it('should throw for invalid types', () => {
      expect(() => parseRelationshipType('invalid')).toThrow(
        "Invalid relationship type: 'invalid'"
      );
    });
  });

  describe('getRelationshipTypeDisplayName', () => {
    it('should return display names for all types', () => {
      expect(getRelationshipTypeDisplayName(RelationshipType.ONE_TO_ONE)).toBe('One-to-One');
      expect(getRelationshipTypeDisplayName(RelationshipType.ONE_TO_MANY)).toBe('One-to-Many');
      expect(getRelationshipTypeDisplayName(RelationshipType.MANY_TO_ONE)).toBe('Many-to-One');
    });
  });

  describe('getRelationshipTypeDescription', () => {
    it('should return descriptions for all types', () => {
      expect(getRelationshipTypeDescription(RelationshipType.ONE_TO_ONE)).toContain('at most one');
      expect(getRelationshipTypeDescription(RelationshipType.ONE_TO_MANY)).toContain('many rows');
      expect(getRelationshipTypeDescription(RelationshipType.MANY_TO_ONE)).toContain(
        'Many rows in the source'
      );
    });
  });

  describe('getInverseRelationshipType', () => {
    it('should return ONE_TO_ONE for ONE_TO_ONE (symmetric)', () => {
      expect(getInverseRelationshipType(RelationshipType.ONE_TO_ONE)).toBe(
        RelationshipType.ONE_TO_ONE
      );
    });

    it('should return MANY_TO_ONE for ONE_TO_MANY', () => {
      expect(getInverseRelationshipType(RelationshipType.ONE_TO_MANY)).toBe(
        RelationshipType.MANY_TO_ONE
      );
    });

    it('should return ONE_TO_MANY for MANY_TO_ONE', () => {
      expect(getInverseRelationshipType(RelationshipType.MANY_TO_ONE)).toBe(
        RelationshipType.ONE_TO_MANY
      );
    });

    it('should be symmetric: double inverse returns original', () => {
      expect(
        getInverseRelationshipType(getInverseRelationshipType(RelationshipType.ONE_TO_ONE))
      ).toBe(RelationshipType.ONE_TO_ONE);
      expect(
        getInverseRelationshipType(getInverseRelationshipType(RelationshipType.ONE_TO_MANY))
      ).toBe(RelationshipType.ONE_TO_MANY);
      expect(
        getInverseRelationshipType(getInverseRelationshipType(RelationshipType.MANY_TO_ONE))
      ).toBe(RelationshipType.MANY_TO_ONE);
    });
  });

  describe('getAllRelationshipTypes', () => {
    it('should return all relationship types', () => {
      const types = getAllRelationshipTypes();

      expect(types).toContain(RelationshipType.ONE_TO_ONE);
      expect(types).toContain(RelationshipType.ONE_TO_MANY);
      expect(types).toContain(RelationshipType.MANY_TO_ONE);
      expect(types).toHaveLength(3);
    });
  });
});
