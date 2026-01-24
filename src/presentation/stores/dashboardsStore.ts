/**
 * Dashboards Store
 *
 * Zustand store for managing saved dashboards with full CRUD operations.
 */

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

import { Dashboard, DashboardLayout, type LayoutPosition } from '@domain/dashboard';
import type { ChartId, DashboardId } from '@domain/shared';

import { getDuckDBService } from '@infrastructure/persistence';
import { getDuckDBDashboardRepository } from '@infrastructure/persistence/DuckDBDashboardRepository';

// ============================================================================
// Types
// ============================================================================

export type DashboardSortField = 'name' | 'chartCount' | 'createdAt' | 'updatedAt';
export type SortDirection = 'asc' | 'desc';

interface DashboardsState {
  /** All saved dashboards */
  dashboards: Dashboard[];
  /** Loading state */
  isLoading: boolean;
  /** Error message if any */
  error: string | null;
  /** Search term for filtering */
  searchTerm: string;
  /** Current sort field */
  sortField: DashboardSortField;
  /** Sort direction */
  sortDirection: SortDirection;
  /** Selected dashboard IDs for bulk actions */
  selectedIds: Set<string>;
}

interface DashboardsActions {
  /** Load all dashboards from repository */
  loadDashboards: () => Promise<void>;
  /** Save a dashboard (create or update) */
  saveDashboard: (dashboard: Dashboard) => Promise<void>;
  /** Delete a dashboard by ID */
  deleteDashboard: (id: DashboardId) => Promise<void>;
  /** Delete multiple dashboards */
  deleteDashboards: (ids: DashboardId[]) => Promise<void>;
  /** Duplicate a dashboard */
  duplicateDashboard: (dashboard: Dashboard) => Promise<Dashboard>;
  /** Get dashboards containing a specific chart */
  getDashboardsWithChart: (chartId: ChartId) => Dashboard[];
  /** Add a chart to a dashboard */
  addChartToDashboard: (
    dashboardId: DashboardId,
    chartId: ChartId,
    position?: Partial<LayoutPosition>
  ) => Promise<void>;
  /** Remove a chart from a dashboard */
  removeChartFromDashboard: (dashboardId: DashboardId, chartId: ChartId) => Promise<void>;
  /** Update dashboard layout */
  updateDashboardLayout: (dashboardId: DashboardId, layout: DashboardLayout) => Promise<void>;
  /** Remove a chart from all dashboards (when chart is deleted) */
  removeChartFromAllDashboards: (chartId: ChartId) => Promise<number>;
  /** Set search term */
  setSearchTerm: (term: string) => void;
  /** Set sort field */
  setSortField: (field: DashboardSortField) => void;
  /** Set sort direction */
  setSortDirection: (direction: SortDirection) => void;
  /** Toggle sort direction */
  toggleSortDirection: () => void;
  /** Toggle dashboard selection */
  toggleSelection: (id: string) => void;
  /** Select all visible dashboards */
  selectAll: (ids: string[]) => void;
  /** Clear all selections */
  clearSelection: () => void;
  /** Clear error */
  clearError: () => void;
}

type DashboardsStore = DashboardsState & DashboardsActions;

// ============================================================================
// Store
// ============================================================================

export const useDashboardsStore = create<DashboardsStore>()(
  devtools(
    (set, get) => ({
      // Initial state
      dashboards: [],
      isLoading: false,
      error: null,
      searchTerm: '',
      sortField: 'updatedAt',
      sortDirection: 'desc',
      selectedIds: new Set<string>(),

      // Actions
      loadDashboards: async () => {
        set({ isLoading: true, error: null }, false, 'loadDashboards/start');

        try {
          const db = getDuckDBService();
          const dashboardRepository = getDuckDBDashboardRepository(db);
          const dashboards = await dashboardRepository.findAll();
          set({ dashboards, isLoading: false }, false, 'loadDashboards/success');
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to load dashboards';
          set({ error: message, isLoading: false }, false, 'loadDashboards/error');
        }
      },

      saveDashboard: async (dashboard: Dashboard) => {
        try {
          const db = getDuckDBService();
          const dashboardRepository = getDuckDBDashboardRepository(db);
          await dashboardRepository.save(dashboard);

          // Update local state
          set(
            (state) => {
              const exists = state.dashboards.some((d) => d.id === dashboard.id);
              if (exists) {
                return {
                  dashboards: state.dashboards.map((d) => (d.id === dashboard.id ? dashboard : d)),
                };
              }
              return { dashboards: [...state.dashboards, dashboard] };
            },
            false,
            'saveDashboard'
          );
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to save dashboard';
          set({ error: message }, false, 'saveDashboard/error');
          throw err;
        }
      },

      deleteDashboard: async (id: DashboardId) => {
        try {
          const db = getDuckDBService();
          const dashboardRepository = getDuckDBDashboardRepository(db);
          await dashboardRepository.delete(id);

          set(
            (state) => ({
              dashboards: state.dashboards.filter((d) => d.id !== id),
              selectedIds: new Set([...state.selectedIds].filter((sid) => sid !== id)),
            }),
            false,
            'deleteDashboard'
          );
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to delete dashboard';
          set({ error: message }, false, 'deleteDashboard/error');
          throw err;
        }
      },

      deleteDashboards: async (ids: DashboardId[]) => {
        try {
          const db = getDuckDBService();
          const dashboardRepository = getDuckDBDashboardRepository(db);

          for (const id of ids) {
            await dashboardRepository.delete(id);
          }

          const idStrings = new Set(ids as string[]);
          set(
            (state) => ({
              dashboards: state.dashboards.filter((d) => !idStrings.has(d.id)),
              selectedIds: new Set(),
            }),
            false,
            'deleteDashboards'
          );
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to delete dashboards';
          set({ error: message }, false, 'deleteDashboards/error');
          throw err;
        }
      },

      duplicateDashboard: async (dashboard: Dashboard) => {
        const db = getDuckDBService();
        const dashboardRepository = getDuckDBDashboardRepository(db);

        // Create duplicated dashboard with new name
        const duplicatedDashboard = dashboard.duplicate(`${dashboard.name} (Copy)`);

        await dashboardRepository.save(duplicatedDashboard);

        set(
          (state) => ({ dashboards: [...state.dashboards, duplicatedDashboard] }),
          false,
          'duplicateDashboard'
        );

        return duplicatedDashboard;
      },

      getDashboardsWithChart: (chartId: ChartId) => {
        const state = get();
        return state.dashboards.filter((d) => d.hasChart(chartId));
      },

      addChartToDashboard: async (
        dashboardId: DashboardId,
        chartId: ChartId,
        position?: Partial<LayoutPosition>
      ) => {
        const state = get();
        const dashboard = state.dashboards.find((d) => d.id === dashboardId);

        if (!dashboard) {
          throw new Error(`Dashboard not found: ${dashboardId}`);
        }

        dashboard.addChart(chartId, position);

        const db = getDuckDBService();
        const dashboardRepository = getDuckDBDashboardRepository(db);
        await dashboardRepository.save(dashboard);

        set(
          (state) => ({
            dashboards: state.dashboards.map((d) => (d.id === dashboardId ? dashboard : d)),
          }),
          false,
          'addChartToDashboard'
        );
      },

      removeChartFromDashboard: async (dashboardId: DashboardId, chartId: ChartId) => {
        const state = get();
        const dashboard = state.dashboards.find((d) => d.id === dashboardId);

        if (!dashboard) {
          throw new Error(`Dashboard not found: ${dashboardId}`);
        }

        dashboard.removeChart(chartId);

        const db = getDuckDBService();
        const dashboardRepository = getDuckDBDashboardRepository(db);
        await dashboardRepository.save(dashboard);

        set(
          (state) => ({
            dashboards: state.dashboards.map((d) => (d.id === dashboardId ? dashboard : d)),
          }),
          false,
          'removeChartFromDashboard'
        );
      },

      updateDashboardLayout: async (dashboardId: DashboardId, layout: DashboardLayout) => {
        const state = get();
        const dashboard = state.dashboards.find((d) => d.id === dashboardId);

        if (!dashboard) {
          throw new Error(`Dashboard not found: ${dashboardId}`);
        }

        dashboard.setLayout(layout);

        const db = getDuckDBService();
        const dashboardRepository = getDuckDBDashboardRepository(db);
        await dashboardRepository.save(dashboard);

        set(
          (state) => ({
            dashboards: state.dashboards.map((d) => (d.id === dashboardId ? dashboard : d)),
          }),
          false,
          'updateDashboardLayout'
        );
      },

      removeChartFromAllDashboards: async (chartId: ChartId) => {
        const db = getDuckDBService();
        const dashboardRepository = getDuckDBDashboardRepository(db);
        const count = await dashboardRepository.removeChartFromAll(chartId);

        // Reload dashboards to get updated state
        await get().loadDashboards();

        return count;
      },

      setSearchTerm: (term: string) => set({ searchTerm: term }, false, 'setSearchTerm'),

      setSortField: (field: DashboardSortField) => set({ sortField: field }, false, 'setSortField'),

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
    { name: 'DashboardsStore' }
  )
);

// ============================================================================
// Selectors
// ============================================================================

export const dashboardsSelectors = {
  dashboards: (state: DashboardsStore) => state.dashboards,
  isLoading: (state: DashboardsStore) => state.isLoading,
  error: (state: DashboardsStore) => state.error,
  searchTerm: (state: DashboardsStore) => state.searchTerm,
  sortField: (state: DashboardsStore) => state.sortField,
  sortDirection: (state: DashboardsStore) => state.sortDirection,
  selectedIds: (state: DashboardsStore) => state.selectedIds,
  selectedCount: (state: DashboardsStore) => state.selectedIds.size,

  /** Get filtered and sorted dashboards */
  filteredDashboards: (state: DashboardsStore) => {
    let filtered = state.dashboards;

    // Filter by search term
    if (state.searchTerm) {
      const term = state.searchTerm.toLowerCase();
      filtered = filtered.filter(
        (d) =>
          d.name.toLowerCase().includes(term) ||
          (d.description && d.description.toLowerCase().includes(term))
      );
    }

    // Sort
    const sorted = [...filtered].sort((a, b) => {
      let comparison = 0;
      switch (state.sortField) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'chartCount':
          comparison = a.chartCount - b.chartCount;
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
// Helper to get a dashboard by ID
// ============================================================================

export function useDashboardById(id: string | undefined): Dashboard | null {
  return useDashboardsStore((state) => {
    if (!id) return null;
    return state.dashboards.find((d) => d.id === id) ?? null;
  });
}

// ============================================================================
// Helper to count dashboards using a chart
// ============================================================================

export function useDashboardCountByChartId(chartId: string): number {
  return useDashboardsStore((state) => {
    return state.dashboards.filter((d) => d.hasChart(chartId as ChartId)).length;
  });
}
