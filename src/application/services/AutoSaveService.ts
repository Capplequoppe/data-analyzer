/**
 * Auto-Save Application Service
 *
 * Handles automatic saving of database state to persistent storage.
 * Implements debouncing, retry logic, and status tracking.
 */

import type { DatabaseService } from '@application/ports/DatabaseService';

// ============================================================================
// Types
// ============================================================================

/**
 * Save status values
 */
export type SaveStatusValue = 'idle' | 'saving' | 'saved' | 'error';

/**
 * Save status with metadata
 */
export interface SaveStatus {
  status: SaveStatusValue;
  lastSavedAt: Date | null;
  error: string | null;
  /** Whether there are pending unsaved changes */
  hasUnsavedChanges: boolean;
}

/**
 * Save trigger type
 */
export type SaveTrigger =
  | 'immediate' // Structural changes
  | 'debounced' // Data changes
  | 'periodic' // Background checkpoint
  | 'beforeUnload' // Page unload
  | 'manual'; // User-initiated

/**
 * Auto-save configuration
 */
export interface AutoSaveConfig {
  /** Debounce delay for rapid changes (default: 500ms) */
  debounceDelayMs?: number;
  /** Periodic checkpoint interval (default: 5 minutes) */
  periodicIntervalMs?: number;
  /** Maximum retry attempts (default: 3) */
  maxRetries?: number;
  /** Initial retry delay (default: 1000ms) */
  retryDelayMs?: number;
  /** Whether auto-save is enabled (default: true) */
  enabled?: boolean;
}

/**
 * Save event listener
 */
export type SaveStatusListener = (status: SaveStatus) => void;

// ============================================================================
// Constants
// ============================================================================

const DEFAULT_DEBOUNCE_DELAY_MS = 500;
const DEFAULT_PERIODIC_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes
const DEFAULT_MAX_RETRIES = 3;
const DEFAULT_RETRY_DELAY_MS = 1000;

// ============================================================================
// Auto-Save Service
// ============================================================================

/**
 * Auto-Save Service Implementation
 *
 * Provides automatic persistence of database state with:
 * - Immediate saves for structural changes
 * - Debounced saves for data changes
 * - Periodic background checkpoints
 * - Retry logic with exponential backoff
 * - Status tracking for UI feedback
 */
export class AutoSaveService {
  private databaseService: DatabaseService | null = null;
  private config: Required<AutoSaveConfig>;

  // State
  private status: SaveStatus = {
    status: 'idle',
    lastSavedAt: null,
    error: null,
    hasUnsavedChanges: false,
  };

  // Timers
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private periodicTimer: ReturnType<typeof setInterval> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;

  // Retry state
  private retryCount = 0;

  // Event listeners
  private listeners: Set<SaveStatusListener> = new Set();

  // Save queue
  private saveInProgress = false;
  private pendingSave = false;

  constructor(config: AutoSaveConfig = {}) {
    this.config = {
      debounceDelayMs: config.debounceDelayMs ?? DEFAULT_DEBOUNCE_DELAY_MS,
      periodicIntervalMs: config.periodicIntervalMs ?? DEFAULT_PERIODIC_INTERVAL_MS,
      maxRetries: config.maxRetries ?? DEFAULT_MAX_RETRIES,
      retryDelayMs: config.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS,
      enabled: config.enabled ?? true,
    };
  }

  /**
   * Initialize the auto-save service with a database service
   */
  initialize(databaseService: DatabaseService): void {
    this.databaseService = databaseService;

    if (this.config.enabled) {
      this.startPeriodicSave();
      this.registerBeforeUnloadHandler();
    }

    console.log('[AutoSave] Initialized');
  }

  /**
   * Shutdown the auto-save service
   */
  shutdown(): void {
    this.stopPeriodicSave();
    this.clearDebounceTimer();
    this.clearRetryTimer();
    this.unregisterBeforeUnloadHandler();
    this.databaseService = null;

    console.log('[AutoSave] Shutdown');
  }

  /**
   * Get current save status
   */
  getStatus(): SaveStatus {
    return { ...this.status };
  }

  /**
   * Subscribe to status changes
   */
  subscribe(listener: SaveStatusListener): () => void {
    this.listeners.add(listener);
    // Immediately notify with current status
    listener(this.getStatus());
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Mark that there are unsaved changes (called by mutations)
   */
  markDirty(trigger: SaveTrigger = 'debounced'): void {
    if (!this.config.enabled || !this.databaseService) {
      return;
    }

    this.updateStatus({ hasUnsavedChanges: true });

    switch (trigger) {
      case 'immediate':
        // Structural changes - save immediately
        this.executeSave();
        break;

      case 'debounced':
        // Data changes - debounce
        this.debouncedSave();
        break;

      case 'manual':
        // User initiated - save immediately
        this.executeSave();
        break;

      default:
        // Other triggers handled elsewhere
        break;
    }
  }

  /**
   * Force a save immediately (for user-initiated saves)
   */
  async forceSave(): Promise<boolean> {
    if (!this.databaseService) {
      return false;
    }

    this.clearDebounceTimer();
    return this.executeSave();
  }

  /**
   * Update auto-save configuration
   */
  updateConfig(config: Partial<AutoSaveConfig>): void {
    const wasEnabled = this.config.enabled;
    this.config = { ...this.config, ...config };

    // Handle enable/disable
    if (wasEnabled && !this.config.enabled) {
      this.stopPeriodicSave();
      this.clearDebounceTimer();
    } else if (!wasEnabled && this.config.enabled) {
      this.startPeriodicSave();
    }
  }

  /**
   * Check if auto-save is enabled
   */
  isEnabled(): boolean {
    return this.config.enabled;
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  private updateStatus(updates: Partial<SaveStatus>): void {
    this.status = { ...this.status, ...updates };
    this.notifyListeners();
  }

  private notifyListeners(): void {
    const status = this.getStatus();
    for (const listener of this.listeners) {
      try {
        listener(status);
      } catch (error) {
        console.error('[AutoSave] Listener error:', error);
      }
    }
  }

  private debouncedSave(): void {
    this.clearDebounceTimer();
    this.debounceTimer = setTimeout(() => {
      this.executeSave();
    }, this.config.debounceDelayMs);
  }

  private clearDebounceTimer(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
  }

  private clearRetryTimer(): void {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }

  private startPeriodicSave(): void {
    if (this.periodicTimer) {
      return;
    }

    this.periodicTimer = setInterval(() => {
      if (this.status.hasUnsavedChanges || this.status.status === 'error') {
        this.executeSave();
      }
    }, this.config.periodicIntervalMs);
  }

  private stopPeriodicSave(): void {
    if (this.periodicTimer) {
      clearInterval(this.periodicTimer);
      this.periodicTimer = null;
    }
  }

  private async executeSave(): Promise<boolean> {
    if (!this.databaseService || this.saveInProgress) {
      this.pendingSave = true;
      return false;
    }

    this.saveInProgress = true;
    this.pendingSave = false;

    this.updateStatus({ status: 'saving', error: null });

    try {
      // Execute DuckDB checkpoint
      await this.databaseService.execute('CHECKPOINT');

      // Reset retry count on success
      this.retryCount = 0;

      this.updateStatus({
        status: 'saved',
        lastSavedAt: new Date(),
        hasUnsavedChanges: false,
        error: null,
      });

      console.log('[AutoSave] Save successful');

      this.saveInProgress = false;

      // Process any pending save that came in during this save
      if (this.pendingSave) {
        this.debouncedSave();
      }

      return true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      console.error('[AutoSave] Save failed:', errorMessage);

      this.updateStatus({
        status: 'error',
        error: errorMessage,
      });

      this.saveInProgress = false;

      // Schedule retry if under limit
      if (this.retryCount < this.config.maxRetries) {
        this.scheduleRetry();
      }

      return false;
    }
  }

  private scheduleRetry(): void {
    this.clearRetryTimer();

    // Exponential backoff
    const delay = this.config.retryDelayMs * Math.pow(2, this.retryCount);
    this.retryCount++;

    console.log(
      `[AutoSave] Scheduling retry ${this.retryCount}/${this.config.maxRetries} in ${delay}ms`
    );

    this.retryTimer = setTimeout(() => {
      this.executeSave();
    }, delay);
  }

  // ============================================================================
  // Before Unload Handling
  // ============================================================================

  private beforeUnloadHandler = (event: BeforeUnloadEvent): string | void => {
    if (this.status.hasUnsavedChanges) {
      // Attempt a quick save
      this.executeSave().catch(() => {
        // Ignore errors during unload
      });

      // Show browser's native prompt
      const message = 'You have unsaved changes. Are you sure you want to leave?';
      event.preventDefault();
      event.returnValue = message;
      return message;
    }
  };

  private registerBeforeUnloadHandler(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', this.beforeUnloadHandler);
    }
  }

  private unregisterBeforeUnloadHandler(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('beforeunload', this.beforeUnloadHandler);
    }
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

let instance: AutoSaveService | null = null;

/**
 * Get the singleton auto-save service instance
 */
export function getAutoSaveService(config?: AutoSaveConfig): AutoSaveService {
  if (!instance) {
    instance = new AutoSaveService(config);
  }
  return instance;
}

/**
 * Reset the singleton (for testing)
 */
export function resetAutoSaveService(): void {
  if (instance) {
    instance.shutdown();
    instance = null;
  }
}
