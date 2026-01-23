import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

interface DashboardUIState {
  /** Currently selected dashboard ID */
  selectedDashboardId: string | null;

  /** Whether in edit mode */
  isEditMode: boolean;

  /** Currently selected widget ID (for editing) */
  selectedWidgetId: string | null;

  /** Whether the widget palette is open */
  widgetPaletteOpen: boolean;

  /** Dashboard title (when creating/editing) */
  dashboardTitle: string;

  /** Whether there are unsaved changes */
  isDirty: boolean;
}

interface DashboardUIActions {
  /** Select a dashboard */
  selectDashboard: (id: string | null) => void;

  /** Toggle edit mode */
  toggleEditMode: () => void;

  /** Set edit mode */
  setEditMode: (editing: boolean) => void;

  /** Select a widget */
  selectWidget: (id: string | null) => void;

  /** Toggle widget palette */
  toggleWidgetPalette: () => void;

  /** Set dashboard title */
  setDashboardTitle: (title: string) => void;

  /** Mark as dirty */
  setDirty: (dirty: boolean) => void;

  /** Reset state */
  reset: () => void;
}

type DashboardStore = DashboardUIState & DashboardUIActions;

const initialState: DashboardUIState = {
  selectedDashboardId: null,
  isEditMode: false,
  selectedWidgetId: null,
  widgetPaletteOpen: false,
  dashboardTitle: '',
  isDirty: false,
};

/**
 * Dashboard UI Store for dashboard-related UI state.
 */
export const useDashboardStore = create<DashboardStore>()(
  devtools(
    (set) => ({
      ...initialState,

      selectDashboard: (id) =>
        set({ selectedDashboardId: id, isEditMode: false }, false, 'selectDashboard'),

      toggleEditMode: () =>
        set((state) => ({ isEditMode: !state.isEditMode }), false, 'toggleEditMode'),

      setEditMode: (editing) => set({ isEditMode: editing }, false, 'setEditMode'),

      selectWidget: (id) => set({ selectedWidgetId: id }, false, 'selectWidget'),

      toggleWidgetPalette: () =>
        set(
          (state) => ({ widgetPaletteOpen: !state.widgetPaletteOpen }),
          false,
          'toggleWidgetPalette'
        ),

      setDashboardTitle: (title) =>
        set({ dashboardTitle: title, isDirty: true }, false, 'setDashboardTitle'),

      setDirty: (dirty) => set({ isDirty: dirty }, false, 'setDirty'),

      reset: () => set(initialState, false, 'reset'),
    }),
    { name: 'DashboardStore' }
  )
);

/**
 * Selectors for optimized component rendering
 */
export const dashboardSelectors = {
  selectedDashboardId: (state: DashboardStore) => state.selectedDashboardId,
  isEditMode: (state: DashboardStore) => state.isEditMode,
  selectedWidgetId: (state: DashboardStore) => state.selectedWidgetId,
  widgetPaletteOpen: (state: DashboardStore) => state.widgetPaletteOpen,
  dashboardTitle: (state: DashboardStore) => state.dashboardTitle,
  isDirty: (state: DashboardStore) => state.isDirty,
};
