/**
 * IndexedDB Persistence Service
 *
 * Fallback persistence implementation using IndexedDB.
 * Used when OPFS is not available (older browsers).
 */

import type {
  PersistenceService,
  StorageBackend,
  StorageHealth,
  StorageInfo,
} from '@application/ports/PersistenceService';
import {
  STORAGE_WARNING_THRESHOLD,
  STORAGE_CRITICAL_THRESHOLD,
} from '@application/ports/PersistenceService';

import {
  getTabCoordinationService,
  type TabCoordinationService,
  type TabCoordinationState,
} from './TabCoordinationService';

// Constants
const DB_NAME = 'data-lens-db';
const DB_VERSION = 1;
const STORE_NAME = 'database';
const DB_KEY = 'main.duckdb';

/**
 * Get storage health based on usage percentage
 */
function getStorageHealth(used: number, available: number): StorageHealth {
  if (available === 0) return 'healthy';
  const ratio = used / available;
  if (ratio >= STORAGE_CRITICAL_THRESHOLD) return 'critical';
  if (ratio >= STORAGE_WARNING_THRESHOLD) return 'warning';
  return 'healthy';
}

/**
 * IndexedDB Persistence Service Implementation
 */
export class IndexedDBPersistenceService implements PersistenceService {
  private initialized = false;
  private db: IDBDatabase | null = null;
  private isPersistentStorage = false;
  private tabCoordination: TabCoordinationService;
  private tabStateUnsubscribe: (() => void) | null = null;
  private isReadOnlyMode = false;

  constructor() {
    this.tabCoordination = getTabCoordinationService();
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;

    // Initialize tab coordination
    this.tabCoordination.initialize();

    // Subscribe to tab state changes
    this.tabStateUnsubscribe = this.tabCoordination.subscribe(this.handleTabStateChange.bind(this));

    try {
      this.db = await this.openDatabase();

      // Check if storage is persistent
      if ('storage' in navigator && 'persisted' in navigator.storage) {
        this.isPersistentStorage = await navigator.storage.persisted();
      }

      console.log('[IndexedDB] Initialized successfully');
      this.initialized = true;
    } catch (error) {
      console.error('[IndexedDB] Initialization failed:', error);
      this.initialized = true;
    }
  }

  private openDatabase(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        reject(new Error(`Failed to open IndexedDB: ${request.error?.message}`));
      };

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Create object store for database files
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
    });
  }

  /**
   * Handle tab coordination state changes
   */
  private handleTabStateChange(state: TabCoordinationState): void {
    const wasReadOnly = this.isReadOnlyMode;
    this.isReadOnlyMode = state.role === 'follower' && !state.hasWriteLock;

    if (wasReadOnly !== this.isReadOnlyMode) {
      console.log('[IndexedDB] Read-only mode:', this.isReadOnlyMode);
    }
  }

  isSupported(): boolean {
    return typeof indexedDB !== 'undefined';
  }

  getBackend(): StorageBackend {
    return 'indexeddb';
  }

  getDatabasePath(): string {
    // IndexedDB doesn't use file paths
    // Return a marker that DuckDB can use
    return ':memory:'; // DuckDB WASM doesn't directly support IndexedDB paths
  }

  async hasDatabaseFile(): Promise<boolean> {
    if (!this.db) return false;

    return new Promise((resolve) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(DB_KEY);

      request.onsuccess = () => {
        resolve(request.result !== undefined);
      };

      request.onerror = () => {
        resolve(false);
      };
    });
  }

  async getStorageInfo(): Promise<StorageInfo> {
    // Try to get storage estimate
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      try {
        const estimate = await navigator.storage.estimate();
        const used = estimate.usage ?? 0;
        const available = estimate.quota ?? 0;

        return {
          used,
          available,
          backend: 'indexeddb',
          isPersistent: this.isPersistentStorage,
          health: getStorageHealth(used, available),
        };
      } catch {
        // Fall through to default
      }
    }

    return {
      used: 0,
      available: 0,
      backend: 'indexeddb',
      isPersistent: false,
      health: 'healthy',
    };
  }

  async clear(): Promise<void> {
    if (!this.db) {
      console.log('[IndexedDB] No database to clear');
      return;
    }

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.clear();

      request.onsuccess = () => {
        console.log('[IndexedDB] Data cleared');
        resolve();
      };

      request.onerror = () => {
        reject(new Error(`Failed to clear IndexedDB: ${request.error?.message}`));
      };
    });
  }

  async requestPersistentStorage(): Promise<boolean> {
    if (!('storage' in navigator && 'persist' in navigator.storage)) {
      return false;
    }

    try {
      const granted = await navigator.storage.persist();
      this.isPersistentStorage = granted;
      console.log('[IndexedDB] Persistent storage:', granted ? 'granted' : 'denied');
      return granted;
    } catch (error) {
      console.error('[IndexedDB] Failed to request persistent storage:', error);
      return false;
    }
  }

  async checkpoint(): Promise<void> {
    // IndexedDB doesn't have checkpointing
    // Data is automatically persisted on transaction commit
    console.log('[IndexedDB] Checkpoint requested (no-op for IndexedDB)');
  }

  /**
   * Save database buffer to IndexedDB
   */
  async saveDatabase(buffer: Uint8Array): Promise<void> {
    if (!this.db) {
      throw new Error('IndexedDB not initialized');
    }

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(buffer, DB_KEY);

      request.onsuccess = () => {
        console.log('[IndexedDB] Database saved');
        resolve();
      };

      request.onerror = () => {
        reject(new Error(`Failed to save to IndexedDB: ${request.error?.message}`));
      };
    });
  }

  /**
   * Load database buffer from IndexedDB
   */
  async loadDatabase(): Promise<Uint8Array | null> {
    if (!this.db) {
      return null;
    }

    return new Promise((resolve) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(DB_KEY);

      request.onsuccess = () => {
        resolve(request.result || null);
      };

      request.onerror = () => {
        resolve(null);
      };
    });
  }

  /**
   * Check if this tab can write to the database
   */
  canWrite(): boolean {
    return this.tabCoordination.canWrite();
  }

  /**
   * Get tab coordination state
   */
  getTabState(): TabCoordinationState {
    return this.tabCoordination.getState();
  }

  /**
   * Request write access (for follower tabs)
   */
  async requestWriteAccess(): Promise<boolean> {
    return this.tabCoordination.requestWriteLock();
  }

  /**
   * Release write access
   */
  releaseWriteAccess(): void {
    this.tabCoordination.releaseWriteLock();
  }

  /**
   * Notify other tabs of data changes
   */
  notifyDataChanged(): void {
    this.tabCoordination.notifyDataChanged();
  }

  /**
   * Cleanup
   */
  shutdown(): void {
    if (this.tabStateUnsubscribe) {
      this.tabStateUnsubscribe();
      this.tabStateUnsubscribe = null;
    }

    if (this.db) {
      this.db.close();
      this.db = null;
    }

    this.initialized = false;
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

let instance: IndexedDBPersistenceService | null = null;

/**
 * Get the singleton IndexedDB persistence service instance
 */
export function getIndexedDBPersistenceService(): IndexedDBPersistenceService {
  if (!instance) {
    instance = new IndexedDBPersistenceService();
  }
  return instance;
}

/**
 * Reset the singleton (for testing)
 */
export function resetIndexedDBPersistenceService(): void {
  if (instance) {
    instance.shutdown();
    instance = null;
  }
}
