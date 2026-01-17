import { useCallback, useEffect, useState } from 'react';

export interface RecentItem {
  id: string;
  type: 'table' | 'query' | 'dashboard';
  name: string;
  path: string;
  accessedAt: number;
}

const STORAGE_KEY = 'data-lens-recent-items';
const MAX_ITEMS = 5;

function loadRecentItems(): RecentItem[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored) as RecentItem[];
    }
  } catch {
    // Ignore parse errors
  }
  return [];
}

function saveRecentItems(items: RecentItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

export interface UseRecentItemsReturn {
  recentItems: RecentItem[];
  addRecentItem: (item: Omit<RecentItem, 'accessedAt'>) => void;
  removeRecentItem: (id: string) => void;
  clearRecentItems: () => void;
}

export function useRecentItems(): UseRecentItemsReturn {
  const [recentItems, setRecentItems] = useState<RecentItem[]>(loadRecentItems);

  // Sync with localStorage when items change
  useEffect(() => {
    saveRecentItems(recentItems);
  }, [recentItems]);

  const addRecentItem = useCallback((item: Omit<RecentItem, 'accessedAt'>) => {
    setRecentItems((prev) => {
      // Remove existing item with same id if present
      const filtered = prev.filter((i) => i.id !== item.id);

      // Add new item at the beginning
      const newItem: RecentItem = {
        ...item,
        accessedAt: Date.now(),
      };

      // Keep only MAX_ITEMS
      return [newItem, ...filtered].slice(0, MAX_ITEMS);
    });
  }, []);

  const removeRecentItem = useCallback((id: string) => {
    setRecentItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearRecentItems = useCallback(() => {
    setRecentItems([]);
  }, []);

  return {
    recentItems,
    addRecentItem,
    removeRecentItem,
    clearRecentItems,
  };
}
