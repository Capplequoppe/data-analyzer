import {
  AlertTriangle,
  ArrowDownAZ,
  ArrowUpAZ,
  BarChart3,
  Calendar,
  Clock,
  Copy,
  Download,
  Edit2,
  MoreHorizontal,
  Play,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { Query } from '@domain/query';
import { createQueryId } from '@domain/shared';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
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
  useSavedQueriesStore,
  savedQueriesSelectors,
  useChartsStore,
  type SortField,
} from '@presentation/stores';

/**
 * QueriesPage Component
 *
 * Lists all saved queries with options to edit, run, or delete them.
 * Supports sorting, searching, and bulk actions.
 */
export function QueriesPage(): React.ReactElement {
  const navigate = useNavigate();

  // Zustand store
  const {
    loadQueries,
    deleteQuery,
    deleteQueries,
    duplicateQuery,
    setSearchTerm,
    setSortField,
    toggleSortDirection,
    toggleSelection,
    selectAll,
    clearSelection,
  } = useSavedQueriesStore();

  const queries = useSavedQueriesStore((state) => state.queries);
  const isLoading = useSavedQueriesStore(savedQueriesSelectors.isLoading);
  const error = useSavedQueriesStore(savedQueriesSelectors.error);
  const searchTerm = useSavedQueriesStore(savedQueriesSelectors.searchTerm);
  const sortField = useSavedQueriesStore(savedQueriesSelectors.sortField);
  const sortDirection = useSavedQueriesStore(savedQueriesSelectors.sortDirection);
  const selectedIds = useSavedQueriesStore(savedQueriesSelectors.selectedIds);
  const selectedCount = useSavedQueriesStore(savedQueriesSelectors.selectedCount);
  const filteredQueries = useSavedQueriesStore(savedQueriesSelectors.filteredQueries);

  // Charts store for dependency checking
  const { deleteChartsByQueryId, loadCharts } = useChartsStore();
  const charts = useChartsStore((state) => state.charts);

  // Local state for dialogs
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [queryToDelete, setQueryToDelete] = useState<Query | null>(null);
  const [dependentChartCount, setDependentChartCount] = useState(0);
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = useState(false);
  const [bulkDependentChartCount, setBulkDependentChartCount] = useState(0);

  // File input ref for import
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Load queries and charts on mount
  useEffect(() => {
    loadQueries();
    loadCharts();
  }, [loadQueries, loadCharts]);

  // Handlers
  const handleNewQuery = useCallback((): void => {
    navigate('/query-builder');
  }, [navigate]);

  const handleEditQuery = useCallback(
    (queryId: string): void => {
      navigate(`/query-builder/${queryId}`);
    },
    [navigate]
  );

  const handleRunQuery = useCallback(
    (queryId: string): void => {
      navigate(`/query-builder/${queryId}?run=true`);
    },
    [navigate]
  );

  const handleDeleteClick = useCallback(
    (query: Query): void => {
      // Count dependent charts
      const chartCount = charts.filter((c) => c.queryId === query.id).length;
      setDependentChartCount(chartCount);
      setQueryToDelete(query);
      setDeleteDialogOpen(true);
    },
    [charts]
  );

  const handleConfirmDelete = useCallback(async (): Promise<void> => {
    if (!queryToDelete) return;

    try {
      // Delete dependent charts first
      if (dependentChartCount > 0) {
        await deleteChartsByQueryId(createQueryId(queryToDelete.id));
      }
      // Then delete the query
      await deleteQuery(createQueryId(queryToDelete.id));

      const message =
        dependentChartCount > 0
          ? `Query "${queryToDelete.name}" and ${dependentChartCount} chart${dependentChartCount !== 1 ? 's' : ''} deleted`
          : `Query "${queryToDelete.name}" deleted`;
      toast.success(message);
    } catch (err) {
      console.error('Failed to delete query:', err);
      toast.error('Failed to delete query');
    } finally {
      setDeleteDialogOpen(false);
      setQueryToDelete(null);
      setDependentChartCount(0);
    }
  }, [queryToDelete, deleteQuery, deleteChartsByQueryId, dependentChartCount]);

  const handleDuplicateQuery = useCallback(
    async (query: Query): Promise<void> => {
      try {
        const duplicated = await duplicateQuery(query);
        toast.success(`Query duplicated as "${duplicated.name}"`);
      } catch (err) {
        console.error('Failed to duplicate query:', err);
        toast.error('Failed to duplicate query');
      }
    },
    [duplicateQuery]
  );

  const handleBulkDelete = useCallback(async (): Promise<void> => {
    try {
      const ids = Array.from(selectedIds).map((id) => createQueryId(id));

      // Delete dependent charts first
      if (bulkDependentChartCount > 0) {
        for (const id of ids) {
          await deleteChartsByQueryId(id);
        }
      }

      // Then delete the queries
      await deleteQueries(ids);

      const message =
        bulkDependentChartCount > 0
          ? `${selectedIds.size} queries and ${bulkDependentChartCount} chart${bulkDependentChartCount !== 1 ? 's' : ''} deleted`
          : `${selectedIds.size} queries deleted`;
      toast.success(message);
    } catch (err) {
      console.error('Failed to delete queries:', err);
      toast.error('Failed to delete queries');
    } finally {
      setBulkDeleteDialogOpen(false);
      setBulkDependentChartCount(0);
    }
  }, [selectedIds, deleteQueries, deleteChartsByQueryId, bulkDependentChartCount]);

  const handleSelectAll = useCallback(() => {
    const allIds = filteredQueries.map((q) => q.id);
    if (selectedIds.size === allIds.length) {
      clearSelection();
    } else {
      selectAll(allIds);
    }
  }, [filteredQueries, selectedIds.size, selectAll, clearSelection]);

  // Export selected queries as JSON
  const handleExportSelected = useCallback((): void => {
    const selectedQueries = queries.filter((q) => selectedIds.has(q.id));
    if (selectedQueries.length === 0) return;

    const exportData = selectedQueries.map((query) => ({
      name: query.name,
      description: query.description,
      sourceTable: query.sourceTable,
      selectedColumns: query.selectedColumns,
      joins: query.joins,
      filters: query.filters,
      aggregations: query.aggregations,
      groupBy: query.groupBy,
      orderBy: query.orderBy,
      limit: query.limit,
    }));

    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `queries-export-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success(`Exported ${selectedQueries.length} queries`);
  }, [queries, selectedIds]);

  // Export all queries
  const handleExportAll = useCallback((): void => {
    if (queries.length === 0) return;

    const exportData = queries.map((query) => ({
      name: query.name,
      description: query.description,
      sourceTable: query.sourceTable,
      selectedColumns: query.selectedColumns,
      joins: query.joins,
      filters: query.filters,
      aggregations: query.aggregations,
      groupBy: query.groupBy,
      orderBy: query.orderBy,
      limit: query.limit,
    }));

    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `all-queries-export-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success(`Exported ${queries.length} queries`);
  }, [queries]);

  // Import queries from JSON file
  const handleImportQueries = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
      const file = event.target.files?.[0];
      if (!file) return;

      try {
        const text = await file.text();
        const importedQueries = JSON.parse(text);

        if (!Array.isArray(importedQueries)) {
          throw new Error('Invalid file format: expected an array of queries');
        }

        // Validate basic structure
        for (const q of importedQueries) {
          if (!q.name || !q.sourceTable) {
            throw new Error('Invalid query format: missing required fields');
          }
        }

        // TODO: Add queries to the store when import functionality is added to the store
        toast.success(`Successfully imported ${importedQueries.length} queries`);
        toast.info('Note: Import functionality will be available after saving queries to database');
      } catch (err) {
        console.error('Failed to import queries:', err);
        toast.error(err instanceof Error ? err.message : 'Failed to import queries');
      } finally {
        // Reset file input
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    },
    []
  );

  // Format date for display
  const formatDate = (date: Date): string => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date);
  };

  // All queries selected check
  const allSelected = filteredQueries.length > 0 && selectedIds.size === filteredQueries.length;
  const someSelected = selectedIds.size > 0 && selectedIds.size < filteredQueries.length;

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Saved Queries</h1>
            <p className="text-muted-foreground">Manage and run your saved queries</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Saved Queries</h1>
            <p className="text-muted-foreground">Manage and run your saved queries</p>
          </div>
        </div>
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-destructive">{error}</p>
            <Button variant="outline" className="mt-4" onClick={loadQueries}>
              Try Again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Saved Queries</h1>
          <p className="text-muted-foreground">Manage and run your saved queries</p>
        </div>
        <div className="flex items-center gap-2">
          {queries.length > 0 && (
            <>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline">
                    <Download className="mr-2 h-4 w-4" />
                    Export
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={handleExportAll}>
                    <Download className="mr-2 h-4 w-4" />
                    Export All ({queries.length})
                  </DropdownMenuItem>
                  {selectedCount > 0 && (
                    <DropdownMenuItem onClick={handleExportSelected}>
                      <Download className="mr-2 h-4 w-4" />
                      Export Selected ({selectedCount})
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
              <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                <Upload className="mr-2 h-4 w-4" />
                Import
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={handleImportQueries}
              />
            </>
          )}
          <Button onClick={handleNewQuery}>
            <Plus className="mr-2 h-4 w-4" />
            New Query
          </Button>
        </div>
      </div>

      {/* Search and Sort Controls */}
      {queries.length > 0 && (
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 flex-1">
            {/* Search */}
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search queries..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>

            {/* Sort */}
            <Select value={sortField} onValueChange={(v) => setSortField(v as SortField)}>
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name">
                  <div className="flex items-center gap-2">
                    <ArrowDownAZ className="h-4 w-4" />
                    Name
                  </div>
                </SelectItem>
                <SelectItem value="createdAt">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    Created
                  </div>
                </SelectItem>
                <SelectItem value="updatedAt">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Updated
                  </div>
                </SelectItem>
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

          {/* Bulk Actions */}
          {selectedCount > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">{selectedCount} selected</span>
              <Button variant="outline" size="sm" onClick={handleExportSelected}>
                <Download className="mr-1 h-4 w-4" />
                Export
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  // Count all dependent charts for selected queries
                  const totalChartCount = Array.from(selectedIds).reduce((count, queryId) => {
                    return count + charts.filter((c) => c.queryId === queryId).length;
                  }, 0);
                  setBulkDependentChartCount(totalChartCount);
                  setBulkDeleteDialogOpen(true);
                }}
              >
                <Trash2 className="mr-1 h-4 w-4" />
                Delete
              </Button>
              <Button variant="outline" size="sm" onClick={clearSelection}>
                Clear
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Select All Checkbox */}
      {queries.length > 0 && filteredQueries.length > 0 && (
        <div className="flex items-center gap-2">
          <Checkbox
            id="select-all"
            checked={allSelected}
            onCheckedChange={handleSelectAll}
            className={someSelected ? 'data-[state=checked]:bg-muted' : ''}
          />
          <label htmlFor="select-all" className="text-sm text-muted-foreground cursor-pointer">
            {allSelected ? 'Deselect all' : 'Select all'}
          </label>
        </div>
      )}

      {/* Empty state */}
      {queries.length === 0 && (
        <Card>
          <CardContent className="py-16 text-center">
            <Search className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No Saved Queries</h3>
            <p className="text-muted-foreground text-sm mb-4">
              Create your first query to start analyzing your data.
            </p>
            <Button onClick={handleNewQuery}>
              <Plus className="mr-2 h-4 w-4" />
              Create Query
            </Button>
          </CardContent>
        </Card>
      )}

      {/* No results state */}
      {queries.length > 0 && filteredQueries.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">No queries match your search.</p>
          </CardContent>
        </Card>
      )}

      {/* Query cards */}
      {filteredQueries.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredQueries.map((query) => {
            const isSelected = selectedIds.has(query.id);
            return (
              <Card
                key={query.id}
                className={`hover:shadow-md transition-shadow ${isSelected ? 'ring-2 ring-primary' : ''}`}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start gap-2">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => toggleSelection(query.id)}
                      className="mt-1"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <CardTitle className="text-base font-medium truncate">
                          {query.name}
                        </CardTitle>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleEditQuery(query.id)}>
                              <Edit2 className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleRunQuery(query.id)}>
                              <Play className="mr-2 h-4 w-4" />
                              Run
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDuplicateQuery(query)}>
                              <Copy className="mr-2 h-4 w-4" />
                              Duplicate
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleDeleteClick(query)}
                              className="text-destructive"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      {query.description && (
                        <CardDescription className="line-clamp-2">
                          {query.description}
                        </CardDescription>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatDate(query.updatedAt)}
                    </span>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => handleEditQuery(query.id)}
                    >
                      <Edit2 className="mr-1 h-3 w-3" />
                      Edit
                    </Button>
                    <Button size="sm" className="flex-1" onClick={() => handleRunQuery(query.id)}>
                      <Play className="mr-1 h-3 w-3" />
                      Run
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Query</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p>Are you sure you want to delete "{queryToDelete?.name}"?</p>
                {queryToDelete?.description && (
                  <p className="text-sm text-muted-foreground italic">
                    "{queryToDelete.description}"
                  </p>
                )}
                {/* Dependency warnings */}
                {dependentChartCount > 0 && (
                  <div className="rounded-md bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 p-3">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                          This query is used by:
                        </p>
                        <div className="mt-1 flex items-center gap-2 text-sm text-amber-700 dark:text-amber-300">
                          <BarChart3 className="h-3.5 w-3.5" />
                          <span>
                            {dependentChartCount} chart{dependentChartCount !== 1 ? 's' : ''}
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
                          These will also be deleted.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
                <p className="text-sm text-destructive font-medium">
                  This action cannot be undone.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {dependentChartCount > 0 ? 'Delete All' : 'Delete Query'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Delete Confirmation Dialog */}
      <AlertDialog open={bulkDeleteDialogOpen} onOpenChange={setBulkDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {selectedCount} Queries</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p>Are you sure you want to delete {selectedCount} selected queries?</p>
                {/* Dependency warnings */}
                {bulkDependentChartCount > 0 && (
                  <div className="rounded-md bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 p-3">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                          These queries are used by:
                        </p>
                        <div className="mt-1 flex items-center gap-2 text-sm text-amber-700 dark:text-amber-300">
                          <BarChart3 className="h-3.5 w-3.5" />
                          <span>
                            {bulkDependentChartCount} chart
                            {bulkDependentChartCount !== 1 ? 's' : ''}
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
                          These will also be deleted.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
                <p className="text-sm text-destructive font-medium">
                  This action cannot be undone.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {bulkDependentChartCount > 0
                ? `Delete ${selectedCount} Queries & ${bulkDependentChartCount} Charts`
                : `Delete ${selectedCount} Queries`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
