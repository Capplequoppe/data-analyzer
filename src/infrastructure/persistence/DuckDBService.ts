import * as duckdb from '@duckdb/duckdb-wasm';
import { z } from 'zod';

import {
  DatabaseNotInitializedError,
  DatabaseInitializationError,
  mapDuckDBError,
} from '@application/ports/DatabaseErrors';
import type { DatabaseService } from '@application/ports/DatabaseService';
import type { PersistenceService, StorageInfo } from '@application/ports/PersistenceService';

import { getPersistenceService } from './OPFSPersistenceService';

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
  /** Custom persistence service (useful for testing) */
  persistenceService?: PersistenceService;
  /** WAL auto-checkpoint interval in pages (default: 1000) */
  walAutoCheckpoint?: number;
  /** Memory limit string (default: '1GB') */
  memoryLimit?: string;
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
  private config: Required<Omit<DuckDBServiceConfig, 'persistenceService'>> & {
    walAutoCheckpoint: number;
    memoryLimit: string;
  };
  private persistenceService: PersistenceService;

  constructor(config: DuckDBServiceConfig = {}) {
    this.config = {
      useWebWorker: config.useWebWorker ?? true,
      logQueries: config.logQueries ?? import.meta.env?.DEV ?? false,
      walAutoCheckpoint: config.walAutoCheckpoint ?? 1000,
      memoryLimit: config.memoryLimit ?? '1GB',
    };
    this.persistenceService = config.persistenceService ?? getPersistenceService();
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
    // Initialize persistence service first
    await this.persistenceService.initialize();

    const backend = this.persistenceService.getBackend();

    console.log(`[DuckDB] Using ${backend} backend`);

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

    // Open the database (in-memory for now, OPFS support to be added)
    // Note: Full OPFS support requires DuckDB-WASM with Access Handle Pool
    // which is not yet stable in all browsers
    await this.db.open({
      path: ':memory:',
    });

    // Create connection
    this.conn = await this.db.connect();

    // Set memory limit
    await this.conn.query(`SET memory_limit = '${this.config.memoryLimit}'`);

    // Configure WAL auto-checkpoint (for file-based storage when available)
    // This ensures data is persisted at regular intervals
    try {
      await this.conn.query(`PRAGMA wal_autocheckpoint = ${this.config.walAutoCheckpoint}`);
      console.log(`[DuckDB] WAL auto-checkpoint set to ${this.config.walAutoCheckpoint} pages`);
    } catch {
      // WAL settings may not apply to in-memory databases
      console.log('[DuckDB] WAL auto-checkpoint not applicable (in-memory mode)');
    }

    // Request persistent storage if available (for future OPFS support)
    if (backend === 'opfs') {
      const persisted = await this.persistenceService.requestPersistentStorage();
      if (persisted) {
        console.log('[DuckDB] Persistent storage granted (for future use)');
      }
    }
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
   * Get storage usage information
   */
  async getStorageInfo(): Promise<StorageInfo> {
    return this.persistenceService.getStorageInfo();
  }

  /**
   * Force a checkpoint to persist all changes
   */
  async checkpoint(): Promise<void> {
    if (!this.initialized || !this.conn) {
      return;
    }

    try {
      // Force DuckDB to checkpoint
      await this.conn.query('CHECKPOINT');
      await this.persistenceService.checkpoint();
      console.log('[DuckDB] Checkpoint complete');
    } catch (error) {
      console.error('[DuckDB] Checkpoint failed:', error);
      throw error;
    }
  }

  /**
   * Clear all persisted data
   */
  async clearAllData(): Promise<void> {
    await this.shutdown();
    await this.persistenceService.clear();
    console.log('[DuckDB] All data cleared');
  }

  /**
   * Get the persistence service (for access to storage info etc.)
   */
  getPersistenceService(): PersistenceService {
    return this.persistenceService;
  }

  /**
   * Get the underlying DuckDB connection for advanced operations
   * Use with caution - prefer using the service methods
   */
  getUnderlyingConnection(): duckdb.AsyncDuckDBConnection {
    return this.getConnection();
  }

  /**
   * Get the underlying DuckDB instance for advanced operations
   * Use with caution - prefer using the service methods
   */
  getUnderlyingDB(): duckdb.AsyncDuckDB {
    if (!this.initialized || !this.db) {
      throw new DatabaseNotInitializedError();
    }
    return this.db;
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
