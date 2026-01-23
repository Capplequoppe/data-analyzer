/**
 * Auto-Save Store
 *
 * Zustand store for tracking auto-save status and providing UI state.
 */

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

import type { SaveStatus, SaveStatusValue } from '@application/services/AutoSaveService';
import { getAutoSaveService } from '@application/services/AutoSaveService';

// ============================================================================
// Types
// ============================================================================

interface AutoSaveState extends SaveStatus {
  /** Time since last save in human-readable format */
  timeSinceLastSave: string | null;
}

interface AutoSaveActions {
  /** Update status from service */
  setStatus: (status: SaveStatus) => void;
  /** Update time since last save */
  updateTimeSinceLastSave: () => void;
  /** Force an immediate save */
  forceSave: () => Promise<boolean>;
  /** Mark changes as dirty */
  markDirty: () => void;
  /** Clear any errors */
  clearError: () => void;
}

type AutoSaveStore = AutoSaveState & AutoSaveActions;

// ============================================================================
// Helpers
// ============================================================================

/**
 * Format time elapsed since a date
 */
function formatTimeSince(date: Date | null): string | null {
  if (!date) return null;

  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 10) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

// ============================================================================
// Store
// ============================================================================

export const useAutoSaveStore = create<AutoSaveStore>()(
  devtools(
    (set, get) => ({
      // Initial state
      status: 'idle' as SaveStatusValue,
      lastSavedAt: null,
      error: null,
      hasUnsavedChanges: false,
      timeSinceLastSave: null,

      // Actions
      setStatus: (status) =>
        set(
          {
            status: status.status,
            lastSavedAt: status.lastSavedAt,
            error: status.error,
            hasUnsavedChanges: status.hasUnsavedChanges,
            timeSinceLastSave: formatTimeSince(status.lastSavedAt),
          },
          false,
          'setStatus'
        ),

      updateTimeSinceLastSave: () =>
        set(
          (state) => ({
            timeSinceLastSave: formatTimeSince(state.lastSavedAt),
          }),
          false,
          'updateTimeSinceLastSave'
        ),

      forceSave: async () => {
        const service = getAutoSaveService();
        return service.forceSave();
      },

      markDirty: () => {
        const service = getAutoSaveService();
        service.markDirty('debounced');
      },

      clearError: () =>
        set(
          {
            error: null,
            status: get().hasUnsavedChanges ? 'idle' : 'saved',
          },
          false,
          'clearError'
        ),
    }),
    { name: 'AutoSaveStore' }
  )
);

// ============================================================================
// Selectors
// ============================================================================

export const autoSaveSelectors = {
  status: (state: AutoSaveStore) => state.status,
  lastSavedAt: (state: AutoSaveStore) => state.lastSavedAt,
  error: (state: AutoSaveStore) => state.error,
  hasUnsavedChanges: (state: AutoSaveStore) => state.hasUnsavedChanges,
  timeSinceLastSave: (state: AutoSaveStore) => state.timeSinceLastSave,
  isSaving: (state: AutoSaveStore) => state.status === 'saving',
  hasError: (state: AutoSaveStore) => state.status === 'error',
};
