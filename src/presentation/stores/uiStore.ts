import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

import type { Theme } from '@presentation/hooks';

export interface RecentItem {
  type: 'table' | 'query' | 'dashboard' | 'chart';
  id: string;
  name: string;
  accessedAt: number;
}

interface UIState {
  // Sidebar
  sidebarCollapsed: boolean;

  // Command palette
  commandPaletteOpen: boolean;

  // Theme
  theme: Theme;

  // Recent items
  recentItems: RecentItem[];

  // Mobile nav
  mobileNavOpen: boolean;
}

interface UIActions {
  // Sidebar
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;

  // Command palette
  setCommandPaletteOpen: (open: boolean) => void;
  openCommandPalette: () => void;
  closeCommandPalette: () => void;

  // Theme
  setTheme: (theme: Theme) => void;

  // Recent items
  addRecentItem: (item: Omit<RecentItem, 'accessedAt'>) => void;
  clearRecentItems: () => void;

  // Mobile nav
  setMobileNavOpen: (open: boolean) => void;
  toggleMobileNav: () => void;
}

type UIStore = UIState & UIActions;

const MAX_RECENT_ITEMS = 5;

/**
 * UI Store for cross-cutting UI state.
 * Uses Zustand with devtools for debugging and persist for localStorage.
 *
 * Note: This store is for UI state only. Data fetching should use TanStack Query.
 */
export const useUIStore = create<UIStore>()(
  devtools(
    persist(
      (set) => ({
        // Initial state
        sidebarCollapsed: false,
        commandPaletteOpen: false,
        theme: 'system',
        recentItems: [],
        mobileNavOpen: false,

        // Sidebar actions
        toggleSidebar: () =>
          set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed }), false, 'toggleSidebar'),

        setSidebarCollapsed: (collapsed) =>
          set({ sidebarCollapsed: collapsed }, false, 'setSidebarCollapsed'),

        // Command palette actions
        setCommandPaletteOpen: (open) =>
          set({ commandPaletteOpen: open }, false, 'setCommandPaletteOpen'),

        openCommandPalette: () => set({ commandPaletteOpen: true }, false, 'openCommandPalette'),

        closeCommandPalette: () => set({ commandPaletteOpen: false }, false, 'closeCommandPalette'),

        // Theme actions
        setTheme: (theme) => set({ theme }, false, 'setTheme'),

        // Recent items actions
        addRecentItem: (item) =>
          set(
            (state) => {
              // Remove existing item with same id if present
              const filtered = state.recentItems.filter(
                (i) => !(i.id === item.id && i.type === item.type)
              );

              // Add new item at the beginning
              const newItem: RecentItem = {
                ...item,
                accessedAt: Date.now(),
              };

              // Keep only the most recent items
              const updated = [newItem, ...filtered].slice(0, MAX_RECENT_ITEMS);

              return { recentItems: updated };
            },
            false,
            'addRecentItem'
          ),

        clearRecentItems: () => set({ recentItems: [] }, false, 'clearRecentItems'),

        // Mobile nav actions
        setMobileNavOpen: (open) => set({ mobileNavOpen: open }, false, 'setMobileNavOpen'),

        toggleMobileNav: () =>
          set((state) => ({ mobileNavOpen: !state.mobileNavOpen }), false, 'toggleMobileNav'),
      }),
      {
        name: 'data-lens-ui-storage',
        // Only persist these fields
        partialize: (state) => ({
          sidebarCollapsed: state.sidebarCollapsed,
          theme: state.theme,
          recentItems: state.recentItems,
        }),
      }
    ),
    { name: 'UIStore' }
  )
);

/**
 * Selectors for optimized component rendering.
 * Use these instead of selecting the entire state.
 */
export const uiSelectors = {
  sidebarCollapsed: (state: UIStore) => state.sidebarCollapsed,
  commandPaletteOpen: (state: UIStore) => state.commandPaletteOpen,
  theme: (state: UIStore) => state.theme,
  recentItems: (state: UIStore) => state.recentItems,
  mobileNavOpen: (state: UIStore) => state.mobileNavOpen,
};
