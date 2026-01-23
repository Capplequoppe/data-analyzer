/**
 * Persistence Service Interface
 *
 * Defines the contract for database persistence backends.
 * Implementations can use OPFS, IndexedDB, or other storage mechanisms.
 */

/**
 * Storage backend type
 */
export type StorageBackend = 'opfs' | 'indexeddb' | 'memory';

/**
 * Storage health status
 */
export type StorageHealth = 'healthy' | 'warning' | 'critical';

/**
 * Storage information
 */
export interface StorageInfo {
  /** Bytes used */
  used: number;
  /** Bytes available (quota) */
  available: number;
  /** Storage backend in use */
  backend: StorageBackend;
  /** Whether storage is persistent (won't be evicted) */
  isPersistent: boolean;
  /** Storage health based on usage percentage */
  health: StorageHealth;
}

/**
 * Persistence Service Interface
 *
 * Abstracts the storage mechanism for DuckDB database files.
 */
export interface PersistenceService {
  /**
   * Initialize the persistence layer
   * Sets up storage and registers for OPFS if available
   */
  initialize(): Promise<void>;

  /**
   * Check if persistence is supported in this browser
   */
  isSupported(): boolean;

  /**
   * Get the storage backend type
   */
  getBackend(): StorageBackend;

  /**
   * Get storage usage information
   */
  getStorageInfo(): Promise<StorageInfo>;

  /**
   * Get the database file path for DuckDB
   * Returns OPFS path, IndexedDB path, or in-memory indicator
   */
  getDatabasePath(): string;

  /**
   * Check if a persisted database exists
   */
  hasDatabaseFile(): Promise<boolean>;

  /**
   * Clear all persisted data
   * WARNING: This deletes all stored data
   */
  clear(): Promise<void>;

  /**
   * Request persistent storage to prevent eviction
   * Returns true if granted, false otherwise
   */
  requestPersistentStorage(): Promise<boolean>;

  /**
   * Force a checkpoint/sync to ensure data is persisted
   * This is called by the auto-save service
   */
  checkpoint(): Promise<void>;
}

/**
 * Constants for storage thresholds
 */
export const STORAGE_WARNING_THRESHOLD = 0.8; // 80% usage
export const STORAGE_CRITICAL_THRESHOLD = 0.95; // 95% usage
