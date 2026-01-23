/**
 * Contract tests for Repository implementations
 *
 * These tests verify the repository implementations follow the interface contracts.
 * Full integration tests with actual DuckDB require browser-based testing.
 */

import { describe, it, expect } from 'vitest';

import type { QueryOptions, RowCriteria } from '@application/ports';

import { DuckDBTableDataRepository } from '../DuckDBTableDataRepository';
import { DuckDBTableRepository } from '../DuckDBTableRepository';

describe('DuckDBTableRepository Contract', () => {
  it('should export DuckDBTableRepository class', () => {
    expect(DuckDBTableRepository).toBeDefined();
  });

  it('should implement TableRepository interface', () => {
    // Type check - verify all methods exist on the prototype
    const proto = DuckDBTableRepository.prototype;

    expect(proto.save).toBeDefined();
    expect(proto.findById).toBeDefined();
    expect(proto.findByName).toBeDefined();
    expect(proto.findAll).toBeDefined();
    expect(proto.delete).toBeDefined();
    expect(proto.exists).toBeDefined();
    expect(proto.existsByName).toBeDefined();
  });

  it('should have getPhysicalTableNameForTable helper method', () => {
    const proto = DuckDBTableRepository.prototype;
    expect(proto.getPhysicalTableNameForTable).toBeDefined();
  });
});

describe('DuckDBTableDataRepository Contract', () => {
  it('should export DuckDBTableDataRepository class', () => {
    expect(DuckDBTableDataRepository).toBeDefined();
  });

  it('should implement TableDataRepository interface', () => {
    const proto = DuckDBTableDataRepository.prototype;

    expect(proto.insertRows).toBeDefined();
    expect(proto.getRows).toBeDefined();
    expect(proto.getRowCount).toBeDefined();
    expect(proto.truncate).toBeDefined();
    expect(proto.deleteRows).toBeDefined();
    expect(proto.getSample).toBeDefined();
    expect(proto.getColumnStats).toBeDefined();
  });
});

describe('QueryOptions Type', () => {
  it('should allow limit option', () => {
    const options: QueryOptions = { limit: 10 };
    expect(options.limit).toBe(10);
  });

  it('should allow offset option', () => {
    const options: QueryOptions = { offset: 20 };
    expect(options.offset).toBe(20);
  });

  it('should allow orderBy option', () => {
    const options: QueryOptions = {
      orderBy: [
        { column: 'name', direction: 'asc' },
        { column: 'created_at', direction: 'desc' },
      ],
    };
    expect(options.orderBy).toHaveLength(2);
    expect(options.orderBy?.[0].column).toBe('name');
    expect(options.orderBy?.[0].direction).toBe('asc');
  });

  it('should allow all options together', () => {
    const options: QueryOptions = {
      limit: 50,
      offset: 100,
      orderBy: [{ column: 'id', direction: 'asc' }],
    };
    expect(options).toBeDefined();
  });
});

describe('RowCriteria Type', () => {
  it('should support equality operator', () => {
    const criteria: RowCriteria = {
      column: 'status',
      operator: '=',
      value: 'active',
    };
    expect(criteria.operator).toBe('=');
  });

  it('should support inequality operators', () => {
    const lessThan: RowCriteria = { column: 'age', operator: '<', value: 18 };
    const greaterThan: RowCriteria = { column: 'score', operator: '>=', value: 90 };

    expect(lessThan.operator).toBe('<');
    expect(greaterThan.operator).toBe('>=');
  });

  it('should support LIKE operator', () => {
    const criteria: RowCriteria = {
      column: 'name',
      operator: 'LIKE',
      value: '%John%',
    };
    expect(criteria.operator).toBe('LIKE');
  });

  it('should support IS NULL operator without value', () => {
    const criteria: RowCriteria = {
      column: 'deleted_at',
      operator: 'IS NULL',
    };
    expect(criteria.operator).toBe('IS NULL');
    expect(criteria.value).toBeUndefined();
  });

  it('should support IS NOT NULL operator', () => {
    const criteria: RowCriteria = {
      column: 'email',
      operator: 'IS NOT NULL',
    };
    expect(criteria.operator).toBe('IS NOT NULL');
  });
});

describe('Repository Infrastructure Exports', () => {
  it('should export all repository classes from persistence index', async () => {
    const module = await import('../index');

    expect(module.DuckDBService).toBeDefined();
    expect(module.DuckDBTableRepository).toBeDefined();
    expect(module.DuckDBTableDataRepository).toBeDefined();
    expect(module.DuckDBTypeMapper).toBeDefined();
  });

  it('should export singleton accessor', async () => {
    const module = await import('../index');
    expect(module.getDuckDBService).toBeDefined();
  });
});

/**
 * NOTE: Full integration tests require browser environment with DuckDB WASM
 *
 * Integration test scenarios to implement with Playwright:
 *
 * 1. Table CRUD Cycle:
 *    - Create a table with columns
 *    - Find by ID and by name
 *    - Update columns
 *    - Delete table
 *
 * 2. Data Operations:
 *    - Insert multiple rows
 *    - Query with pagination
 *    - Query with ordering
 *    - Delete rows by criteria
 *    - Truncate table
 *
 * 3. Error Handling:
 *    - EntityNotFoundError when table doesn't exist
 *    - DuplicateEntityError when creating duplicate table
 *    - DataValidationError for schema mismatches
 *
 * 4. Schema Evolution:
 *    - Add new columns
 *    - Remove columns
 *    - Change column types
 */
