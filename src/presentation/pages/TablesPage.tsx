/**
 * TablesPage Component
 *
 * Lists all imported tables with options to view, edit schema, or delete.
 * Supports sorting, searching, and view mode toggle.
 */

import {
  ArrowDownAZ,
  ArrowUpAZ,
  Calendar,
  Clock,
  Columns,
  Edit2,
  ExternalLink,
  LayoutGrid,
  List,
  MoreHorizontal,
  Search,
  Table2,
  Trash2,
  Upload,
} from 'lucide-react';
import * as React from 'react';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

import type { Table } from '@domain/data-management/entities';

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
  CardFooter,
  CardHeader,
  CardTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@presentation/components/ui';
import {
  NoTablesEmptyState,
  NoSearchResultsEmptyState,
} from '@presentation/components/ui/empty-state';
import { CardSkeleton } from '@presentation/components/ui/skeletons';
import { useDatabaseContext } from '@presentation/providers/DatabaseProvider';
import { useTableStore, tableSelectors } from '@presentation/stores';

type SortField = 'name' | 'createdAt' | 'updatedAt' | 'columnCount';
type SortDirection = 'asc' | 'desc';

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function TablesPage(): React.ReactElement {
  const { tableRepository, isReady, isInitializing, error: dbError } = useDatabaseContext();

  // UI state from store
  const viewMode = useTableStore(tableSelectors.viewMode);
  const { setViewMode } = useTableStore();

  // Local state
  const [tables, setTables] = useState<Table[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<SortField>('updatedAt');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [tableToDelete, setTableToDelete] = useState<Table | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Load tables
  const loadTables = useCallback(async () => {
    if (!tableRepository || !isReady) return;

    setIsLoading(true);
    setError(null);

    try {
      const allTables = await tableRepository.findAll();
      setTables(allTables);
    } catch (err) {
      console.error('Failed to load tables:', err);
      setError(err instanceof Error ? err.message : 'Failed to load tables');
    } finally {
      setIsLoading(false);
    }
  }, [tableRepository, isReady]);

  useEffect(() => {
    loadTables();
  }, [loadTables]);

  // Filter and sort tables
  const filteredTables = useMemo(() => {
    let result = [...tables];

    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(
        (table) =>
          table.name.value.toLowerCase().includes(term) ||
          (table.description?.toLowerCase().includes(term) ?? false)
      );
    }

    // Sort
    result.sort((a, b) => {
      let comparison = 0;

      switch (sortField) {
        case 'name':
          comparison = a.name.value.localeCompare(b.name.value);
          break;
        case 'createdAt':
          comparison = a.createdAt.getTime() - b.createdAt.getTime();
          break;
        case 'updatedAt':
          comparison = a.updatedAt.getTime() - b.updatedAt.getTime();
          break;
        case 'columnCount':
          comparison = a.columnCount - b.columnCount;
          break;
      }

      return sortDirection === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [tables, searchTerm, sortField, sortDirection]);

  // Toggle sort direction
  const toggleSortDirection = useCallback(() => {
    setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
  }, []);

  // Delete handler
  const handleDeleteClick = useCallback((table: Table) => {
    setTableToDelete(table);
    setDeleteDialogOpen(true);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!tableToDelete || !tableRepository) return;

    setIsDeleting(true);

    try {
      await tableRepository.delete(tableToDelete.id);
      toast.success(`Table "${tableToDelete.name.value}" deleted`);
      setTables((prev) => prev.filter((t) => t.id !== tableToDelete.id));
    } catch (err) {
      console.error('Failed to delete table:', err);
      toast.error(err instanceof Error ? err.message : 'Failed to delete table');
    } finally {
      setIsDeleting(false);
      setDeleteDialogOpen(false);
      setTableToDelete(null);
    }
  }, [tableToDelete, tableRepository]);

  const handleImportClick = useCallback(() => {
    // Navigate to tables page with import dialog open
    // The import functionality is in the header
    toast.info('Use the Import button in the header to import data');
  }, []);

  // Loading state
  if (isInitializing || (isLoading && tables.length === 0)) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Tables</h1>
            <p className="text-muted-foreground">Manage your imported data tables</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  // Error state
  if (dbError || error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Tables</h1>
            <p className="text-muted-foreground">Manage your imported data tables</p>
          </div>
        </div>
        <Card className="border-destructive">
          <CardContent className="py-12 text-center">
            <p className="text-destructive">{dbError?.message || error}</p>
            <Button variant="outline" className="mt-4" onClick={loadTables}>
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
          <h1 className="text-3xl font-bold tracking-tight">Tables</h1>
          <p className="text-muted-foreground">
            {tables.length} table{tables.length !== 1 ? 's' : ''} imported
          </p>
        </div>
        <Button onClick={handleImportClick}>
          <Upload className="mr-2 h-4 w-4" />
          Import Data
        </Button>
      </div>

      {/* Search and Sort Controls */}
      {tables.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search tables..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex gap-2">
            <Select value={sortField} onValueChange={(v) => setSortField(v as SortField)}>
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name">Name</SelectItem>
                <SelectItem value="createdAt">Created</SelectItem>
                <SelectItem value="updatedAt">Updated</SelectItem>
                <SelectItem value="columnCount">Columns</SelectItem>
              </SelectContent>
            </Select>

            <Button variant="outline" size="icon" onClick={toggleSortDirection}>
              {sortDirection === 'asc' ? (
                <ArrowUpAZ className="h-4 w-4" />
              ) : (
                <ArrowDownAZ className="h-4 w-4" />
              )}
            </Button>

            {/* View mode toggle */}
            <div className="flex items-center border rounded-md">
              <Button
                variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                size="icon"
                className="rounded-r-none"
                onClick={() => setViewMode('grid')}
                title="Grid view"
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                size="icon"
                className="rounded-l-none"
                onClick={() => setViewMode('list')}
                title="List view"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Empty state - No tables */}
      {tables.length === 0 && (
        <Card>
          <CardContent className="py-0">
            <NoTablesEmptyState onAction={handleImportClick} />
          </CardContent>
        </Card>
      )}

      {/* Empty state - No search results */}
      {tables.length > 0 && filteredTables.length === 0 && searchTerm && (
        <Card>
          <CardContent className="py-0">
            <NoSearchResultsEmptyState searchTerm={searchTerm} onAction={() => setSearchTerm('')} />
          </CardContent>
        </Card>
      )}

      {/* Table list - Grid view */}
      {filteredTables.length > 0 && viewMode === 'grid' && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredTables.map((table) => (
            <Card key={table.id} className="group hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                      <Table2 className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-base">
                        <Link to={`/tables/${table.id}`} className="hover:underline">
                          {table.name.value}
                        </Link>
                      </CardTitle>
                      {table.description && (
                        <CardDescription className="line-clamp-1 mt-0.5">
                          {table.description}
                        </CardDescription>
                      )}
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link to={`/tables/${table.id}`}>
                          <ExternalLink className="h-4 w-4 mr-2" />
                          View Data
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to={`/tables/${table.id}/schema`}>
                          <Edit2 className="h-4 w-4 mr-2" />
                          Edit Schema
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => handleDeleteClick(table)}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete Table
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent className="pb-3">
                <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                  <Badge variant="secondary" className="flex items-center gap-1">
                    <Columns className="h-3 w-3" />
                    {table.columns.length} columns
                  </Badge>
                  <span className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    {formatDate(table.updatedAt)}
                  </span>
                </div>
              </CardContent>
              <CardFooter className="pt-0">
                <div className="flex gap-2 w-full">
                  <Button variant="outline" size="sm" className="flex-1" asChild>
                    <Link to={`/tables/${table.id}`}>
                      <ExternalLink className="h-4 w-4 mr-2" />
                      View
                    </Link>
                  </Button>
                  <Button variant="outline" size="sm" className="flex-1" asChild>
                    <Link to={`/tables/${table.id}/schema`}>
                      <Edit2 className="h-4 w-4 mr-2" />
                      Schema
                    </Link>
                  </Button>
                </div>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Table list - List view */}
      {filteredTables.length > 0 && viewMode === 'list' && (
        <div className="flex flex-col gap-2">
          {filteredTables.map((table) => (
            <div
              key={table.id}
              className="flex items-center gap-4 p-3 rounded-lg border hover:bg-muted/50 transition-colors"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 shrink-0">
                <Table2 className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <Link to={`/tables/${table.id}`} className="font-medium hover:underline">
                  {table.name.value}
                </Link>
                {table.description && (
                  <p className="text-sm text-muted-foreground truncate">{table.description}</p>
                )}
              </div>
              <div className="flex items-center gap-4 text-sm text-muted-foreground shrink-0">
                <span className="flex items-center gap-1">
                  <Columns className="h-4 w-4" />
                  {table.columns.length}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {table.updatedAt.toLocaleDateString()}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button variant="ghost" size="sm" asChild>
                  <Link to={`/tables/${table.id}`}>
                    <ExternalLink className="h-4 w-4" />
                  </Link>
                </Button>
                <Button variant="ghost" size="sm" asChild>
                  <Link to={`/tables/${table.id}/schema`}>
                    <Edit2 className="h-4 w-4" />
                  </Link>
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      className="text-destructive focus:text-destructive"
                      onClick={() => handleDeleteClick(table)}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Summary */}
      {tables.length > 0 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Showing {filteredTables.length} of {tables.length} table
            {tables.length !== 1 ? 's' : ''}
          </span>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Table</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{tableToDelete?.name.value}"? This will permanently
              delete all data in this table. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? 'Deleting...' : 'Delete Table'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default TablesPage;
