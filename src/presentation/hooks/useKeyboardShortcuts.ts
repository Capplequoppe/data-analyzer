/**
 * useKeyboardShortcuts Hook
 *
 * Implements global keyboard shortcuts for the application.
 * Handles common shortcuts like Ctrl+K (command palette), Ctrl+S (save), etc.
 */

import { useCallback, useEffect } from 'react';

interface KeyboardShortcutHandlers {
  onCommandPalette?: () => void;
  onSave?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onExecuteQuery?: () => void;
}

interface UseKeyboardShortcutsOptions {
  /** Enable/disable all shortcuts */
  enabled?: boolean;
  /** Handlers for specific shortcuts */
  handlers?: KeyboardShortcutHandlers;
}

/**
 * Check if the event target is an input element
 */
function isInputElement(target: EventTarget | null): boolean {
  if (!target) return false;
  const element = target as HTMLElement;
  return (
    element.tagName === 'INPUT' ||
    element.tagName === 'TEXTAREA' ||
    element.isContentEditable ||
    element.closest('[role="textbox"]') !== null
  );
}

/**
 * Hook for global keyboard shortcuts
 *
 * @example
 * useKeyboardShortcuts({
 *   handlers: {
 *     onCommandPalette: () => setCommandPaletteOpen(true),
 *     onSave: () => handleSave(),
 *   }
 * });
 */
export function useKeyboardShortcuts(options: UseKeyboardShortcutsOptions = {}): void {
  const { enabled = true, handlers = {} } = options;

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!enabled) return;

      const { key, ctrlKey, metaKey, shiftKey } = event;
      const modKey = ctrlKey || metaKey;

      // Skip if in input element for most shortcuts (except save)
      const inInput = isInputElement(event.target);

      // Ctrl/Cmd + K - Open command palette
      if (modKey && key.toLowerCase() === 'k') {
        event.preventDefault();
        handlers.onCommandPalette?.();
        return;
      }

      // Ctrl/Cmd + S - Save
      if (modKey && key.toLowerCase() === 's') {
        event.preventDefault();
        handlers.onSave?.();
        return;
      }

      // Ctrl/Cmd + Z - Undo (only when not in input)
      if (modKey && !shiftKey && key.toLowerCase() === 'z' && !inInput) {
        event.preventDefault();
        handlers.onUndo?.();
        return;
      }

      // Ctrl/Cmd + Shift + Z or Ctrl/Cmd + Y - Redo (only when not in input)
      if (
        (modKey && shiftKey && key.toLowerCase() === 'z' && !inInput) ||
        (modKey && key.toLowerCase() === 'y' && !inInput)
      ) {
        event.preventDefault();
        handlers.onRedo?.();
        return;
      }

      // Ctrl/Cmd + Enter - Execute query
      if (modKey && key === 'Enter') {
        event.preventDefault();
        handlers.onExecuteQuery?.();
        return;
      }
    },
    [enabled, handlers]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
}

/**
 * Hook specifically for dashboard builder shortcuts
 */
interface DashboardShortcutHandlers {
  onToggleLock?: () => void;
  onCopy?: () => void;
  onPaste?: () => void;
  onDelete?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onMoveLeft?: () => void;
  onMoveRight?: () => void;
}

export function useDashboardShortcuts(handlers: DashboardShortcutHandlers, enabled = true): void {
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!enabled) return;

      const { key, ctrlKey, metaKey } = event;
      const modKey = ctrlKey || metaKey;

      // Skip if in input element
      if (isInputElement(event.target)) return;

      // L - Toggle layout lock
      if (key.toLowerCase() === 'l' && !modKey) {
        event.preventDefault();
        handlers.onToggleLock?.();
        return;
      }

      // Ctrl/Cmd + C - Copy
      if (modKey && key.toLowerCase() === 'c') {
        event.preventDefault();
        handlers.onCopy?.();
        return;
      }

      // Ctrl/Cmd + V - Paste
      if (modKey && key.toLowerCase() === 'v') {
        event.preventDefault();
        handlers.onPaste?.();
        return;
      }

      // Delete/Backspace - Delete selected
      if (key === 'Delete' || key === 'Backspace') {
        event.preventDefault();
        handlers.onDelete?.();
        return;
      }

      // Arrow keys - Move selected chart
      if (key === 'ArrowUp') {
        event.preventDefault();
        handlers.onMoveUp?.();
        return;
      }
      if (key === 'ArrowDown') {
        event.preventDefault();
        handlers.onMoveDown?.();
        return;
      }
      if (key === 'ArrowLeft') {
        event.preventDefault();
        handlers.onMoveLeft?.();
        return;
      }
      if (key === 'ArrowRight') {
        event.preventDefault();
        handlers.onMoveRight?.();
        return;
      }
    },
    [enabled, handlers]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
}

export default useKeyboardShortcuts;
