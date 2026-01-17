import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'data-lens-sidebar-collapsed';

function loadCollapsedState(): boolean {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'true';
  } catch {
    return false;
  }
}

function saveCollapsedState(collapsed: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, String(collapsed));
  } catch {
    // Ignore storage errors
  }
}

export interface UseSidebarStateReturn {
  isCollapsed: boolean;
  toggle: () => void;
  collapse: () => void;
  expand: () => void;
}

export function useSidebarState(): UseSidebarStateReturn {
  const [isCollapsed, setIsCollapsed] = useState(loadCollapsedState);

  // Sync with localStorage
  useEffect(() => {
    saveCollapsedState(isCollapsed);
  }, [isCollapsed]);

  const toggle = useCallback(() => setIsCollapsed((prev) => !prev), []);
  const collapse = useCallback(() => setIsCollapsed(true), []);
  const expand = useCallback(() => setIsCollapsed(false), []);

  return {
    isCollapsed,
    toggle,
    collapse,
    expand,
  };
}
