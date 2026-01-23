import { describe, it, expect } from 'vitest';

import { Column } from '../Column';
import { InvalidColumnNameError } from '../ColumnName';
import { DataType } from '../DataType';

describe('Column', () => {
  describe('create', () => {
    it('should create a column with required properties', () => {
      const column = Column.create({
        name: 'test_column',
        dataType: DataType.TEXT,
      });

      expect(column.name.value).toBe('test_column');
      expect(column.dataType).toBe(DataType.TEXT);
      expect(column.nullable).toBe(true); // default
      expect(column.description).toBe(null); // default
    });

    it('should create a column with all properties', () => {
      const column = Column.create({
        name: 'price',
        dataType: DataType.DECIMAL,
        nullable: false,
        description: 'Product price',
        displayName: 'Price ($)',
      });

      expect(column.name.value).toBe('price');
      expect(column.dataType).toBe(DataType.DECIMAL);
      expect(column.nullable).toBe(false);
      expect(column.description).toBe('Product price');
      expect(column.displayName).toBe('Price ($)');
    });

    it('should use displayName from ColumnName if not provided', () => {
      const column = Column.create({
        name: 'user_name',
        dataType: DataType.TEXT,
      });

      expect(column.displayName).toBe('User Name');
    });

    it('should throw for invalid column name', () => {
      expect(() =>
        Column.create({
          name: '123invalid',
          dataType: DataType.TEXT,
        })
      ).toThrow(InvalidColumnNameError);
    });

    it('should throw for empty column name', () => {
      expect(() =>
        Column.create({
          name: '',
          dataType: DataType.TEXT,
        })
      ).toThrow();
    });
  });

  describe('immutability', () => {
    it('should return new instance from withType', () => {
      const original = Column.create({
        name: 'count',
        dataType: DataType.INTEGER,
      });
      const modified = original.withType(DataType.DECIMAL);

      expect(modified).not.toBe(original);
      expect(modified.dataType).toBe(DataType.DECIMAL);
      expect(original.dataType).toBe(DataType.INTEGER);
    });

    it('should return new instance from withDescription', () => {
      const original = Column.create({
        name: 'count',
        dataType: DataType.INTEGER,
      });
      const modified = original.withDescription('A count');

      expect(modified).not.toBe(original);
      expect(modified.description).toBe('A count');
      expect(original.description).toBe(null);
    });

    it('should return new instance from withDisplayName', () => {
      const original = Column.create({
        name: 'count',
        dataType: DataType.INTEGER,
      });
      const modified = original.withDisplayName('Total Count');

      expect(modified).not.toBe(original);
      expect(modified.displayName).toBe('Total Count');
    });

    it('should return new instance from withNullable', () => {
      const original = Column.create({
        name: 'count',
        dataType: DataType.INTEGER,
        nullable: true,
      });
      const modified = original.withNullable(false);

      expect(modified).not.toBe(original);
      expect(modified.nullable).toBe(false);
      expect(original.nullable).toBe(true);
    });
  });

  describe('canAccept', () => {
    describe('TEXT', () => {
      const column = Column.create({ name: 'text', dataType: DataType.TEXT });

      it('should accept strings', () => {
        expect(column.canAccept('hello')).toBe(true);
        expect(column.canAccept('')).toBe(true);
      });

      it('should reject non-strings', () => {
        expect(column.canAccept(123)).toBe(false);
        expect(column.canAccept(true)).toBe(false);
      });
    });

    describe('INTEGER', () => {
      const column = Column.create({ name: 'int', dataType: DataType.INTEGER });

      it('should accept integers', () => {
        expect(column.canAccept(42)).toBe(true);
        expect(column.canAccept(0)).toBe(true);
        expect(column.canAccept(-10)).toBe(true);
      });

      it('should reject non-integers', () => {
        expect(column.canAccept(3.14)).toBe(false);
        expect(column.canAccept('42')).toBe(false);
      });
    });

    describe('DECIMAL', () => {
      const column = Column.create({ name: 'dec', dataType: DataType.DECIMAL });

      it('should accept numbers', () => {
        expect(column.canAccept(42)).toBe(true);
        expect(column.canAccept(3.14)).toBe(true);
        expect(column.canAccept(-0.001)).toBe(true);
      });

      it('should reject NaN', () => {
        expect(column.canAccept(NaN)).toBe(false);
      });

      it('should reject non-numbers', () => {
        expect(column.canAccept('3.14')).toBe(false);
      });
    });

    describe('BOOLEAN', () => {
      const column = Column.create({ name: 'bool', dataType: DataType.BOOLEAN });

      it('should accept booleans', () => {
        expect(column.canAccept(true)).toBe(true);
        expect(column.canAccept(false)).toBe(true);
      });

      it('should reject non-booleans', () => {
        expect(column.canAccept(1)).toBe(false);
        expect(column.canAccept('true')).toBe(false);
      });
    });

    describe('DATE/TIMESTAMP', () => {
      const dateColumn = Column.create({ name: 'date', dataType: DataType.DATE });
      const tsColumn = Column.create({ name: 'ts', dataType: DataType.TIMESTAMP });

      it('should accept valid Date objects', () => {
        const date = new Date();
        expect(dateColumn.canAccept(date)).toBe(true);
        expect(tsColumn.canAccept(date)).toBe(true);
      });

      it('should reject invalid Date objects', () => {
        const invalidDate = new Date('invalid');
        expect(dateColumn.canAccept(invalidDate)).toBe(false);
      });

      it('should reject non-Date values', () => {
        expect(dateColumn.canAccept('2024-01-01')).toBe(false);
        expect(dateColumn.canAccept(Date.now())).toBe(false);
      });
    });

    describe('nullable', () => {
      it('should accept null for nullable columns', () => {
        const column = Column.create({
          name: 'nullable',
          dataType: DataType.TEXT,
          nullable: true,
        });
        expect(column.canAccept(null)).toBe(true);
        expect(column.canAccept(undefined)).toBe(true);
      });

      it('should reject null for non-nullable columns', () => {
        const column = Column.create({
          name: 'required',
          dataType: DataType.TEXT,
          nullable: false,
        });
        expect(column.canAccept(null)).toBe(false);
        expect(column.canAccept(undefined)).toBe(false);
      });
    });
  });

  describe('equality', () => {
    it('should be equal when all properties match', () => {
      const col1 = Column.create({ name: 'test', dataType: DataType.TEXT });
      const col2 = Column.create({ name: 'test', dataType: DataType.TEXT });
      expect(col1.equals(col2)).toBe(true);
    });

    it('should not be equal when data type differs', () => {
      const col1 = Column.create({ name: 'test', dataType: DataType.TEXT });
      const col2 = Column.create({ name: 'test', dataType: DataType.INTEGER });
      expect(col1.equals(col2)).toBe(false);
    });

    it('should be case-insensitive for column names', () => {
      const col1 = Column.create({ name: 'Test', dataType: DataType.TEXT });
      const col2 = Column.create({ name: 'test', dataType: DataType.TEXT });
      // The Column equality includes name which has case-insensitive equality
      expect(col1.name.equals(col2.name)).toBe(true);
    });
  });

  describe('toJSON', () => {
    it('should serialize to plain object', () => {
      const column = Column.create({
        name: 'test',
        dataType: DataType.TEXT,
        nullable: false,
        description: 'A test column',
        displayName: 'Test Column',
      });

      const json = column.toJSON();

      expect(json).toEqual({
        name: 'test',
        dataType: 'TEXT',
        nullable: false,
        description: 'A test column',
        displayName: 'Test Column',
      });
    });
  });

  describe('reconstitute', () => {
    it('should reconstitute from persistence', () => {
      const column = Column.reconstitute({
        name: 'test',
        dataType: DataType.TEXT,
        nullable: false,
        description: 'A test column',
        displayName: 'Test Column',
      });

      expect(column.name.value).toBe('test');
      expect(column.dataType).toBe(DataType.TEXT);
      expect(column.nullable).toBe(false);
      expect(column.description).toBe('A test column');
      expect(column.displayName).toBe('Test Column');
    });
  });
});
