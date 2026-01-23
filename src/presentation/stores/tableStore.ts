import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

type ViewMode = 'grid' | 'list';

interface TableUIState {
  /** Currently selected table ID */
  selectedTableId: string | null;

  /** IDs of expanded tables (for tree view) */
  expandedTableIds: string[];

  /** View mode for table list */
  viewMode: ViewMode;
}

interface TableUIActions {
  /** Select a table */
  selectTable: (id: string | null) => void;

  /** Toggle table expanded state */
  toggleTableExpanded: (id: string) => void;

  /** Set view mode */
  setViewMode: (mode: ViewMode) => void;

  /** Clear selection */
  clearSelection: () => void;
}

type TableStore = TableUIState & TableUIActions;

/**
 * Table UI Store for table-related UI state.
 * Note: Actual table data should be fetched via TanStack Query.
 */
export const useTableStore = create<TableStore>()(
  devtools(
    persist(
      (set) => ({
        // Initial state
        selectedTableId: null,
        expandedTableIds: [],
        viewMode: 'grid',

        // Actions
        selectTable: (id) => set({ selectedTableId: id }, false, 'selectTable'),

        toggleTableExpanded: (id) =>
          set(
            (state) => {
              const isExpanded = state.expandedTableIds.includes(id);
              return {
                expandedTableIds: isExpanded
                  ? state.expandedTableIds.filter((i) => i !== id)
                  : [...state.expandedTableIds, id],
              };
            },
            false,
            'toggleTableExpanded'
          ),

        setViewMode: (mode) => set({ viewMode: mode }, false, 'setViewMode'),

        clearSelection: () => set({ selectedTableId: null }, false, 'clearSelection'),
      }),
      {
        name: 'data-lens-table-ui-storage',
        partialize: (state) => ({ viewMode: state.viewMode }),
      }
    ),
    { name: 'TableStore' }
  )
);

/**
 * Selectors for optimized component rendering
 */
export const tableSelectors = {
  selectedTableId: (state: TableStore) => state.selectedTableId,
  expandedTableIds: (state: TableStore) => state.expandedTableIds,
  viewMode: (state: TableStore) => state.viewMode,
};
