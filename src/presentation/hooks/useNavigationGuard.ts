/**
 * Navigation Guard Hook
 *
 * Provides navigation protection when there are unsaved changes.
 * Integrates with React Router's useBlocker to intercept navigation.
 */

import { useCallback, useEffect } from 'react';
import { useBlocker } from 'react-router-dom';

import { useAutoSave } from './useAutoSave';

export interface UseNavigationGuardOptions {
  /** Whether the guard is enabled (default: true) */
  enabled?: boolean;
  /** Custom message for the confirmation dialog */
  message?: string;
  /** Whether to attempt save before allowing navigation (default: true) */
  attemptSaveOnLeave?: boolean;
}

export interface UseNavigationGuardReturn {
  /** Whether navigation is currently blocked */
  isBlocked: boolean;
  /** Proceed with navigation (user confirmed) */
  proceed: () => void;
  /** Cancel navigation (user cancelled) */
  cancel: () => void;
  /** Attempt to save and then proceed */
  saveAndProceed: () => Promise<void>;
}

/**
 * Hook to guard against navigation when there are unsaved changes
 *
 * @example
 * ```tsx
 * function MyForm() {
 *   const { isBlocked, proceed, cancel, saveAndProceed } = useNavigationGuard();
 *
 *   return (
 *     <>
 *       <MyFormContent />
 *
 *       {isBlocked && (
 *         <ConfirmDialog
 *           title="Unsaved Changes"
 *           message="You have unsaved changes. What would you like to do?"
 *           onSaveAndLeave={saveAndProceed}
 *           onLeave={proceed}
 *           onStay={cancel}
 *         />
 *       )}
 *     </>
 *   );
 * }
 * ```
 */
export function useNavigationGuard(
  options: UseNavigationGuardOptions = {}
): UseNavigationGuardReturn {
  const { enabled = true, attemptSaveOnLeave = true } = options;

  const { hasUnsavedChanges, forceSave } = useAutoSave();

  // Block navigation when there are unsaved changes
  const blocker = useBlocker(
    useCallback(() => enabled && hasUnsavedChanges, [enabled, hasUnsavedChanges])
  );

  // Proceed with navigation
  const proceed = useCallback(() => {
    if (blocker.state === 'blocked') {
      blocker.proceed();
    }
  }, [blocker]);

  // Cancel navigation
  const cancel = useCallback(() => {
    if (blocker.state === 'blocked') {
      blocker.reset();
    }
  }, [blocker]);

  // Save and then proceed
  const saveAndProceed = useCallback(async () => {
    if (blocker.state === 'blocked' && attemptSaveOnLeave) {
      const saved = await forceSave();
      if (saved) {
        blocker.proceed();
      }
    }
  }, [blocker, attemptSaveOnLeave, forceSave]);

  // Reset blocker when component unmounts with blocker in blocked state
  useEffect(() => {
    return () => {
      if (blocker.state === 'blocked') {
        blocker.reset();
      }
    };
  }, [blocker]);

  return {
    isBlocked: blocker.state === 'blocked',
    proceed,
    cancel,
    saveAndProceed,
  };
}
