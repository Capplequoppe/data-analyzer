/**
 * DashboardsPage Component
 *
 * Main page for listing and managing all dashboards.
 * Includes search, sorting, and CRUD operations.
 */

import {
  ArrowUpDown,
  Calendar,
  Copy,
  Download,
  Edit2,
  Eye,
  Grid3X3,
  LayoutDashboard,
  LayoutGrid,
  List,
  Loader2,
  MoreHorizontal,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import * as React from 'react';
import { useState, useCallback, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import type { Dashboard } from '@domain/dashboard';

import {
  Alert,
  AlertDescription,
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
  CardFooter,
  CardHeader,
  CardTitle,
  Checkbox,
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
  Skeleton,
} from '@presentation/components/ui';
import { useDashboardsStore } from '@presentation/stores';

type SortField = 'name' | 'updatedAt' | 'createdAt' | 'chartCount';
type SortDirection = 'asc' | 'desc';

/**
 * Dashboard thumbnail preview showing a miniature grid layout
 */
interface DashboardThumbnailProps {
  dashboard: Dashboard;
}

function DashboardThumbnail({ dashboard }: DashboardThumbnailProps): React.ReactElement {
  const layout = dashboard.layout;
  const items = layout.items;

  // Calculate the bounds of the layout
  const maxY = items.reduce((max, item) => Math.max(max, item.y + item.height), 0);
  const cols = layout.columns;

  // Scale factor for the thumbnail (width is 100%, height is proportional)
  const thumbnailHeight = Math.max(40, Math.min(80, maxY * 8));

  return (
    <div
      className="w-full bg-muted/30 rounded border overflow-hidden"
      style={{ height: `${thumbnailHeight}px` }}
    >
      <div className="relative w-full h-full" style={{ padding: '2px' }}>
        {items.length === 0 ? (
          <div className="flex items-center justify-center h-full text-xs text-muted-foreground">
            Empty
          </div>
        ) : (
          items.map((item, index) => {
            // Calculate position and size as percentages
            const left = (item.x / cols) * 100;
            const top = maxY > 0 ? (item.y / maxY) * 100 : 0;
            const width = (item.width / cols) * 100;
            const height = maxY > 0 ? (item.height / maxY) * 100 : 100;

            // Different colors for visual variety
            const colors = [
              'bg-blue-400/40',
              'bg-green-400/40',
              'bg-purple-400/40',
              'bg-orange-400/40',
              'bg-pink-400/40',
              'bg-cyan-400/40',
            ];
            const colorClass = colors[index % colors.length];

            return (
              <div
                key={item.chartId}
                className={`absolute rounded-sm ${colorClass} border border-current/20`}
                style={{
                  left: `${left}%`,
                  top: `${top}%`,
                  width: `calc(${width}% - 2px)`,
                  height: `calc(${height}% - 2px)`,
                }}
              />
            );
          })
        )}
      </div>
    </div>
  );
}

interface DashboardCardProps {
  dashboard: Dashboard;
  onDelete: () => void;
  onDuplicate: () => void;
  isSelected: boolean;
  onToggleSelect: () => void;
  viewMode?: 'grid' | 'list';
}

function DashboardCard({
  dashboard,
  onDelete,
  onDuplicate,
  isSelected,
  onToggleSelect,
  viewMode = 'grid',
}: DashboardCardProps): React.ReactElement {
  const chartCount = dashboard.layout.itemCount;

  // List view rendering
  if (viewMode === 'list') {
    return (
      <div
        className={`flex items-center gap-4 p-3 rounded-lg border hover:bg-muted/50 transition-colors ${isSelected ? 'ring-2 ring-primary bg-muted/30' : ''}`}
      >
        <Checkbox
          checked={isSelected}
          onCheckedChange={onToggleSelect}
          onClick={(e) => e.stopPropagation()}
        />
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 shrink-0">
          <LayoutDashboard className="h-5 w-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <Link to={`/dashboards/${dashboard.id}`} className="font-medium hover:underline">
            {dashboard.name}
          </Link>
          {dashboard.description && (
            <p className="text-sm text-muted-foreground truncate">{dashboard.description}</p>
          )}
        </div>
        <div className="flex items-center gap-4 text-sm text-muted-foreground shrink-0">
          <div className="flex items-center gap-1">
            <Grid3X3 className="h-4 w-4" />
            <span>{chartCount}</span>
          </div>
          <div className="flex items-center gap-1">
            <Calendar className="h-4 w-4" />
            <span>{dashboard.updatedAt.toLocaleDateString()}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="ghost" size="sm" asChild>
            <Link to={`/dashboards/${dashboard.id}`}>
              <Eye className="h-4 w-4" />
            </Link>
          </Button>
          <Button variant="ghost" size="sm" asChild>
            <Link to={`/dashboards/${dashboard.id}/edit`}>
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
              <DropdownMenuItem onClick={onDuplicate}>
                <Copy className="h-4 w-4 mr-2" />
                Duplicate
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={onDelete}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    );
  }

  // Grid view rendering (default)
  return (
    <Card
      className={`group hover:shadow-md transition-shadow ${isSelected ? 'ring-2 ring-primary' : ''}`}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <Checkbox
              checked={isSelected}
              onCheckedChange={onToggleSelect}
              onClick={(e) => e.stopPropagation()}
            />
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
              <LayoutDashboard className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-base">
                <Link to={`/dashboards/${dashboard.id}`} className="hover:underline">
                  {dashboard.name}
                </Link>
              </CardTitle>
              {dashboard.description && (
                <CardDescription className="line-clamp-1 mt-0.5">
                  {dashboard.description}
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
                <Link to={`/dashboards/${dashboard.id}`}>
                  <Eye className="h-4 w-4 mr-2" />
                  View
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to={`/dashboards/${dashboard.id}/edit`}>
                  <Edit2 className="h-4 w-4 mr-2" />
                  Edit
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onDuplicate}>
                <Copy className="h-4 w-4 mr-2" />
                Duplicate
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={onDelete}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent className="pb-3 space-y-3">
        {/* Thumbnail preview */}
        <DashboardThumbnail dashboard={dashboard} />
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Grid3X3 className="h-4 w-4" />
            <span>
              {chartCount} chart{chartCount !== 1 ? 's' : ''}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Calendar className="h-4 w-4" />
            <span>{dashboard.updatedAt.toLocaleDateString()}</span>
          </div>
        </div>
      </CardContent>
      <CardFooter className="pt-0">
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="flex-1" asChild>
            <Link to={`/dashboards/${dashboard.id}`}>
              <Eye className="h-4 w-4 mr-2" />
              View
            </Link>
          </Button>
          <Button variant="outline" size="sm" className="flex-1" asChild>
            <Link to={`/dashboards/${dashboard.id}/edit`}>
              <Edit2 className="h-4 w-4 mr-2" />
              Edit
            </Link>
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}

export function DashboardsPage(): React.ReactElement {
  const navigate = useNavigate();

  // Store
  const { dashboards, isLoading, error, loadDashboards, deleteDashboard, duplicateDashboard } =
    useDashboardsStore();

  // Local state
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<SortField>('updatedAt');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  // Delete dialog state
  const [dashboardToDelete, setDashboardToDelete] = useState<Dashboard | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Selection state for bulk actions
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);

  // View mode state
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Load dashboards on mount
  useEffect(() => {
    loadDashboards();
  }, [loadDashboards]);

  // Filter and sort dashboards
  const filteredDashboards = useMemo(() => {
    let result = [...dashboards];

    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(
        (dashboard) =>
          dashboard.name.toLowerCase().includes(term) ||
          (dashboard.description?.toLowerCase().includes(term) ?? false)
      );
    }

    // Sort
    result.sort((a, b) => {
      let comparison = 0;

      switch (sortField) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'updatedAt':
          comparison = a.updatedAt.getTime() - b.updatedAt.getTime();
          break;
        case 'createdAt':
          comparison = a.createdAt.getTime() - b.createdAt.getTime();
          break;
        case 'chartCount':
          comparison = a.layout.itemCount - b.layout.itemCount;
          break;
      }

      return sortDirection === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [dashboards, searchTerm, sortField, sortDirection]);

  // Toggle sort direction
  const handleSort = useCallback((field: SortField) => {
    setSortField((prev) => {
      if (prev === field) {
        setSortDirection((dir) => (dir === 'asc' ? 'desc' : 'asc'));
        return prev;
      }
      setSortDirection('desc');
      return field;
    });
  }, []);

  // Delete handler
  const handleDelete = useCallback(async () => {
    if (!dashboardToDelete) return;

    setIsDeleting(true);

    try {
      await deleteDashboard(dashboardToDelete.id);
      toast.success(`Dashboard "${dashboardToDelete.name}" deleted`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete dashboard');
    } finally {
      setIsDeleting(false);
      setDashboardToDelete(null);
    }
  }, [dashboardToDelete, deleteDashboard]);

  // Duplicate handler
  const handleDuplicate = useCallback(
    async (dashboard: Dashboard) => {
      try {
        const duplicated = await duplicateDashboard(dashboard);
        toast.success(`Dashboard duplicated as "${duplicated.name}"`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to duplicate dashboard');
      }
    },
    [duplicateDashboard]
  );

  // Selection handlers
  const toggleSelection = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  }, []);

  const selectAll = useCallback(() => {
    setSelectedIds(new Set(filteredDashboards.map((d) => d.id)));
  }, [filteredDashboards]);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  // Bulk delete handler
  const handleBulkDelete = useCallback(async () => {
    setIsDeleting(true);

    try {
      const ids = [...selectedIds];
      for (const id of ids) {
        const dashboard = dashboards.find((d) => d.id === id);
        if (dashboard) {
          await deleteDashboard(dashboard.id);
        }
      }
      toast.success(`${ids.length} dashboard(s) deleted`);
      clearSelection();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete dashboards');
    } finally {
      setIsDeleting(false);
      setShowBulkDeleteDialog(false);
    }
  }, [selectedIds, dashboards, deleteDashboard, clearSelection]);

  // Bulk export handler
  const handleBulkExport = useCallback(async () => {
    const selectedDashboards = dashboards.filter((d) => selectedIds.has(d.id));

    if (selectedDashboards.length === 0) {
      toast.error('No dashboards selected');
      return;
    }

    try {
      // Create export data
      const exportData = {
        exportedAt: new Date().toISOString(),
        dashboards: selectedDashboards.map((dashboard) => ({
          id: dashboard.id,
          name: dashboard.name,
          description: dashboard.description,
          layout: dashboard.layout.toJSON(),
          createdAt: dashboard.createdAt.toISOString(),
          updatedAt: dashboard.updatedAt.toISOString(),
        })),
      };

      // Create and download JSON file
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dashboards-export-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success(`Exported ${selectedDashboards.length} dashboard(s)`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to export dashboards');
    }
  }, [selectedIds, dashboards]);

  // Loading state
  if (isLoading && dashboards.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-9 w-48" />
            <Skeleton className="h-5 w-64 mt-2" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="space-y-6">
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
        <Button onClick={() => loadDashboards()}>Retry</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboards</h1>
          <p className="text-muted-foreground">
            Create and manage dashboards to visualize your data
          </p>
        </div>
        <Button onClick={() => navigate('/dashboards/new')}>
          <Plus className="h-4 w-4 mr-2" />
          New Dashboard
        </Button>
      </div>

      {/* Filters */}
      {dashboards.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search dashboards..."
              className="pl-9"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <Select value={sortField} onValueChange={(value) => setSortField(value as SortField)}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="updatedAt">Last updated</SelectItem>
                <SelectItem value="createdAt">Created date</SelectItem>
                <SelectItem value="name">Name</SelectItem>
                <SelectItem value="chartCount">Chart count</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="icon"
              onClick={() => handleSort(sortField)}
              title={`Sort ${sortDirection === 'asc' ? 'descending' : 'ascending'}`}
            >
              <ArrowUpDown className="h-4 w-4" />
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

      {/* Bulk Actions Bar */}
      {selectedIds.size > 0 && (
        <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium">
              {selectedIds.size} dashboard{selectedIds.size !== 1 ? 's' : ''} selected
            </span>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={selectAll}>
                Select All ({filteredDashboards.length})
              </Button>
              <Button variant="ghost" size="sm" onClick={clearSelection}>
                Clear Selection
              </Button>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleBulkExport}>
              <Download className="h-4 w-4 mr-2" />
              Export Selected
            </Button>
            <Button variant="destructive" size="sm" onClick={() => setShowBulkDeleteDialog(true)}>
              <Trash2 className="h-4 w-4 mr-2" />
              Delete Selected
            </Button>
          </div>
        </div>
      )}

      {/* Dashboard List */}
      {dashboards.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <LayoutDashboard className="h-5 w-5" />
              No Dashboards Yet
            </CardTitle>
            <CardDescription>Create your first dashboard to visualize your data</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Dashboards let you combine multiple charts into a single view. Start by creating some
              charts, then arrange them on a dashboard.
            </p>
            <Button onClick={() => navigate('/dashboards/new')}>
              <Plus className="h-4 w-4 mr-2" />
              Create Your First Dashboard
            </Button>
          </CardContent>
        </Card>
      ) : filteredDashboards.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground mb-4">No dashboards match your search criteria</p>
          <Button variant="outline" onClick={() => setSearchTerm('')}>
            Clear Search
          </Button>
        </div>
      ) : (
        <div
          className={
            viewMode === 'grid' ? 'grid gap-4 md:grid-cols-2 lg:grid-cols-3' : 'flex flex-col gap-2'
          }
        >
          {filteredDashboards.map((dashboard) => (
            <DashboardCard
              key={dashboard.id}
              dashboard={dashboard}
              onDelete={() => setDashboardToDelete(dashboard)}
              onDuplicate={() => handleDuplicate(dashboard)}
              isSelected={selectedIds.has(dashboard.id)}
              onToggleSelect={() => toggleSelection(dashboard.id)}
              viewMode={viewMode}
            />
          ))}
        </div>
      )}

      {/* Summary */}
      {dashboards.length > 0 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Showing {filteredDashboards.length} of {dashboards.length} dashboard
            {dashboards.length !== 1 ? 's' : ''}
          </span>
          {isLoading && (
            <span className="flex items-center gap-2">
              <Loader2 className="h-3 w-3 animate-spin" />
              Refreshing...
            </span>
          )}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={!!dashboardToDelete}
        onOpenChange={(open) => !open && setDashboardToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Dashboard</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{dashboardToDelete?.name}"? This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4 mr-2" />
              )}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Delete Confirmation Dialog */}
      <AlertDialog
        open={showBulkDeleteDialog}
        onOpenChange={(open) => !open && setShowBulkDeleteDialog(false)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {selectedIds.size} Dashboard{selectedIds.size !== 1 ? 's' : ''}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete {selectedIds.size} selected dashboard
              {selectedIds.size !== 1 ? 's' : ''}? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4 mr-2" />
              )}
              Delete All
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default DashboardsPage;
