/**
 * Saved Queries Store
 *
 * Zustand store for managing saved queries with full CRUD operations.
 * Replaces direct repository calls for better state management.
 */

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

import { Query } from '@domain/query';
import { type QueryId } from '@domain/shared';

import { getDuckDBService, getDuckDBQueryRepository } from '@infrastructure/persistence';

// ============================================================================
// Types
// ============================================================================

export type SortField = 'name' | 'createdAt' | 'updatedAt';
export type SortDirection = 'asc' | 'desc';

interface SavedQueriesState {
  /** All saved queries */
  queries: Query[];
  /** Loading state */
  isLoading: boolean;
  /** Error message if any */
  error: string | null;
  /** Search term for filtering */
  searchTerm: string;
  /** Current sort field */
  sortField: SortField;
  /** Sort direction */
  sortDirection: SortDirection;
  /** Selected query IDs for bulk actions */
  selectedIds: Set<string>;
}

interface SavedQueriesActions {
  /** Load all queries from repository */
  loadQueries: () => Promise<void>;
  /** Save a query (create or update) */
  saveQuery: (query: Query) => Promise<void>;
  /** Delete a query by ID */
  deleteQuery: (id: QueryId) => Promise<void>;
  /** Delete multiple queries */
  deleteQueries: (ids: QueryId[]) => Promise<void>;
  /** Duplicate a query */
  duplicateQuery: (query: Query) => Promise<Query>;
  /** Set search term */
  setSearchTerm: (term: string) => void;
  /** Set sort field */
  setSortField: (field: SortField) => void;
  /** Set sort direction */
  setSortDirection: (direction: SortDirection) => void;
  /** Toggle sort direction */
  toggleSortDirection: () => void;
  /** Toggle query selection */
  toggleSelection: (id: string) => void;
  /** Select all visible queries */
  selectAll: (ids: string[]) => void;
  /** Clear all selections */
  clearSelection: () => void;
  /** Clear error */
  clearError: () => void;
}

type SavedQueriesStore = SavedQueriesState & SavedQueriesActions;

// ============================================================================
// Store
// ============================================================================

export const useSavedQueriesStore = create<SavedQueriesStore>()(
  devtools(
    (set) => ({
      // Initial state
      queries: [],
      isLoading: false,
      error: null,
      searchTerm: '',
      sortField: 'updatedAt',
      sortDirection: 'desc',
      selectedIds: new Set<string>(),

      // Actions
      loadQueries: async () => {
        set({ isLoading: true, error: null }, false, 'loadQueries/start');

        try {
          const db = getDuckDBService();
          const queryRepository = getDuckDBQueryRepository(db);
          const queries = await queryRepository.findAll();
          set({ queries, isLoading: false }, false, 'loadQueries/success');
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to load queries';
          set({ error: message, isLoading: false }, false, 'loadQueries/error');
        }
      },

      saveQuery: async (query: Query) => {
        try {
          const db = getDuckDBService();
          const queryRepository = getDuckDBQueryRepository(db);
          await queryRepository.save(query);

          // Update local state
          set(
            (state) => {
              const exists = state.queries.some((q) => q.id === query.id);
              if (exists) {
                return {
                  queries: state.queries.map((q) => (q.id === query.id ? query : q)),
                };
              }
              return { queries: [...state.queries, query] };
            },
            false,
            'saveQuery'
          );
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to save query';
          set({ error: message }, false, 'saveQuery/error');
          throw err;
        }
      },

      deleteQuery: async (id: QueryId) => {
        try {
          const db = getDuckDBService();
          const queryRepository = getDuckDBQueryRepository(db);
          await queryRepository.delete(id);

          set(
            (state) => ({
              queries: state.queries.filter((q) => q.id !== id),
              selectedIds: new Set([...state.selectedIds].filter((sid) => sid !== id)),
            }),
            false,
            'deleteQuery'
          );
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to delete query';
          set({ error: message }, false, 'deleteQuery/error');
          throw err;
        }
      },

      deleteQueries: async (ids: QueryId[]) => {
        try {
          const db = getDuckDBService();
          const queryRepository = getDuckDBQueryRepository(db);

          for (const id of ids) {
            await queryRepository.delete(id);
          }

          const idStrings = new Set(ids as string[]);
          set(
            (state) => ({
              queries: state.queries.filter((q) => !idStrings.has(q.id)),
              selectedIds: new Set(),
            }),
            false,
            'deleteQueries'
          );
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to delete queries';
          set({ error: message }, false, 'deleteQueries/error');
          throw err;
        }
      },

      duplicateQuery: async (query: Query) => {
        const db = getDuckDBService();
        const queryRepository = getDuckDBQueryRepository(db);

        // Generate unique name
        let finalName = `${query.name} (Copy)`;
        let counter = 1;
        while (await queryRepository.existsByName(finalName)) {
          counter++;
          finalName = `${query.name} (Copy ${counter})`;
        }

        // Create duplicated query
        const json = query.toJSON();
        const duplicatedQuery = Query.reconstitute({
          ...json,
          id: crypto.randomUUID(),
          name: finalName,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        await queryRepository.save(duplicatedQuery);

        set((state) => ({ queries: [...state.queries, duplicatedQuery] }), false, 'duplicateQuery');

        return duplicatedQuery;
      },

      setSearchTerm: (term: string) => set({ searchTerm: term }, false, 'setSearchTerm'),

      setSortField: (field: SortField) => set({ sortField: field }, false, 'setSortField'),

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
    { name: 'SavedQueriesStore' }
  )
);

// ============================================================================
// Selectors
// ============================================================================

export const savedQueriesSelectors = {
  queries: (state: SavedQueriesStore) => state.queries,
  isLoading: (state: SavedQueriesStore) => state.isLoading,
  error: (state: SavedQueriesStore) => state.error,
  searchTerm: (state: SavedQueriesStore) => state.searchTerm,
  sortField: (state: SavedQueriesStore) => state.sortField,
  sortDirection: (state: SavedQueriesStore) => state.sortDirection,
  selectedIds: (state: SavedQueriesStore) => state.selectedIds,
  selectedCount: (state: SavedQueriesStore) => state.selectedIds.size,

  /** Get filtered and sorted queries */
  filteredQueries: (state: SavedQueriesStore) => {
    let filtered = state.queries;

    // Filter by search term
    if (state.searchTerm) {
      const term = state.searchTerm.toLowerCase();
      filtered = filtered.filter(
        (q) =>
          q.name.toLowerCase().includes(term) ||
          (q.description && q.description.toLowerCase().includes(term))
      );
    }

    // Sort
    const sorted = [...filtered].sort((a, b) => {
      let comparison = 0;
      switch (state.sortField) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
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
// Helper to get a query by ID
// ============================================================================

export function useQueryById(id: string | undefined): Query | null {
  return useSavedQueriesStore((state) => {
    if (!id) return null;
    return state.queries.find((q) => q.id === id) ?? null;
  });
}
