/**
 * Contract tests for DuckDBService
 *
 * These tests verify the interface contracts without requiring a browser environment.
 * Full integration tests with actual DuckDB require browser-based testing (e.g., Playwright).
 *
 * To run full integration tests:
 * 1. Use Playwright or similar browser automation
 * 2. Test in actual browser context where WASM can load
 */

import { describe, it, expect } from 'vitest';

import type { DatabaseService, DatabaseLifecycle, QueryExecutor } from '@application/ports';

describe('DatabaseService Interface Contract', () => {
  // These tests verify that the interface is properly defined
  // Actual implementation tests require browser environment

  it('should define DatabaseLifecycle methods', () => {
    // Type-level check - if this compiles, the interface is correct
    const lifecycle: DatabaseLifecycle = {
      initialize: async () => {},
      shutdown: async () => {},
      reinitialize: async () => {},
      isInitialized: () => false,
    };

    expect(lifecycle.initialize).toBeDefined();
    expect(lifecycle.shutdown).toBeDefined();
    expect(lifecycle.reinitialize).toBeDefined();
    expect(lifecycle.isInitialized).toBeDefined();
  });

  it('should define QueryExecutor methods', () => {
    // Type-level check
    const executor: QueryExecutor = {
      execute: async () => {},
      query: async () => [],
      queryOne: async () => null,
      runTransaction: async (fn) => fn(),
    };

    expect(executor.execute).toBeDefined();
    expect(executor.query).toBeDefined();
    expect(executor.queryOne).toBeDefined();
    expect(executor.runTransaction).toBeDefined();
  });

  it('should combine both interfaces in DatabaseService', () => {
    // Type-level check
    const service: DatabaseService = {
      initialize: async () => {},
      shutdown: async () => {},
      reinitialize: async () => {},
      isInitialized: () => false,
      execute: async () => {},
      query: async () => [],
      queryOne: async () => null,
      runTransaction: async (fn) => fn(),
    };

    // Verify all methods from both interfaces are present
    expect(service.initialize).toBeDefined();
    expect(service.query).toBeDefined();
  });
});

describe('DuckDBService Implementation Exports', () => {
  it('should export DuckDBService class', async () => {
    const module = await import('../DuckDBService');
    expect(module.DuckDBService).toBeDefined();
  });

  it('should export getDuckDBService singleton accessor', async () => {
    const module = await import('../DuckDBService');
    expect(module.getDuckDBService).toBeDefined();
    expect(typeof module.getDuckDBService).toBe('function');
  });

  it('should export resetDuckDBService for testing', async () => {
    const module = await import('../DuckDBService');
    expect(module.resetDuckDBService).toBeDefined();
    expect(typeof module.resetDuckDBService).toBe('function');
  });
});

describe('Database Error Handling', () => {
  it('should export all error classes', async () => {
    const module = await import('@application/ports');

    expect(module.DatabaseError).toBeDefined();
    expect(module.DatabaseNotInitializedError).toBeDefined();
    expect(module.DatabaseInitializationError).toBeDefined();
    expect(module.QueryExecutionError).toBeDefined();
    expect(module.QueryCancelledError).toBeDefined();
    expect(module.MemoryExceededError).toBeDefined();
    expect(module.StorageError).toBeDefined();
    expect(module.TableNotFoundError).toBeDefined();
    expect(module.SqlSyntaxError).toBeDefined();
    expect(module.QueryValidationError).toBeDefined();
  });

  it('should export mapDuckDBError function', async () => {
    const module = await import('@application/ports');
    expect(module.mapDuckDBError).toBeDefined();
    expect(typeof module.mapDuckDBError).toBe('function');
  });

  it('should map INTERRUPT to QueryCancelledError', async () => {
    const { mapDuckDBError, QueryCancelledError } = await import('@application/ports');
    const error = new Error('Query INTERRUPT');
    const result = mapDuckDBError(error);
    expect(result).toBeInstanceOf(QueryCancelledError);
  });

  it('should map memory_limit to MemoryExceededError', async () => {
    const { mapDuckDBError, MemoryExceededError } = await import('@application/ports');
    const error = new Error('Exceeded memory_limit');
    const result = mapDuckDBError(error);
    expect(result).toBeInstanceOf(MemoryExceededError);
  });

  it('should map Parser Error to SqlSyntaxError', async () => {
    const { mapDuckDBError, SqlSyntaxError } = await import('@application/ports');
    const error = new Error('Parser Error: syntax error');
    const result = mapDuckDBError(error);
    expect(result).toBeInstanceOf(SqlSyntaxError);
  });

  it('should map Catalog Error with Table to TableNotFoundError', async () => {
    const { mapDuckDBError, TableNotFoundError } = await import('@application/ports');
    const error = new Error('Catalog Error: Table with name foo does not exist');
    const result = mapDuckDBError(error);
    expect(result).toBeInstanceOf(TableNotFoundError);
  });
});

describe('Repository Interface Contracts', () => {
  it('should export TableRepository interface type', async () => {
    // Type import test - verifies the interface exists
    const module = await import('@application/ports');
    // TableRepository is a type, so we just verify the module loads
    expect(module).toBeDefined();
  });

  it('should export TableDataRepository interface type', async () => {
    const module = await import('@application/ports');
    expect(module).toBeDefined();
  });

  it('should export repository error classes', async () => {
    const module = await import('@application/ports');

    expect(module.EntityNotFoundError).toBeDefined();
    expect(module.DuplicateEntityError).toBeDefined();
    expect(module.PersistenceError).toBeDefined();
    expect(module.DataValidationError).toBeDefined();
  });
});

/**
 * NOTE: Full integration tests require browser environment
 *
 * These would test:
 * - DuckDB WASM initialization
 * - Query execution
 * - Table creation/manipulation
 * - Data insertion/retrieval
 * - Error handling with actual DuckDB errors
 *
 * Example Playwright test structure:
 *
 * test('DuckDB initializes successfully', async ({ page }) => {
 *   await page.goto('/');
 *   const result = await page.evaluate(async () => {
 *     const { getDuckDBService } = await import('@infrastructure/persistence');
 *     const service = getDuckDBService();
 *     await service.initialize();
 *     return service.isInitialized();
 *   });
 *   expect(result).toBe(true);
 * });
 */
