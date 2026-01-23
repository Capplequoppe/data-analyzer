/**
 * Auto-Save Hook
 *
 * React hook for accessing auto-save functionality and status.
 * Provides integration between the AutoSaveService and React components.
 */

import { useEffect, useCallback, useRef } from 'react';

import type { AutoSaveConfig, SaveTrigger } from '@application/services/AutoSaveService';
import { getAutoSaveService } from '@application/services/AutoSaveService';

import { useDatabaseContext } from '../providers/DatabaseProvider';
import { useAutoSaveStore, autoSaveSelectors } from '../stores/autoSaveStore';

// ============================================================================
// Types
// ============================================================================

export interface UseAutoSaveReturn {
  /** Current save status */
  status: 'idle' | 'saving' | 'saved' | 'error';
  /** Last successful save time */
  lastSavedAt: Date | null;
  /** Human-readable time since last save */
  timeSinceLastSave: string | null;
  /** Error message if save failed */
  error: string | null;
  /** Whether there are unsaved changes */
  hasUnsavedChanges: boolean;
  /** Whether a save is in progress */
  isSaving: boolean;
  /** Whether there's an error */
  hasError: boolean;
  /** Force an immediate save */
  forceSave: () => Promise<boolean>;
  /** Mark changes as needing save */
  markDirty: (trigger?: SaveTrigger) => void;
  /** Clear error state */
  clearError: () => void;
}

// ============================================================================
// Hook
// ============================================================================

/**
 * Hook to access auto-save functionality
 *
 * @param config - Optional configuration overrides
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const {
 *     status,
 *     timeSinceLastSave,
 *     isSaving,
 *     hasUnsavedChanges,
 *     forceSave,
 *     markDirty
 *   } = useAutoSave();
 *
 *   const handleDataChange = () => {
 *     // ... modify data ...
 *     markDirty(); // Triggers debounced save
 *   };
 *
 *   return (
 *     <div>
 *       <span>{isSaving ? 'Saving...' : `Saved ${timeSinceLastSave}`}</span>
 *       <button onClick={forceSave}>Save Now</button>
 *     </div>
 *   );
 * }
 * ```
 */
export function useAutoSave(config?: Partial<AutoSaveConfig>): UseAutoSaveReturn {
  const { service: databaseService, isReady } = useDatabaseContext();

  // Get store state
  const status = useAutoSaveStore(autoSaveSelectors.status);
  const lastSavedAt = useAutoSaveStore(autoSaveSelectors.lastSavedAt);
  const timeSinceLastSave = useAutoSaveStore(autoSaveSelectors.timeSinceLastSave);
  const error = useAutoSaveStore(autoSaveSelectors.error);
  const hasUnsavedChanges = useAutoSaveStore(autoSaveSelectors.hasUnsavedChanges);
  const isSaving = useAutoSaveStore(autoSaveSelectors.isSaving);
  const hasError = useAutoSaveStore(autoSaveSelectors.hasError);

  // Get store actions
  const setStatus = useAutoSaveStore((state) => state.setStatus);
  const updateTimeSinceLastSave = useAutoSaveStore((state) => state.updateTimeSinceLastSave);
  const storeForceSave = useAutoSaveStore((state) => state.forceSave);
  const clearError = useAutoSaveStore((state) => state.clearError);

  // Track initialization
  const initializedRef = useRef(false);

  // Initialize auto-save service when database is ready
  useEffect(() => {
    if (!isReady || !databaseService || initializedRef.current) {
      return;
    }

    const autoSaveService = getAutoSaveService(config);

    // Initialize with database service
    autoSaveService.initialize(databaseService);
    initializedRef.current = true;

    // Subscribe to status changes
    const unsubscribe = autoSaveService.subscribe((newStatus) => {
      setStatus(newStatus);
    });

    return () => {
      unsubscribe();
    };
  }, [isReady, databaseService, setStatus, config]);

  // Update config when it changes
  useEffect(() => {
    if (!initializedRef.current || !config) {
      return;
    }

    const autoSaveService = getAutoSaveService();
    autoSaveService.updateConfig(config);
  }, [config]);

  // Update time since last save periodically
  useEffect(() => {
    const interval = setInterval(() => {
      updateTimeSinceLastSave();
    }, 10000); // Update every 10 seconds

    return () => clearInterval(interval);
  }, [updateTimeSinceLastSave]);

  // Actions
  const forceSave = useCallback(async () => {
    return storeForceSave();
  }, [storeForceSave]);

  const markDirty = useCallback((trigger: SaveTrigger = 'debounced') => {
    const autoSaveService = getAutoSaveService();
    autoSaveService.markDirty(trigger);
  }, []);

  return {
    status,
    lastSavedAt,
    timeSinceLastSave,
    error,
    hasUnsavedChanges,
    isSaving,
    hasError,
    forceSave,
    markDirty,
    clearError,
  };
}
