import { describe, it, expect } from 'vitest';

import {
  DataType,
  isNumericType,
  isTemporalType,
  areTypesCompatible,
  getDataTypeDisplayName,
  parseDataType,
  getAllDataTypes,
} from '../DataType';

describe('DataType', () => {
  describe('isNumericType', () => {
    it('should return true for INTEGER', () => {
      expect(isNumericType(DataType.INTEGER)).toBe(true);
    });

    it('should return true for DECIMAL', () => {
      expect(isNumericType(DataType.DECIMAL)).toBe(true);
    });

    it('should return false for TEXT', () => {
      expect(isNumericType(DataType.TEXT)).toBe(false);
    });

    it('should return false for BOOLEAN', () => {
      expect(isNumericType(DataType.BOOLEAN)).toBe(false);
    });

    it('should return false for DATE', () => {
      expect(isNumericType(DataType.DATE)).toBe(false);
    });

    it('should return false for TIMESTAMP', () => {
      expect(isNumericType(DataType.TIMESTAMP)).toBe(false);
    });
  });

  describe('isTemporalType', () => {
    it('should return true for DATE', () => {
      expect(isTemporalType(DataType.DATE)).toBe(true);
    });

    it('should return true for TIMESTAMP', () => {
      expect(isTemporalType(DataType.TIMESTAMP)).toBe(true);
    });

    it('should return false for INTEGER', () => {
      expect(isTemporalType(DataType.INTEGER)).toBe(false);
    });

    it('should return false for TEXT', () => {
      expect(isTemporalType(DataType.TEXT)).toBe(false);
    });
  });

  describe('areTypesCompatible', () => {
    it('should return true for same types', () => {
      expect(areTypesCompatible(DataType.TEXT, DataType.TEXT)).toBe(true);
      expect(areTypesCompatible(DataType.INTEGER, DataType.INTEGER)).toBe(true);
    });

    it('should return true for numeric types', () => {
      expect(areTypesCompatible(DataType.INTEGER, DataType.DECIMAL)).toBe(true);
      expect(areTypesCompatible(DataType.DECIMAL, DataType.INTEGER)).toBe(true);
    });

    it('should return true for temporal types', () => {
      expect(areTypesCompatible(DataType.DATE, DataType.TIMESTAMP)).toBe(true);
      expect(areTypesCompatible(DataType.TIMESTAMP, DataType.DATE)).toBe(true);
    });

    it('should return true when target is TEXT', () => {
      expect(areTypesCompatible(DataType.INTEGER, DataType.TEXT)).toBe(true);
      expect(areTypesCompatible(DataType.DATE, DataType.TEXT)).toBe(true);
      expect(areTypesCompatible(DataType.BOOLEAN, DataType.TEXT)).toBe(true);
    });

    it('should return false for incompatible types', () => {
      expect(areTypesCompatible(DataType.TEXT, DataType.INTEGER)).toBe(false);
      expect(areTypesCompatible(DataType.BOOLEAN, DataType.INTEGER)).toBe(false);
      expect(areTypesCompatible(DataType.DATE, DataType.INTEGER)).toBe(false);
    });
  });

  describe('getDataTypeDisplayName', () => {
    it('should return readable names', () => {
      expect(getDataTypeDisplayName(DataType.TEXT)).toBe('Text');
      expect(getDataTypeDisplayName(DataType.INTEGER)).toBe('Integer');
      expect(getDataTypeDisplayName(DataType.DECIMAL)).toBe('Decimal');
      expect(getDataTypeDisplayName(DataType.BOOLEAN)).toBe('Boolean');
      expect(getDataTypeDisplayName(DataType.DATE)).toBe('Date');
      expect(getDataTypeDisplayName(DataType.TIMESTAMP)).toBe('Timestamp');
    });
  });

  describe('parseDataType', () => {
    it('should parse valid data types', () => {
      expect(parseDataType('TEXT')).toBe(DataType.TEXT);
      expect(parseDataType('INTEGER')).toBe(DataType.INTEGER);
      expect(parseDataType('DECIMAL')).toBe(DataType.DECIMAL);
    });

    it('should be case insensitive', () => {
      expect(parseDataType('text')).toBe(DataType.TEXT);
      expect(parseDataType('Text')).toBe(DataType.TEXT);
    });

    it('should return null for invalid types', () => {
      expect(parseDataType('INVALID')).toBe(null);
      expect(parseDataType('')).toBe(null);
    });
  });

  describe('getAllDataTypes', () => {
    it('should return all data types', () => {
      const types = getAllDataTypes();
      expect(types).toContain(DataType.TEXT);
      expect(types).toContain(DataType.INTEGER);
      expect(types).toContain(DataType.DECIMAL);
      expect(types).toContain(DataType.BOOLEAN);
      expect(types).toContain(DataType.DATE);
      expect(types).toContain(DataType.TIMESTAMP);
      expect(types).toHaveLength(6);
    });
  });
});
