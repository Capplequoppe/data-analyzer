/**
 * Charts Store
 *
 * Zustand store for managing saved charts with full CRUD operations.
 */

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

import { type ChartId, type QueryId } from '@domain/shared';
import { Chart, ChartType } from '@domain/visualization';

import { getDuckDBService } from '@infrastructure/persistence';
import { getDuckDBChartRepository } from '@infrastructure/persistence/DuckDBChartRepository';

// ============================================================================
// Types
// ============================================================================

export type ChartSortField = 'name' | 'type' | 'createdAt' | 'updatedAt';
export type SortDirection = 'asc' | 'desc';

interface ChartsState {
  /** All saved charts */
  charts: Chart[];
  /** Loading state */
  isLoading: boolean;
  /** Error message if any */
  error: string | null;
  /** Search term for filtering */
  searchTerm: string;
  /** Filter by chart type */
  filterByType: ChartType | null;
  /** Current sort field */
  sortField: ChartSortField;
  /** Sort direction */
  sortDirection: SortDirection;
  /** Selected chart IDs for bulk actions */
  selectedIds: Set<string>;
}

interface ChartsActions {
  /** Load all charts from repository */
  loadCharts: () => Promise<void>;
  /** Save a chart (create or update) */
  saveChart: (chart: Chart) => Promise<void>;
  /** Delete a chart by ID */
  deleteChart: (id: ChartId) => Promise<void>;
  /** Delete multiple charts */
  deleteCharts: (ids: ChartId[]) => Promise<void>;
  /** Delete charts by query ID (when query is deleted) */
  deleteChartsByQueryId: (queryId: QueryId) => Promise<number>;
  /** Duplicate a chart */
  duplicateChart: (chart: Chart) => Promise<Chart>;
  /** Get charts using a specific query */
  getChartsByQueryId: (queryId: QueryId) => Chart[];
  /** Set search term */
  setSearchTerm: (term: string) => void;
  /** Set chart type filter */
  setFilterByType: (type: ChartType | null) => void;
  /** Set sort field */
  setSortField: (field: ChartSortField) => void;
  /** Set sort direction */
  setSortDirection: (direction: SortDirection) => void;
  /** Toggle sort direction */
  toggleSortDirection: () => void;
  /** Toggle chart selection */
  toggleSelection: (id: string) => void;
  /** Select all visible charts */
  selectAll: (ids: string[]) => void;
  /** Clear all selections */
  clearSelection: () => void;
  /** Clear error */
  clearError: () => void;
}

type ChartsStore = ChartsState & ChartsActions;

// ============================================================================
// Store
// ============================================================================

export const useChartsStore = create<ChartsStore>()(
  devtools(
    (set, get) => ({
      // Initial state
      charts: [],
      isLoading: false,
      error: null,
      searchTerm: '',
      filterByType: null,
      sortField: 'updatedAt',
      sortDirection: 'desc',
      selectedIds: new Set<string>(),

      // Actions
      loadCharts: async () => {
        set({ isLoading: true, error: null }, false, 'loadCharts/start');

        try {
          const db = getDuckDBService();
          const chartRepository = getDuckDBChartRepository(db);
          const charts = await chartRepository.findAll();
          set({ charts, isLoading: false }, false, 'loadCharts/success');
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to load charts';
          set({ error: message, isLoading: false }, false, 'loadCharts/error');
        }
      },

      saveChart: async (chart: Chart) => {
        try {
          const db = getDuckDBService();
          const chartRepository = getDuckDBChartRepository(db);
          await chartRepository.save(chart);

          // Update local state
          set(
            (state) => {
              const exists = state.charts.some((c) => c.id === chart.id);
              if (exists) {
                return {
                  charts: state.charts.map((c) => (c.id === chart.id ? chart : c)),
                };
              }
              return { charts: [...state.charts, chart] };
            },
            false,
            'saveChart'
          );
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to save chart';
          set({ error: message }, false, 'saveChart/error');
          throw err;
        }
      },

      deleteChart: async (id: ChartId) => {
        try {
          const db = getDuckDBService();
          const chartRepository = getDuckDBChartRepository(db);
          await chartRepository.delete(id);

          set(
            (state) => ({
              charts: state.charts.filter((c) => c.id !== id),
              selectedIds: new Set([...state.selectedIds].filter((sid) => sid !== id)),
            }),
            false,
            'deleteChart'
          );
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to delete chart';
          set({ error: message }, false, 'deleteChart/error');
          throw err;
        }
      },

      deleteCharts: async (ids: ChartId[]) => {
        try {
          const db = getDuckDBService();
          const chartRepository = getDuckDBChartRepository(db);

          for (const id of ids) {
            await chartRepository.delete(id);
          }

          const idStrings = new Set(ids as string[]);
          set(
            (state) => ({
              charts: state.charts.filter((c) => !idStrings.has(c.id)),
              selectedIds: new Set(),
            }),
            false,
            'deleteCharts'
          );
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to delete charts';
          set({ error: message }, false, 'deleteCharts/error');
          throw err;
        }
      },

      deleteChartsByQueryId: async (queryId: QueryId) => {
        try {
          const db = getDuckDBService();
          const chartRepository = getDuckDBChartRepository(db);
          const count = await chartRepository.deleteByQueryId(queryId);

          set(
            (state) => ({
              charts: state.charts.filter((c) => c.queryId !== queryId),
            }),
            false,
            'deleteChartsByQueryId'
          );

          return count;
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to delete charts by query';
          set({ error: message }, false, 'deleteChartsByQueryId/error');
          throw err;
        }
      },

      duplicateChart: async (chart: Chart) => {
        const db = getDuckDBService();
        const chartRepository = getDuckDBChartRepository(db);

        // Create duplicated chart with new name
        const duplicatedChart = chart.duplicate(`${chart.name} (Copy)`);

        await chartRepository.save(duplicatedChart);

        set((state) => ({ charts: [...state.charts, duplicatedChart] }), false, 'duplicateChart');

        return duplicatedChart;
      },

      getChartsByQueryId: (queryId: QueryId) => {
        const state = get();
        return state.charts.filter((c) => c.queryId === queryId);
      },

      setSearchTerm: (term: string) => set({ searchTerm: term }, false, 'setSearchTerm'),

      setFilterByType: (type: ChartType | null) =>
        set({ filterByType: type }, false, 'setFilterByType'),

      setSortField: (field: ChartSortField) => set({ sortField: field }, false, 'setSortField'),

      setSortDirection: (direction: SortDirection) =>
        set({ sortDirection: direction }, false, 'setSortDirection'),

      toggleSortDirection: () =>
        set(
          (state) => ({
            sortDirection: state.sortDirection === 'asc' ? 'desc' : 'asc',
          }),
          false,
          'toggleSortDirection'
        ),

      toggleSelection: (id: string) =>
        set(
          (state) => {
            const newSelected = new Set(state.selectedIds);
            if (newSelected.has(id)) {
              newSelected.delete(id);
            } else {
              newSelected.add(id);
            }
            return { selectedIds: newSelected };
          },
          false,
          'toggleSelection'
        ),

      selectAll: (ids: string[]) => set({ selectedIds: new Set(ids) }, false, 'selectAll'),

      clearSelection: () => set({ selectedIds: new Set() }, false, 'clearSelection'),

      clearError: () => set({ error: null }, false, 'clearError'),
    }),
    { name: 'ChartsStore' }
  )
);

// ============================================================================
// Selectors
// ============================================================================

export const chartsSelectors = {
  charts: (state: ChartsStore) => state.charts,
  isLoading: (state: ChartsStore) => state.isLoading,
  error: (state: ChartsStore) => state.error,
  searchTerm: (state: ChartsStore) => state.searchTerm,
  filterByType: (state: ChartsStore) => state.filterByType,
  sortField: (state: ChartsStore) => state.sortField,
  sortDirection: (state: ChartsStore) => state.sortDirection,
  selectedIds: (state: ChartsStore) => state.selectedIds,
  selectedCount: (state: ChartsStore) => state.selectedIds.size,

  /** Get filtered and sorted charts */
  filteredCharts: (state: ChartsStore) => {
    let filtered = state.charts;

    // Filter by search term
    if (state.searchTerm) {
      const term = state.searchTerm.toLowerCase();
      filtered = filtered.filter(
        (c) =>
          c.name.toLowerCase().includes(term) ||
          (c.description && c.description.toLowerCase().includes(term))
      );
    }

    // Filter by chart type
    if (state.filterByType) {
      filtered = filtered.filter((c) => c.type === state.filterByType);
    }

    // Sort
    const sorted = [...filtered].sort((a, b) => {
      let comparison = 0;
      switch (state.sortField) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'type':
          comparison = a.type.localeCompare(b.type);
          break;
        case 'createdAt':
          comparison = a.createdAt.getTime() - b.createdAt.getTime();
          break;
        case 'updatedAt':
          comparison = a.updatedAt.getTime() - b.updatedAt.getTime();
          break;
      }
      return state.sortDirection === 'asc' ? comparison : -comparison;
    });

    return sorted;
  },
};

// ============================================================================
// Helper to get a chart by ID
// ============================================================================

export function useChartById(id: string | undefined): Chart | null {
  return useChartsStore((state) => {
    if (!id) return null;
    return state.charts.find((c) => c.id === id) ?? null;
  });
}

// ============================================================================
// Helper to count charts by query ID
// ============================================================================

export function useChartCountByQueryId(queryId: string): number {
  return useChartsStore((state) => {
    return state.charts.filter((c) => c.queryId === queryId).length;
  });
}
