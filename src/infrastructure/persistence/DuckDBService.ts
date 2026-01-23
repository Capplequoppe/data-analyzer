import * as duckdb from '@duckdb/duckdb-wasm';
import { z } from 'zod';

import {
  DatabaseNotInitializedError,
  DatabaseInitializationError,
  mapDuckDBError,
} from '@application/ports/DatabaseErrors';
import type { DatabaseService } from '@application/ports/DatabaseService';

// DuckDB WASM bundle paths
const DUCKDB_BUNDLES = {
  mvp: {
    mainModule: '/node_modules/@duckdb/duckdb-wasm/dist/duckdb-mvp.wasm',
    mainWorker: '/node_modules/@duckdb/duckdb-wasm/dist/duckdb-browser-mvp.worker.js',
  },
  eh: {
    mainModule: '/node_modules/@duckdb/duckdb-wasm/dist/duckdb-eh.wasm',
    mainWorker: '/node_modules/@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js',
  },
};

const INIT_TIMEOUT_MS = 30000;

export interface DuckDBServiceConfig {
  /** Whether to use Web Worker for non-blocking queries */
  useWebWorker?: boolean;
  /** Whether to log queries in development mode */
  logQueries?: boolean;
}

/**
 * DuckDB WASM service implementation.
 * Provides database operations using DuckDB running in the browser.
 */
export class DuckDBService implements DatabaseService {
  private db: duckdb.AsyncDuckDB | null = null;
  private conn: duckdb.AsyncDuckDBConnection | null = null;
  private initialized = false;
  private initializing = false;
  private config: Required<DuckDBServiceConfig>;

  constructor(config: DuckDBServiceConfig = {}) {
    this.config = {
      useWebWorker: config.useWebWorker ?? true,
      logQueries: config.logQueries ?? import.meta.env?.DEV ?? false,
    };
  }

  // DatabaseLifecycle implementation

  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    if (this.initializing) {
      // Wait for existing initialization
      while (this.initializing) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      return;
    }

    this.initializing = true;

    try {
      await this.doInitialize();
      this.initialized = true;
      console.log('[DuckDB] Initialized successfully');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new DatabaseInitializationError(message);
    } finally {
      this.initializing = false;
    }
  }

  private async doInitialize(): Promise<void> {
    const initPromise = this.initializeDuckDB();

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('DuckDB initialization timeout')), INIT_TIMEOUT_MS)
    );

    await Promise.race([initPromise, timeoutPromise]);
  }

  private async initializeDuckDB(): Promise<void> {
    // Select the appropriate bundle (eh for Parquet support)
    const bundle = await duckdb.selectBundle(DUCKDB_BUNDLES);

    if (!bundle.mainWorker) {
      throw new Error('No suitable DuckDB bundle found');
    }

    // Create worker
    const worker = new Worker(bundle.mainWorker);
    const logger = new duckdb.ConsoleLogger();

    // Instantiate DuckDB
    this.db = new duckdb.AsyncDuckDB(logger, worker);
    await this.db.instantiate(bundle.mainModule);

    // Create connection
    this.conn = await this.db.connect();

    // Set memory limit (1GB default)
    await this.conn.query("SET memory_limit = '1GB'");
  }

  async shutdown(): Promise<void> {
    if (this.conn) {
      await this.conn.close();
      this.conn = null;
    }

    if (this.db) {
      await this.db.terminate();
      this.db = null;
    }

    this.initialized = false;
    console.log('[DuckDB] Shutdown complete');
  }

  async reinitialize(): Promise<void> {
    await this.shutdown();
    await this.initialize();
  }

  isInitialized(): boolean {
    return this.initialized;
  }

  // QueryExecutor implementation

  async execute(sql: string, params?: unknown[]): Promise<void> {
    const conn = this.getConnection();

    if (this.config.logQueries) {
      console.log('[DuckDB] Execute:', sql, params);
    }

    try {
      if (params && params.length > 0) {
        const stmt = await conn.prepare(sql);
        await stmt.query(...params);
        await stmt.close();
      } else {
        await conn.query(sql);
      }
    } catch (error) {
      throw mapDuckDBError(error as Error, sql);
    }
  }

  async query<T>(sql: string, params?: unknown[], schema?: z.ZodSchema<T>): Promise<T[]> {
    const conn = this.getConnection();

    if (this.config.logQueries) {
      console.log('[DuckDB] Query:', sql, params);
    }

    try {
      let result: Awaited<ReturnType<duckdb.AsyncDuckDBConnection['query']>>;

      if (params && params.length > 0) {
        const stmt = await conn.prepare(sql);
        result = await stmt.query(...params);
        await stmt.close();
      } else {
        result = await conn.query(sql);
      }

      // Convert Arrow table to JavaScript objects
      const rows = result.toArray().map((row: Record<string, unknown>) => {
        const obj: Record<string, unknown> = {};
        for (const field of result.schema.fields) {
          obj[field.name] = row[field.name];
        }
        return obj;
      });

      // Validate with schema if provided
      if (schema) {
        return rows.map((row: Record<string, unknown>) => schema.parse(row));
      }

      return rows as T[];
    } catch (error) {
      if (error instanceof z.ZodError) {
        throw error; // Re-throw validation errors as-is
      }
      throw mapDuckDBError(error as Error, sql);
    }
  }

  async queryOne<T>(sql: string, params?: unknown[], schema?: z.ZodSchema<T>): Promise<T | null> {
    const results = await this.query<T>(sql, params, schema);
    return results.length > 0 ? results[0] : null;
  }

  async runTransaction<T>(fn: () => Promise<T>): Promise<T> {
    const conn = this.getConnection();

    await conn.query('BEGIN TRANSACTION');

    try {
      const result = await fn();
      await conn.query('COMMIT');
      return result;
    } catch (error) {
      await conn.query('ROLLBACK');
      throw error;
    }
  }

  // Helper methods

  private getConnection(): duckdb.AsyncDuckDBConnection {
    if (!this.initialized || !this.conn) {
      throw new DatabaseNotInitializedError();
    }
    return this.conn;
  }

  /**
   * Get memory usage information
   */
  async getMemoryUsage(): Promise<{ used: number; limit: number }> {
    const result = await this.query<{ memory_usage: number; memory_limit: number }>(
      'SELECT current_memory() as memory_usage, get_current_memory_limit() as memory_limit'
    );

    if (result.length > 0) {
      return {
        used: Number(result[0].memory_usage),
        limit: Number(result[0].memory_limit),
      };
    }

    return { used: 0, limit: 0 };
  }

  /**
   * Get the underlying DuckDB connection for advanced operations
   * Use with caution - prefer using the service methods
   */
  getUnderlyingConnection(): duckdb.AsyncDuckDBConnection {
    return this.getConnection();
  }
}

// Singleton instance
let instance: DuckDBService | null = null;
let cleanupRegistered = false;

/**
 * Register beforeunload handler for worker cleanup
 */
function registerCleanupHandler(): void {
  if (cleanupRegistered || typeof window === 'undefined') {
    return;
  }

  window.addEventListener('beforeunload', () => {
    if (instance) {
      // Synchronous cleanup - we do our best to clean up
      // Note: async operations may not complete before page unload
      instance.shutdown().catch(() => {
        // Ignore errors during cleanup
      });
    }
  });

  cleanupRegistered = true;
}

/**
 * Get the singleton DuckDB service instance
 */
export function getDuckDBService(): DuckDBService {
  if (!instance) {
    instance = new DuckDBService();
    registerCleanupHandler();
  }
  return instance;
}

/**
 * Reset the singleton (for testing)
 */
export function resetDuckDBService(): void {
  if (instance) {
    instance.shutdown().catch(console.error);
    instance = null;
  }
}
