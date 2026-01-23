import { describe, it, expect } from 'vitest';

import { DataType } from '@domain/data-management/value-objects';

import { DuckDBTypeMapper } from '../DuckDBTypeMapper';

describe('DuckDBTypeMapper', () => {
  describe('toDuckDBType', () => {
    it('should map TEXT to VARCHAR', () => {
      expect(DuckDBTypeMapper.toDuckDBType(DataType.TEXT)).toBe('VARCHAR');
    });

    it('should map INTEGER to BIGINT', () => {
      expect(DuckDBTypeMapper.toDuckDBType(DataType.INTEGER)).toBe('BIGINT');
    });

    it('should map DECIMAL to DOUBLE', () => {
      expect(DuckDBTypeMapper.toDuckDBType(DataType.DECIMAL)).toBe('DOUBLE');
    });

    it('should map BOOLEAN to BOOLEAN', () => {
      expect(DuckDBTypeMapper.toDuckDBType(DataType.BOOLEAN)).toBe('BOOLEAN');
    });

    it('should map DATE to DATE', () => {
      expect(DuckDBTypeMapper.toDuckDBType(DataType.DATE)).toBe('DATE');
    });

    it('should map TIMESTAMP to TIMESTAMP', () => {
      expect(DuckDBTypeMapper.toDuckDBType(DataType.TIMESTAMP)).toBe('TIMESTAMP');
    });
  });

  describe('fromDuckDBType', () => {
    it('should map VARCHAR to TEXT', () => {
      expect(DuckDBTypeMapper.fromDuckDBType('VARCHAR')).toBe(DataType.TEXT);
    });

    it('should map STRING to TEXT', () => {
      expect(DuckDBTypeMapper.fromDuckDBType('STRING')).toBe(DataType.TEXT);
    });

    it('should map BIGINT to INTEGER', () => {
      expect(DuckDBTypeMapper.fromDuckDBType('BIGINT')).toBe(DataType.INTEGER);
    });

    it('should map INT to INTEGER', () => {
      expect(DuckDBTypeMapper.fromDuckDBType('INT')).toBe(DataType.INTEGER);
    });

    it('should map INTEGER to INTEGER', () => {
      expect(DuckDBTypeMapper.fromDuckDBType('INTEGER')).toBe(DataType.INTEGER);
    });

    it('should map DOUBLE to DECIMAL', () => {
      expect(DuckDBTypeMapper.fromDuckDBType('DOUBLE')).toBe(DataType.DECIMAL);
    });

    it('should map FLOAT to DECIMAL', () => {
      expect(DuckDBTypeMapper.fromDuckDBType('FLOAT')).toBe(DataType.DECIMAL);
    });

    it('should map BOOLEAN to BOOLEAN', () => {
      expect(DuckDBTypeMapper.fromDuckDBType('BOOLEAN')).toBe(DataType.BOOLEAN);
    });

    it('should map BOOL to BOOLEAN', () => {
      expect(DuckDBTypeMapper.fromDuckDBType('BOOL')).toBe(DataType.BOOLEAN);
    });

    it('should map DATE to DATE', () => {
      expect(DuckDBTypeMapper.fromDuckDBType('DATE')).toBe(DataType.DATE);
    });

    it('should map TIMESTAMP to TIMESTAMP', () => {
      expect(DuckDBTypeMapper.fromDuckDBType('TIMESTAMP')).toBe(DataType.TIMESTAMP);
    });

    it('should be case insensitive', () => {
      expect(DuckDBTypeMapper.fromDuckDBType('varchar')).toBe(DataType.TEXT);
      expect(DuckDBTypeMapper.fromDuckDBType('Bigint')).toBe(DataType.INTEGER);
    });

    it('should strip type parameters', () => {
      expect(DuckDBTypeMapper.fromDuckDBType('VARCHAR(255)')).toBe(DataType.TEXT);
      expect(DuckDBTypeMapper.fromDuckDBType('DECIMAL(10,2)')).toBe(DataType.DECIMAL);
    });

    it('should default unknown types to TEXT', () => {
      expect(DuckDBTypeMapper.fromDuckDBType('UNKNOWN_TYPE')).toBe(DataType.TEXT);
    });
  });

  describe('toDuckDBValue', () => {
    it('should convert null/undefined to null', () => {
      expect(DuckDBTypeMapper.toDuckDBValue(null, DataType.TEXT)).toBe(null);
      expect(DuckDBTypeMapper.toDuckDBValue(undefined, DataType.TEXT)).toBe(null);
    });

    it('should convert TEXT values to strings', () => {
      expect(DuckDBTypeMapper.toDuckDBValue('hello', DataType.TEXT)).toBe('hello');
      expect(DuckDBTypeMapper.toDuckDBValue(123, DataType.TEXT)).toBe('123');
    });

    it('should convert INTEGER values to BigInt', () => {
      expect(DuckDBTypeMapper.toDuckDBValue(42, DataType.INTEGER)).toBe(BigInt(42));
      expect(DuckDBTypeMapper.toDuckDBValue(3.7, DataType.INTEGER)).toBe(BigInt(3));
    });

    it('should convert DECIMAL values to numbers', () => {
      expect(DuckDBTypeMapper.toDuckDBValue(3.14, DataType.DECIMAL)).toBe(3.14);
      expect(DuckDBTypeMapper.toDuckDBValue('3.14', DataType.DECIMAL)).toBe(3.14);
    });

    it('should convert BOOLEAN values', () => {
      expect(DuckDBTypeMapper.toDuckDBValue(true, DataType.BOOLEAN)).toBe(true);
      expect(DuckDBTypeMapper.toDuckDBValue(1, DataType.BOOLEAN)).toBe(true);
      expect(DuckDBTypeMapper.toDuckDBValue(0, DataType.BOOLEAN)).toBe(false);
    });

    it('should convert DATE values to ISO strings', () => {
      const date = new Date('2024-01-15');
      const result = DuckDBTypeMapper.toDuckDBValue(date, DataType.DATE);
      expect(typeof result).toBe('string');
      expect(result).toContain('2024-01-15');
    });

    it('should convert TIMESTAMP values to ISO strings', () => {
      const date = new Date('2024-01-15T10:30:00Z');
      const result = DuckDBTypeMapper.toDuckDBValue(date, DataType.TIMESTAMP);
      expect(typeof result).toBe('string');
      expect(result).toContain('2024-01-15');
    });
  });

  describe('fromDuckDBValue', () => {
    it('should convert null/undefined to null', () => {
      expect(DuckDBTypeMapper.fromDuckDBValue(null, DataType.TEXT)).toBe(null);
      expect(DuckDBTypeMapper.fromDuckDBValue(undefined, DataType.INTEGER)).toBe(null);
    });

    it('should convert TEXT values', () => {
      expect(DuckDBTypeMapper.fromDuckDBValue('hello', DataType.TEXT)).toBe('hello');
    });

    it('should convert INTEGER BigInt to Number when safe', () => {
      expect(DuckDBTypeMapper.fromDuckDBValue(BigInt(42), DataType.INTEGER)).toBe(42);
    });

    it('should keep INTEGER BigInt when too large', () => {
      const bigValue = BigInt(Number.MAX_SAFE_INTEGER) + BigInt(100);
      expect(DuckDBTypeMapper.fromDuckDBValue(bigValue, DataType.INTEGER)).toBe(bigValue);
    });

    it('should convert DECIMAL values', () => {
      expect(DuckDBTypeMapper.fromDuckDBValue(3.14, DataType.DECIMAL)).toBe(3.14);
    });

    it('should convert BOOLEAN values', () => {
      expect(DuckDBTypeMapper.fromDuckDBValue(true, DataType.BOOLEAN)).toBe(true);
      expect(DuckDBTypeMapper.fromDuckDBValue(false, DataType.BOOLEAN)).toBe(false);
    });

    it('should convert DATE string to Date', () => {
      const result = DuckDBTypeMapper.fromDuckDBValue('2024-01-15', DataType.DATE);
      expect(result).toBeInstanceOf(Date);
    });

    it('should pass through Date objects', () => {
      const date = new Date('2024-01-15');
      const result = DuckDBTypeMapper.fromDuckDBValue(date, DataType.DATE);
      expect(result).toEqual(date);
    });
  });

  describe('toColumnDefinition', () => {
    it('should generate nullable column definition', () => {
      const def = DuckDBTypeMapper.toColumnDefinition('name', DataType.TEXT, true);
      expect(def).toBe('"name" VARCHAR');
    });

    it('should generate non-nullable column definition', () => {
      const def = DuckDBTypeMapper.toColumnDefinition('id', DataType.INTEGER, false);
      expect(def).toBe('"id" BIGINT NOT NULL');
    });

    it('should quote column names', () => {
      const def = DuckDBTypeMapper.toColumnDefinition('user_name', DataType.TEXT, true);
      expect(def).toContain('"user_name"');
    });
  });
});
