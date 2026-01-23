import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

interface QueryBuilderUIState {
  /** Currently selected source table for query */
  sourceTableId: string | null;

  /** Whether the filter panel is expanded */
  filterPanelExpanded: boolean;

  /** Whether the aggregation panel is expanded */
  aggregationPanelExpanded: boolean;

  /** Whether results preview is visible */
  resultsPreviewVisible: boolean;

  /** Current query name (for saving) */
  queryName: string;

  /** Whether there are unsaved changes */
  isDirty: boolean;
}

interface QueryBuilderUIActions {
  /** Set source table */
  setSourceTable: (id: string | null) => void;

  /** Toggle filter panel */
  toggleFilterPanel: () => void;

  /** Toggle aggregation panel */
  toggleAggregationPanel: () => void;

  /** Toggle results preview */
  toggleResultsPreview: () => void;

  /** Set query name */
  setQueryName: (name: string) => void;

  /** Mark as dirty (unsaved changes) */
  setDirty: (dirty: boolean) => void;

  /** Reset the query builder state */
  reset: () => void;
}

type QueryBuilderStore = QueryBuilderUIState & QueryBuilderUIActions;

const initialState: QueryBuilderUIState = {
  sourceTableId: null,
  filterPanelExpanded: true,
  aggregationPanelExpanded: true,
  resultsPreviewVisible: true,
  queryName: '',
  isDirty: false,
};

/**
 * Query Builder UI Store for query building UI state.
 * Note: Actual query execution should be done via TanStack Query.
 */
export const useQueryBuilderStore = create<QueryBuilderStore>()(
  devtools(
    (set) => ({
      ...initialState,

      setSourceTable: (id) => set({ sourceTableId: id, isDirty: true }, false, 'setSourceTable'),

      toggleFilterPanel: () =>
        set(
          (state) => ({ filterPanelExpanded: !state.filterPanelExpanded }),
          false,
          'toggleFilterPanel'
        ),

      toggleAggregationPanel: () =>
        set(
          (state) => ({ aggregationPanelExpanded: !state.aggregationPanelExpanded }),
          false,
          'toggleAggregationPanel'
        ),

      toggleResultsPreview: () =>
        set(
          (state) => ({ resultsPreviewVisible: !state.resultsPreviewVisible }),
          false,
          'toggleResultsPreview'
        ),

      setQueryName: (name) => set({ queryName: name, isDirty: true }, false, 'setQueryName'),

      setDirty: (dirty) => set({ isDirty: dirty }, false, 'setDirty'),

      reset: () => set(initialState, false, 'reset'),
    }),
    { name: 'QueryBuilderStore' }
  )
);

/**
 * Selectors for optimized component rendering
 */
export const queryBuilderSelectors = {
  sourceTableId: (state: QueryBuilderStore) => state.sourceTableId,
  filterPanelExpanded: (state: QueryBuilderStore) => state.filterPanelExpanded,
  aggregationPanelExpanded: (state: QueryBuilderStore) => state.aggregationPanelExpanded,
  resultsPreviewVisible: (state: QueryBuilderStore) => state.resultsPreviewVisible,
  queryName: (state: QueryBuilderStore) => state.queryName,
  isDirty: (state: QueryBuilderStore) => state.isDirty,
};
