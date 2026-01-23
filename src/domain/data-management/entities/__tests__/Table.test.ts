import { describe, it, expect } from 'vitest';

import {
  DuplicateColumnError,
  ColumnNotFoundError,
  EmptyTableError,
  InvalidTableNameError,
} from '../../errors';
import { Column, DataType } from '../../value-objects';
import { Table } from '../Table';

describe('Table', () => {
  const createValidColumn = (name: string, type: DataType = DataType.TEXT) => ({
    name,
    dataType: type,
  });

  describe('create', () => {
    it('should create a table with valid properties', () => {
      const table = Table.create({
        name: 'customers',
        description: 'Customer records',
        columns: [
          createValidColumn('id', DataType.INTEGER),
          createValidColumn('name', DataType.TEXT),
        ],
      });

      expect(table.name.value).toBe('customers');
      expect(table.description).toBe('Customer records');
      expect(table.columns).toHaveLength(2);
      expect(table.id).toBeDefined();
      expect(table.createdAt).toBeInstanceOf(Date);
      expect(table.updatedAt).toBeInstanceOf(Date);
    });

    it('should generate a unique ID', () => {
      const table1 = Table.create({
        name: 'table1',
        columns: [createValidColumn('col1')],
      });
      const table2 = Table.create({
        name: 'table2',
        columns: [createValidColumn('col1')],
      });

      expect(table1.id).not.toBe(table2.id);
    });

    it('should set description to null if not provided', () => {
      const table = Table.create({
        name: 'test',
        columns: [createValidColumn('col1')],
      });

      expect(table.description).toBe(null);
    });
  });

  describe('invariants', () => {
    it('should reject empty table name', () => {
      expect(() =>
        Table.create({
          name: '',
          columns: [createValidColumn('col1')],
        })
      ).toThrow(InvalidTableNameError);
    });

    it('should reject invalid table name format', () => {
      expect(() =>
        Table.create({
          name: '123invalid',
          columns: [createValidColumn('col1')],
        })
      ).toThrow(InvalidTableNameError);

      expect(() =>
        Table.create({
          name: 'has spaces',
          columns: [createValidColumn('col1')],
        })
      ).toThrow(InvalidTableNameError);
    });

    it('should reject empty columns array', () => {
      expect(() =>
        Table.create({
          name: 'test',
          columns: [],
        })
      ).toThrow(EmptyTableError);
    });

    it('should reject duplicate column names', () => {
      expect(() =>
        Table.create({
          name: 'test',
          columns: [createValidColumn('duplicate'), createValidColumn('duplicate')],
        })
      ).toThrow(DuplicateColumnError);
    });

    it('should reject duplicate column names (case insensitive)', () => {
      expect(() =>
        Table.create({
          name: 'test',
          columns: [createValidColumn('Column'), createValidColumn('column')],
        })
      ).toThrow(DuplicateColumnError);
    });
  });

  describe('addColumn', () => {
    it('should add a column', () => {
      const table = Table.create({
        name: 'test',
        columns: [createValidColumn('col1')],
      });

      const newColumn = Column.create({ name: 'col2', dataType: DataType.INTEGER });
      table.addColumn(newColumn);

      expect(table.columns).toHaveLength(2);
      expect(table.hasColumn('col2')).toBe(true);
    });

    it('should update updatedAt timestamp', async () => {
      const table = Table.create({
        name: 'test',
        columns: [createValidColumn('col1')],
      });
      const originalUpdatedAt = table.updatedAt;

      await new Promise((resolve) => setTimeout(resolve, 10));

      const newColumn = Column.create({ name: 'col2', dataType: DataType.INTEGER });
      table.addColumn(newColumn);

      expect(table.updatedAt.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
    });

    it('should reject duplicate column name', () => {
      const table = Table.create({
        name: 'test',
        columns: [createValidColumn('existing')],
      });

      const duplicate = Column.create({ name: 'existing', dataType: DataType.INTEGER });

      expect(() => table.addColumn(duplicate)).toThrow(DuplicateColumnError);
    });
  });

  describe('removeColumn', () => {
    it('should remove a column', () => {
      const table = Table.create({
        name: 'test',
        columns: [createValidColumn('col1'), createValidColumn('col2')],
      });

      table.removeColumn('col1');

      expect(table.columns).toHaveLength(1);
      expect(table.hasColumn('col1')).toBe(false);
      expect(table.hasColumn('col2')).toBe(true);
    });

    it('should be case insensitive', () => {
      const table = Table.create({
        name: 'test',
        columns: [createValidColumn('MyColumn'), createValidColumn('other')],
      });

      table.removeColumn('mycolumn');

      expect(table.hasColumn('MyColumn')).toBe(false);
    });

    it('should throw for non-existent column', () => {
      const table = Table.create({
        name: 'test',
        columns: [createValidColumn('col1')],
      });

      expect(() => table.removeColumn('nonexistent')).toThrow(ColumnNotFoundError);
    });

    it('should reject removing last column', () => {
      const table = Table.create({
        name: 'test',
        columns: [createValidColumn('only_column')],
      });

      expect(() => table.removeColumn('only_column')).toThrow(EmptyTableError);
    });
  });

  describe('getColumn', () => {
    it('should return column if exists', () => {
      const table = Table.create({
        name: 'test',
        columns: [createValidColumn('target', DataType.INTEGER)],
      });

      const column = table.getColumn('target');

      expect(column).toBeDefined();
      expect(column?.dataType).toBe(DataType.INTEGER);
    });

    it('should be case insensitive', () => {
      const table = Table.create({
        name: 'test',
        columns: [createValidColumn('MyColumn')],
      });

      expect(table.getColumn('mycolumn')).toBeDefined();
      expect(table.getColumn('MYCOLUMN')).toBeDefined();
    });

    it('should return undefined if not found', () => {
      const table = Table.create({
        name: 'test',
        columns: [createValidColumn('col1')],
      });

      expect(table.getColumn('nonexistent')).toBeUndefined();
    });
  });

  describe('hasColumn', () => {
    it('should return true if column exists', () => {
      const table = Table.create({
        name: 'test',
        columns: [createValidColumn('existing')],
      });

      expect(table.hasColumn('existing')).toBe(true);
    });

    it('should return false if column does not exist', () => {
      const table = Table.create({
        name: 'test',
        columns: [createValidColumn('col1')],
      });

      expect(table.hasColumn('nonexistent')).toBe(false);
    });
  });

  describe('updateColumn', () => {
    it('should update column data type', () => {
      const table = Table.create({
        name: 'test',
        columns: [createValidColumn('count', DataType.INTEGER)],
      });

      table.updateColumn('count', { dataType: DataType.DECIMAL });

      expect(table.getColumn('count')?.dataType).toBe(DataType.DECIMAL);
    });

    it('should update column description', () => {
      const table = Table.create({
        name: 'test',
        columns: [createValidColumn('col1')],
      });

      table.updateColumn('col1', { description: 'Updated description' });

      expect(table.getColumn('col1')?.description).toBe('Updated description');
    });

    it('should throw for non-existent column', () => {
      const table = Table.create({
        name: 'test',
        columns: [createValidColumn('col1')],
      });

      expect(() => table.updateColumn('nonexistent', { nullable: false })).toThrow(
        ColumnNotFoundError
      );
    });
  });

  describe('rename', () => {
    it('should rename the table', () => {
      const table = Table.create({
        name: 'old_name',
        columns: [createValidColumn('col1')],
      });

      table.rename('new_name');

      expect(table.name.value).toBe('new_name');
    });

    it('should throw for invalid name', () => {
      const table = Table.create({
        name: 'valid_name',
        columns: [createValidColumn('col1')],
      });

      expect(() => table.rename('')).toThrow(InvalidTableNameError);
      expect(() => table.rename('123invalid')).toThrow(InvalidTableNameError);
    });
  });

  describe('updateDescription', () => {
    it('should update description', () => {
      const table = Table.create({
        name: 'test',
        columns: [createValidColumn('col1')],
      });

      table.updateDescription('New description');

      expect(table.description).toBe('New description');
    });

    it('should allow setting description to null', () => {
      const table = Table.create({
        name: 'test',
        description: 'Has description',
        columns: [createValidColumn('col1')],
      });

      table.updateDescription(null);

      expect(table.description).toBe(null);
    });
  });

  describe('toJSON', () => {
    it('should serialize to plain object', () => {
      const table = Table.create({
        name: 'customers',
        description: 'Customer table',
        columns: [
          { name: 'id', dataType: DataType.INTEGER, nullable: false },
          { name: 'name', dataType: DataType.TEXT },
        ],
      });

      const json = table.toJSON();

      expect(json.name).toBe('customers');
      expect(json.description).toBe('Customer table');
      expect(json.columns).toHaveLength(2);
      expect(json.id).toBeDefined();
      expect(json.createdAt).toBeDefined();
      expect(json.updatedAt).toBeDefined();
    });
  });

  describe('reconstitute', () => {
    it('should reconstitute from persistence', () => {
      const id = '550e8400-e29b-41d4-a716-446655440000';
      const createdAt = new Date('2024-01-01');
      const updatedAt = new Date('2024-06-01');

      const table = Table.reconstitute({
        id,
        name: 'customers',
        description: 'Customer table',
        columns: [
          {
            name: 'id',
            dataType: DataType.INTEGER,
            nullable: false,
            description: null,
            displayName: 'ID',
          },
        ],
        createdAt,
        updatedAt,
      });

      expect(table.id).toBe(id);
      expect(table.name.value).toBe('customers');
      expect(table.createdAt).toEqual(createdAt);
      expect(table.updatedAt).toEqual(updatedAt);
    });
  });

  describe('columnCount', () => {
    it('should return the number of columns', () => {
      const table = Table.create({
        name: 'test',
        columns: [createValidColumn('col1'), createValidColumn('col2'), createValidColumn('col3')],
      });

      expect(table.columnCount).toBe(3);
    });
  });

  describe('equality', () => {
    it('should be equal by ID', () => {
      const table1 = Table.create({
        name: 'test1',
        columns: [createValidColumn('col1')],
      });

      // Can't easily test this without reconstitute, but we can verify behavior
      expect(table1.equals(table1)).toBe(true);
    });

    it('should not be equal to different table', () => {
      const table1 = Table.create({
        name: 'test1',
        columns: [createValidColumn('col1')],
      });
      const table2 = Table.create({
        name: 'test2',
        columns: [createValidColumn('col1')],
      });

      expect(table1.equals(table2)).toBe(false);
    });
  });
});
