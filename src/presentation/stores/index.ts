// Zustand stores

export { useUIStore, uiSelectors } from './uiStore';
// Note: RecentItem type is exported from hooks/useRecentItems to avoid conflicts

export { useTableStore, tableSelectors } from './tableStore';

export { useQueryBuilderStore, queryBuilderSelectors } from './queryBuilderStore';

export {
  useSavedQueriesStore,
  savedQueriesSelectors,
  useQueryById,
  type SortField,
  type SortDirection,
} from './savedQueriesStore';

export { useChartBuilderStore, chartBuilderSelectors } from './chartBuilderStore';

export {
  useChartsStore,
  chartsSelectors,
  useChartById,
  useChartCountByQueryId,
  type ChartSortField,
} from './chartsStore';

export { useDashboardStore, dashboardSelectors } from './dashboardStore';

export {
  useDashboardsStore,
  dashboardsSelectors,
  useDashboardById,
  useDashboardCountByChartId,
  type DashboardSortField,
} from './dashboardsStore';

export { useAutoSaveStore, autoSaveSelectors } from './autoSaveStore';
