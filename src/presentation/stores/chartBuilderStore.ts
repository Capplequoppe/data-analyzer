import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

type ChartType = 'line' | 'bar' | 'pie' | 'radar' | 'treemap' | 'scatter' | 'area';

interface ChartBuilderUIState {
  /** Currently selected chart type */
  chartType: ChartType;

  /** Source query ID for the chart */
  sourceQueryId: string | null;

  /** Whether the config panel is expanded */
  configPanelExpanded: boolean;

  /** Whether preview is visible */
  previewVisible: boolean;

  /** Chart title */
  chartTitle: string;

  /** Whether there are unsaved changes */
  isDirty: boolean;
}

interface ChartBuilderUIActions {
  /** Set chart type */
  setChartType: (type: ChartType) => void;

  /** Set source query */
  setSourceQuery: (id: string | null) => void;

  /** Toggle config panel */
  toggleConfigPanel: () => void;

  /** Toggle preview */
  togglePreview: () => void;

  /** Set chart title */
  setChartTitle: (title: string) => void;

  /** Mark as dirty */
  setDirty: (dirty: boolean) => void;

  /** Reset state */
  reset: () => void;
}

type ChartBuilderStore = ChartBuilderUIState & ChartBuilderUIActions;

const initialState: ChartBuilderUIState = {
  chartType: 'bar',
  sourceQueryId: null,
  configPanelExpanded: true,
  previewVisible: true,
  chartTitle: '',
  isDirty: false,
};

/**
 * Chart Builder UI Store for chart building UI state.
 */
export const useChartBuilderStore = create<ChartBuilderStore>()(
  devtools(
    (set) => ({
      ...initialState,

      setChartType: (type) => set({ chartType: type, isDirty: true }, false, 'setChartType'),

      setSourceQuery: (id) => set({ sourceQueryId: id, isDirty: true }, false, 'setSourceQuery'),

      toggleConfigPanel: () =>
        set(
          (state) => ({ configPanelExpanded: !state.configPanelExpanded }),
          false,
          'toggleConfigPanel'
        ),

      togglePreview: () =>
        set((state) => ({ previewVisible: !state.previewVisible }), false, 'togglePreview'),

      setChartTitle: (title) => set({ chartTitle: title, isDirty: true }, false, 'setChartTitle'),

      setDirty: (dirty) => set({ isDirty: dirty }, false, 'setDirty'),

      reset: () => set(initialState, false, 'reset'),
    }),
    { name: 'ChartBuilderStore' }
  )
);

/**
 * Selectors for optimized component rendering
 */
export const chartBuilderSelectors = {
  chartType: (state: ChartBuilderStore) => state.chartType,
  sourceQueryId: (state: ChartBuilderStore) => state.sourceQueryId,
  configPanelExpanded: (state: ChartBuilderStore) => state.configPanelExpanded,
  previewVisible: (state: ChartBuilderStore) => state.previewVisible,
  chartTitle: (state: ChartBuilderStore) => state.chartTitle,
  isDirty: (state: ChartBuilderStore) => state.isDirty,
};
