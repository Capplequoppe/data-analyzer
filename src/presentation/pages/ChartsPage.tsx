/**
 * ChartsPage Component
 *
 * Lists all saved charts with options to edit, duplicate, or delete them.
 * Supports sorting, searching, and filtering by chart type.
 */

import {
  ArrowDownAZ,
  ArrowUpAZ,
  BarChart3,
  Calendar,
  Clock,
  Copy,
  Edit2,
  MoreHorizontal,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';

import { createChartId, type ChartId } from '@domain/shared';
import { Chart, ChartType, CHART_TYPE_INFO, getAllChartTypes } from '@domain/visualization';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
} from '@presentation/components/ui';
import {
  useChartsStore,
  chartsSelectors,
  useSavedQueriesStore,
  useDashboardsStore,
  type ChartSortField,
} from '@presentation/stores';

/**
 * Format date for display
 */
function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/**
 * ChartsPage Component
 */
export function ChartsPage(): React.ReactElement {
  const navigate = useNavigate();

  // Charts store
  const {
    loadCharts,
    deleteChart,
    deleteCharts,
    duplicateChart,
    setSearchTerm,
    setFilterByType,
    setSortField,
    toggleSortDirection,
    toggleSelection,
    selectAll,
    clearSelection,
  } = useChartsStore();

  const charts = useChartsStore((state) => state.charts);
  const isLoading = useChartsStore(chartsSelectors.isLoading);
  const error = useChartsStore(chartsSelectors.error);
  const searchTerm = useChartsStore(chartsSelectors.searchTerm);
  const filterByType = useChartsStore(chartsSelectors.filterByType);
  const sortField = useChartsStore(chartsSelectors.sortField);
  const sortDirection = useChartsStore(chartsSelectors.sortDirection);
  const selectedIds = useChartsStore(chartsSelectors.selectedIds);
  const selectedCount = useChartsStore(chartsSelectors.selectedCount);
  const filteredCharts = useChartsStore(chartsSelectors.filteredCharts);

  // Queries store (for showing query names)
  const queries = useSavedQueriesStore((state) => state.queries);
  const loadQueries = useSavedQueriesStore((state) => state.loadQueries);

  // Dashboards store (for chart usage warnings)
  const dashboards = useDashboardsStore((state) => state.dashboards);
  const loadDashboards = useDashboardsStore((state) => state.loadDashboards);

  // Local state for dialogs
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [chartToDelete, setChartToDelete] = useState<Chart | null>(null);
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = useState(false);

  // Load charts, queries, and dashboards on mount
  useEffect(() => {
    loadCharts();
    loadQueries();
    loadDashboards();
  }, [loadCharts, loadQueries, loadDashboards]);

  // Get query name by ID
  const getQueryName = useCallback(
    (queryId: string): string => {
      const query = queries.find((q) => q.id === queryId);
      return query?.name ?? 'Unknown Query';
    },
    [queries]
  );

  // Get dashboards that use a specific chart
  const getDashboardsUsingChart = useCallback(
    (chartId: string): typeof dashboards => {
      return dashboards.filter((dashboard) =>
        dashboard.layout.chartIds.includes(chartId as ChartId)
      );
    },
    [dashboards]
  );

  // State for tracking affected dashboards when deleting
  const [affectedDashboards, setAffectedDashboards] = useState<typeof dashboards>([]);

  // Handlers
  const handleNewChart = useCallback((): void => {
    navigate('/charts/new');
  }, [navigate]);

  const handleEditChart = useCallback(
    (chartId: string): void => {
      navigate(`/charts/${chartId}`);
    },
    [navigate]
  );

  const handleDeleteClick = useCallback(
    (chart: Chart): void => {
      setChartToDelete(chart);
      const affected = getDashboardsUsingChart(chart.id);
      setAffectedDashboards(affected);
      setDeleteDialogOpen(true);
    },
    [getDashboardsUsingChart]
  );

  const handleConfirmDelete = useCallback(async (): Promise<void> => {
    if (!chartToDelete) return;

    try {
      await deleteChart(createChartId(chartToDelete.id));
      toast.success(`Chart "${chartToDelete.name}" deleted`);
    } catch (err) {
      console.error('Failed to delete chart:', err);
      toast.error('Failed to delete chart');
    } finally {
      setDeleteDialogOpen(false);
      setChartToDelete(null);
      setAffectedDashboards([]);
    }
  }, [chartToDelete, deleteChart]);

  const handleDuplicateChart = useCallback(
    async (chart: Chart): Promise<void> => {
      try {
        const duplicated = await duplicateChart(chart);
        toast.success(`Chart duplicated as "${duplicated.name}"`);
      } catch (err) {
        console.error('Failed to duplicate chart:', err);
        toast.error('Failed to duplicate chart');
      }
    },
    [duplicateChart]
  );

  const handleBulkDeleteClick = useCallback((): void => {
    setBulkDeleteDialogOpen(true);
  }, []);

  const handleConfirmBulkDelete = useCallback(async (): Promise<void> => {
    try {
      const ids = [...selectedIds].map((id) => createChartId(id));
      await deleteCharts(ids);
      toast.success(`${ids.length} chart(s) deleted`);
    } catch (err) {
      console.error('Failed to delete charts:', err);
      toast.error('Failed to delete charts');
    } finally {
      setBulkDeleteDialogOpen(false);
    }
  }, [selectedIds, deleteCharts]);

  const handleSelectAllVisible = useCallback((): void => {
    selectAll(filteredCharts.map((c) => c.id));
  }, [selectAll, filteredCharts]);

  // Render loading state
  if (isLoading && charts.length === 0) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-4 w-64 mt-2" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold">Charts</h1>
          <p className="text-muted-foreground">
            {charts.length} chart{charts.length !== 1 ? 's' : ''} saved
          </p>
        </div>
        <Button onClick={handleNewChart}>
          <Plus className="mr-2 h-4 w-4" />
          Create Chart
        </Button>
      </div>

      {/* Search, Filter, and Sort */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search charts..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select
          value={filterByType ?? 'all'}
          onValueChange={(v) => setFilterByType(v === 'all' ? null : (v as ChartType))}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {getAllChartTypes().map((type) => (
              <SelectItem key={type} value={type}>
                {CHART_TYPE_INFO[type].icon} {CHART_TYPE_INFO[type].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sortField} onValueChange={(v) => setSortField(v as ChartSortField)}>
          <SelectTrigger className="w-[150px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="name">Name</SelectItem>
            <SelectItem value="type">Type</SelectItem>
            <SelectItem value="createdAt">Created</SelectItem>
            <SelectItem value="updatedAt">Updated</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" size="icon" onClick={toggleSortDirection}>
          {sortDirection === 'asc' ? (
            <ArrowUpAZ className="h-4 w-4" />
          ) : (
            <ArrowDownAZ className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* Bulk actions */}
      {selectedCount > 0 && (
        <div className="flex items-center gap-4 mb-4 p-3 bg-muted rounded-lg">
          <span className="text-sm">{selectedCount} selected</span>
          <Button variant="outline" size="sm" onClick={clearSelection}>
            Clear
          </Button>
          <Button variant="destructive" size="sm" onClick={handleBulkDeleteClick}>
            <Trash2 className="mr-2 h-4 w-4" />
            Delete Selected
          </Button>
        </div>
      )}

      {/* Error display */}
      {error && (
        <Card className="border-destructive mb-4">
          <CardContent className="pt-4">
            <p className="text-destructive">{error}</p>
          </CardContent>
        </Card>
      )}

      {/* Charts list */}
      {filteredCharts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <BarChart3 className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">
              {searchTerm || filterByType ? 'No charts found' : 'No charts yet'}
            </h3>
            <p className="text-muted-foreground text-center mb-4">
              {searchTerm || filterByType
                ? 'Try adjusting your search or filter criteria'
                : 'Create your first chart to visualize your data'}
            </p>
            {!searchTerm && !filterByType && (
              <Button onClick={handleNewChart}>
                <Plus className="mr-2 h-4 w-4" />
                Create Chart
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {/* Select all */}
          <div className="flex items-center gap-2 px-2">
            <Checkbox
              checked={
                filteredCharts.length > 0 && filteredCharts.every((c) => selectedIds.has(c.id))
              }
              onCheckedChange={(checked) => {
                if (checked) {
                  handleSelectAllVisible();
                } else {
                  clearSelection();
                }
              }}
            />
            <span className="text-sm text-muted-foreground">Select all</span>
          </div>

          {filteredCharts.map((chart) => (
            <Card
              key={chart.id}
              className="hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => handleEditChart(chart.id)}
            >
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      checked={selectedIds.has(chart.id)}
                      onCheckedChange={() => toggleSelection(chart.id)}
                      onClick={(e) => e.stopPropagation()}
                    />
                    <div>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <span>{CHART_TYPE_INFO[chart.type].icon}</span>
                        {chart.name}
                      </CardTitle>
                      <CardDescription className="mt-1">
                        {chart.description || 'No description'}
                      </CardDescription>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleEditChart(chart.id)}>
                        <Edit2 className="mr-2 h-4 w-4" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleDuplicateChart(chart)}>
                        <Copy className="mr-2 h-4 w-4" />
                        Duplicate
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => handleDeleteClick(chart)}
                        className="text-destructive"
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                  <Badge variant="secondary">{CHART_TYPE_INFO[chart.type].label}</Badge>
                  <span className="flex items-center gap-1">
                    <BarChart3 className="h-4 w-4" />
                    <Link
                      to={`/query-builder/${chart.queryId}`}
                      className="hover:underline"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {getQueryName(chart.queryId)}
                    </Link>
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    {formatDate(chart.createdAt)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    Updated {formatDate(chart.updatedAt)}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Delete confirmation dialog */}
      <AlertDialog
        open={deleteDialogOpen}
        onOpenChange={(open) => {
          setDeleteDialogOpen(open);
          if (!open) {
            setAffectedDashboards([]);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Chart</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p>
                  Are you sure you want to delete "{chartToDelete?.name}"? This action cannot be
                  undone.
                </p>
                {affectedDashboards.length > 0 && (
                  <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3">
                    <p className="font-medium text-destructive mb-2">
                      Warning: This chart is used in {affectedDashboards.length} dashboard
                      {affectedDashboards.length !== 1 ? 's' : ''}:
                    </p>
                    <ul className="list-disc list-inside text-sm text-destructive/80">
                      {affectedDashboards.map((dashboard) => (
                        <li key={dashboard.id}>{dashboard.name}</li>
                      ))}
                    </ul>
                    <p className="text-sm text-destructive/80 mt-2">
                      The chart will be removed from these dashboards.
                    </p>
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {affectedDashboards.length > 0 ? 'Delete Anyway' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk delete confirmation dialog */}
      <AlertDialog open={bulkDeleteDialogOpen} onOpenChange={setBulkDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {selectedCount} Charts</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete {selectedCount} chart{selectedCount !== 1 ? 's' : ''}?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmBulkDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete All
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default ChartsPage;
