/**
 * useNotifications Hook
 *
 * Provides a consistent API for showing toast notifications throughout the app.
 * Wraps the Sonner toast library with typed methods.
 */

import { toast, type ExternalToast } from 'sonner';

// ============================================================================
// Types
// ============================================================================

interface NotificationOptions extends ExternalToast {
  title?: string;
  description?: string;
}

interface ActionNotificationOptions extends NotificationOptions {
  action?: {
    label: string;
    onClick: () => void;
  };
}

// Note: ConfirmOptions reserved for future confirmation dialog integration
// interface ConfirmOptions {
//   title: string;
//   description?: string;
//   confirmLabel?: string;
//   cancelLabel?: string;
//   destructive?: boolean;
// }

interface NotificationsAPI {
  /**
   * Show a success notification
   */
  success: (message: string, options?: NotificationOptions) => void;

  /**
   * Show an error notification
   */
  error: (message: string, options?: NotificationOptions) => void;

  /**
   * Show a warning notification
   */
  warning: (message: string, options?: NotificationOptions) => void;

  /**
   * Show an info notification
   */
  info: (message: string, options?: NotificationOptions) => void;

  /**
   * Show a loading notification that can be updated
   */
  loading: (message: string, options?: NotificationOptions) => string | number;

  /**
   * Show a notification with an action button
   */
  withAction: (message: string, options: ActionNotificationOptions) => void;

  /**
   * Show a promise-based notification
   */
  promise: <T>(
    promise: Promise<T>,
    messages: {
      loading: string;
      success: string | ((data: T) => string);
      error: string | ((error: Error) => string);
    }
  ) => void;

  /**
   * Dismiss a notification by ID
   */
  dismiss: (id?: string | number) => void;

  /**
   * Dismiss all notifications
   */
  dismissAll: () => void;
}

// ============================================================================
// Hook Implementation
// ============================================================================

/**
 * Hook for showing toast notifications
 *
 * @example
 * const notify = useNotifications();
 *
 * // Simple usage
 * notify.success('Dashboard saved');
 * notify.error('Failed to save');
 *
 * // With description
 * notify.success('Import complete', { description: '10,423 rows imported' });
 *
 * // With action
 * notify.withAction('Table deleted', {
 *   action: { label: 'Undo', onClick: handleUndo }
 * });
 *
 * // Promise-based
 * notify.promise(saveData(), {
 *   loading: 'Saving...',
 *   success: 'Saved!',
 *   error: 'Failed to save'
 * });
 */
export function useNotifications(): NotificationsAPI {
  const success = (message: string, options?: NotificationOptions): void => {
    toast.success(message, {
      description: options?.description,
      duration: options?.duration ?? 4000,
      ...options,
    });
  };

  const error = (message: string, options?: NotificationOptions): void => {
    toast.error(message, {
      description: options?.description,
      duration: options?.duration ?? 6000,
      ...options,
    });
  };

  const warning = (message: string, options?: NotificationOptions): void => {
    toast.warning(message, {
      description: options?.description,
      duration: options?.duration ?? 5000,
      ...options,
    });
  };

  const info = (message: string, options?: NotificationOptions): void => {
    toast.info(message, {
      description: options?.description,
      duration: options?.duration ?? 4000,
      ...options,
    });
  };

  const loading = (message: string, options?: NotificationOptions): string | number => {
    return toast.loading(message, {
      description: options?.description,
      ...options,
    });
  };

  const withAction = (message: string, options: ActionNotificationOptions): void => {
    toast(message, {
      description: options.description,
      duration: options.duration ?? 6000,
      action: options.action
        ? {
            label: options.action.label,
            onClick: options.action.onClick,
          }
        : undefined,
      ...options,
    });
  };

  const promiseNotification = <T>(
    promise: Promise<T>,
    messages: {
      loading: string;
      success: string | ((data: T) => string);
      error: string | ((error: Error) => string);
    }
  ): void => {
    toast.promise(promise, messages);
  };

  const dismiss = (id?: string | number): void => {
    toast.dismiss(id);
  };

  const dismissAll = (): void => {
    toast.dismiss();
  };

  return {
    success,
    error,
    warning,
    info,
    loading,
    withAction,
    promise: promiseNotification,
    dismiss,
    dismissAll,
  };
}

// ============================================================================
// Standalone Functions (for use outside React components)
// ============================================================================

/**
 * Standalone notification functions for use outside React components
 */
export const notify = {
  success: (message: string, options?: NotificationOptions): void => {
    toast.success(message, {
      description: options?.description,
      duration: options?.duration ?? 4000,
      ...options,
    });
  },

  error: (message: string, options?: NotificationOptions): void => {
    toast.error(message, {
      description: options?.description,
      duration: options?.duration ?? 6000,
      ...options,
    });
  },

  warning: (message: string, options?: NotificationOptions): void => {
    toast.warning(message, {
      description: options?.description,
      duration: options?.duration ?? 5000,
      ...options,
    });
  },

  info: (message: string, options?: NotificationOptions): void => {
    toast.info(message, {
      description: options?.description,
      duration: options?.duration ?? 4000,
      ...options,
    });
  },

  loading: (message: string, options?: NotificationOptions): string | number => {
    return toast.loading(message, {
      description: options?.description,
      ...options,
    });
  },

  dismiss: (id?: string | number): void => {
    toast.dismiss(id);
  },

  dismissAll: (): void => {
    toast.dismiss();
  },
};

export default useNotifications;
