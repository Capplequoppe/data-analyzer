/**
 * OPFS Persistence Service
 *
 * Implements persistence using the Origin Private File System (OPFS).
 * Falls back to in-memory if OPFS is not supported.
 * Integrates with TabCoordinationService for multi-tab safety.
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
const DB_DIRECTORY = 'data-lens';
const DB_FILENAME = 'main.duckdb';
const OPFS_DB_PATH = `opfs://${DB_DIRECTORY}/${DB_FILENAME}`;

/**
 * Check if OPFS is supported in the current browser
 */
function isOPFSSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    'storage' in navigator &&
    'getDirectory' in navigator.storage
  );
}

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
 * OPFS Persistence Service Implementation
 */
export class OPFSPersistenceService implements PersistenceService {
  private initialized = false;
  private opfsSupported: boolean;
  private rootDir: FileSystemDirectoryHandle | null = null;
  private dataDir: FileSystemDirectoryHandle | null = null;
  private isPersistentStorage = false;
  private tabCoordination: TabCoordinationService;
  private _tabStateUnsubscribe: (() => void) | null = null;
  private isReadOnlyMode = false;

  constructor() {
    this.opfsSupported = isOPFSSupported();
    this.tabCoordination = getTabCoordinationService();
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;

    // Initialize tab coordination first
    this.tabCoordination.initialize();

    // Subscribe to tab state changes
    this._tabStateUnsubscribe = this.tabCoordination.subscribe(
      this.handleTabStateChange.bind(this)
    );

    if (!this.opfsSupported) {
      console.log('[OPFS] Not supported, using in-memory storage');
      this.initialized = true;
      return;
    }

    try {
      // Get OPFS root directory
      this.rootDir = await navigator.storage.getDirectory();

      // Create our app directory
      this.dataDir = await this.rootDir.getDirectoryHandle(DB_DIRECTORY, {
        create: true,
      });

      // Check if storage is persistent
      if ('persisted' in navigator.storage) {
        this.isPersistentStorage = await navigator.storage.persisted();
      }

      console.log('[OPFS] Initialized successfully');
      console.log('[OPFS] Persistent storage:', this.isPersistentStorage);
      console.log('[OPFS] Tab role:', this.tabCoordination.getState().role);
      this.initialized = true;
    } catch (error) {
      console.error('[OPFS] Initialization failed:', error);
      // Fall back to in-memory
      this.opfsSupported = false;
      this.initialized = true;
    }
  }

  /**
   * Handle tab coordination state changes
   */
  private handleTabStateChange(state: TabCoordinationState): void {
    const wasReadOnly = this.isReadOnlyMode;
    this.isReadOnlyMode = state.role === 'follower' && !state.hasWriteLock;

    if (wasReadOnly !== this.isReadOnlyMode) {
      console.log('[OPFS] Read-only mode:', this.isReadOnlyMode);
    }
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

  isSupported(): boolean {
    return this.opfsSupported;
  }

  getBackend(): StorageBackend {
    return this.opfsSupported ? 'opfs' : 'memory';
  }

  getDatabasePath(): string {
    if (this.opfsSupported) {
      return OPFS_DB_PATH;
    }
    // In-memory path
    return ':memory:';
  }

  async hasDatabaseFile(): Promise<boolean> {
    if (!this.opfsSupported || !this.dataDir) {
      return false;
    }

    try {
      await this.dataDir.getFileHandle(DB_FILENAME);
      return true;
    } catch {
      return false;
    }
  }

  async getStorageInfo(): Promise<StorageInfo> {
    const backend = this.getBackend();

    // Try to get storage estimate
    if ('estimate' in navigator.storage) {
      try {
        const estimate = await navigator.storage.estimate();
        const used = estimate.usage ?? 0;
        const available = estimate.quota ?? 0;

        return {
          used,
          available,
          backend,
          isPersistent: this.isPersistentStorage,
          health: getStorageHealth(used, available),
        };
      } catch {
        // Fall through to default
      }
    }

    // Return defaults if estimate not available
    return {
      used: 0,
      available: 0,
      backend,
      isPersistent: false,
      health: 'healthy',
    };
  }

  async clear(): Promise<void> {
    if (!this.opfsSupported || !this.rootDir) {
      console.log('[OPFS] No data to clear');
      return;
    }

    try {
      // Remove the entire data-lens directory
      await this.rootDir.removeEntry(DB_DIRECTORY, { recursive: true });
      this.dataDir = null;
      console.log('[OPFS] Data cleared');

      // Recreate the directory for future use
      this.dataDir = await this.rootDir.getDirectoryHandle(DB_DIRECTORY, {
        create: true,
      });
    } catch (error) {
      console.error('[OPFS] Failed to clear data:', error);
      throw error;
    }
  }

  async requestPersistentStorage(): Promise<boolean> {
    if (!('persist' in navigator.storage)) {
      return false;
    }

    try {
      const granted = await navigator.storage.persist();
      this.isPersistentStorage = granted;
      console.log('[OPFS] Persistent storage:', granted ? 'granted' : 'denied');
      return granted;
    } catch (error) {
      console.error('[OPFS] Failed to request persistent storage:', error);
      return false;
    }
  }

  async checkpoint(): Promise<void> {
    // For OPFS, DuckDB handles checkpointing internally
    // This method exists for interface compliance and future extensions
    console.log('[OPFS] Checkpoint requested');
  }

  /**
   * Shutdown and cleanup resources
   */
  shutdown(): void {
    if (this._tabStateUnsubscribe) {
      this._tabStateUnsubscribe();
      this._tabStateUnsubscribe = null;
    }
    this.initialized = false;
    console.log('[OPFS] Shutdown complete');
  }
}

// Singleton instances
let opfsInstance: OPFSPersistenceService | null = null;
let idbInstance: PersistenceService | null = null;

/**
 * Get the singleton persistence service instance
 * Automatically selects OPFS or IndexedDB based on browser support
 */
export function getPersistenceService(): PersistenceService {
  // Check if OPFS is supported
  if (isOPFSSupported()) {
    if (!opfsInstance) {
      console.log('[Persistence] Using OPFS backend');
      opfsInstance = new OPFSPersistenceService();
    }
    return opfsInstance;
  }

  // Fall back to IndexedDB
  if (!idbInstance) {
    console.log('[Persistence] OPFS not supported, using IndexedDB fallback');
    // Dynamic import to avoid circular dependencies
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { IndexedDBPersistenceService } = require('./IndexedDBPersistenceService');
    idbInstance = new IndexedDBPersistenceService() as PersistenceService;
  }
  return idbInstance;
}

/**
 * Reset the singleton (for testing)
 */
export function resetPersistenceService(): void {
  if (opfsInstance) {
    opfsInstance.shutdown();
    opfsInstance = null;
  }
  idbInstance = null;
}
