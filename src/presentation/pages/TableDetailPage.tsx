import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Columns,
  Download,
  Edit,
  ExternalLink,
  Hash,
  Link2,
  Loader2,
  MoreVertical,
  Plus,
  RefreshCw,
  Rows3,
  Trash2,
  Upload,
} from 'lucide-react';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';

import type { Table, Relationship } from '@domain/data-management/entities';
import { Relationship as RelationshipEntity } from '@domain/data-management/entities';
import { getDataTypeDisplayName } from '@domain/data-management/value-objects';
import type { TableId } from '@domain/shared';
import { createRelationshipId } from '@domain/shared';

import { getExportService } from '@infrastructure/export/DuckDBExportService';
import {
  getDuckDBRelationshipRepository,
  DuckDBTableDataRepository,
} from '@infrastructure/persistence';
import { getDuckDBService } from '@infrastructure/persistence/DuckDBService';
import { getDuckDBTableRepository } from '@infrastructure/persistence/DuckDBTableRepository';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  InlineEdit,
  Separator,
  Skeleton,
  Table as UITable,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@presentation/components/ui';
import { RelationshipEditor } from '@presentation/features/data-management/RelationshipEditor';
import type { CreateRelationshipData } from '@presentation/features/data-management/RelationshipEditor';
import { SchemaEditor } from '@presentation/features/data-management/SchemaEditor';
import type { SchemaChanges } from '@presentation/features/data-management/SchemaEditor';
import { ExportDialog } from '@presentation/features/export-import/ExportDialog';
import { useDatabaseContext } from '@presentation/providers/DatabaseProvider';

// ============================================================================
// Helpers
// ============================================================================

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatNumber(num: number): string {
  return new Intl.NumberFormat('en-US').format(num);
}

function getTypeBadgeVariant(
  dataType: string
): 'default' | 'secondary' | 'destructive' | 'outline' {
  switch (dataType) {
    case 'INTEGER':
    case 'DECIMAL':
      return 'default';
    case 'TEXT':
      return 'secondary';
    case 'BOOLEAN':
      return 'outline';
    case 'DATE':
    case 'TIMESTAMP':
      return 'destructive';
    default:
      return 'secondary';
  }
}

// ============================================================================
// Component
// ============================================================================

export function TableDetailPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // Database context
  const { service: databaseService, tableRepository, isReady } = useDatabaseContext();

  // State
  const [table, setTable] = useState<Table | null>(null);
  const [rowCount, setRowCount] = useState<number | null>(null);
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [previewData, setPreviewData] = useState<Record<string, unknown>[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isSchemaEditorOpen, setIsSchemaEditorOpen] = useState(false);
  const [isRelationshipEditorOpen, setIsRelationshipEditorOpen] = useState(false);
  const [allTables, setAllTables] = useState<Table[]>([]);

  // Sorting and pagination state for Data Tab
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  // Export service
  const exportService = useMemo(() => {
    if (!isReady || !databaseService || !tableRepository) return null;
    return getExportService(databaseService, tableRepository);
  }, [isReady, databaseService, tableRepository]);

  // Sorted and paginated data
  const sortedData = useMemo(() => {
    if (!sortColumn) return previewData;

    return [...previewData].sort((a, b) => {
      const aVal = a[sortColumn];
      const bVal = b[sortColumn];

      // Handle nulls
      if (aVal === null || aVal === undefined) return sortDirection === 'asc' ? 1 : -1;
      if (bVal === null || bVal === undefined) return sortDirection === 'asc' ? -1 : 1;

      // Compare values
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }

      const aStr = String(aVal).toLowerCase();
      const bStr = String(bVal).toLowerCase();
      return sortDirection === 'asc' ? aStr.localeCompare(bStr) : bStr.localeCompare(aStr);
    });
  }, [previewData, sortColumn, sortDirection]);

  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return sortedData.slice(startIndex, startIndex + pageSize);
  }, [sortedData, currentPage, pageSize]);

  const totalPages = Math.ceil(sortedData.length / pageSize);

  // Handle column sort
  const handleSort = useCallback(
    (columnName: string) => {
      if (sortColumn === columnName) {
        setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
      } else {
        setSortColumn(columnName);
        setSortDirection('asc');
      }
      setCurrentPage(1); // Reset to first page on sort
    },
    [sortColumn]
  );

  // Load table data
  useEffect(() => {
    const loadTableData = async (): Promise<void> => {
      if (!isReady || !tableRepository || !id) {
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        // Load table metadata
        const tableData = await tableRepository.findById(id as TableId);
        if (!tableData) {
          setError('Table not found');
          setIsLoading(false);
          return;
        }
        setTable(tableData);

        // Load row count
        const db = getDuckDBService();
        const tableRepo = getDuckDBTableRepository(db);
        const dataRepository = new DuckDBTableDataRepository(db, tableRepo);
        const count = await dataRepository.getRowCount(id as TableId);
        setRowCount(count);

        // Load preview data
        const preview = await dataRepository.getSample(id as TableId, 100);
        setPreviewData(preview);

        // Load relationships
        const relationshipRepository = getDuckDBRelationshipRepository(db);
        const rels = await relationshipRepository.findByTableId(id as TableId);
        setRelationships(rels);

        // Load all tables for relationship editor
        const tables = await tableRepository.findAll();
        setAllTables(tables);
      } catch (err) {
        console.error('Failed to load table:', err);
        setError(err instanceof Error ? err.message : 'Failed to load table');
      } finally {
        setIsLoading(false);
      }
    };

    loadTableData();
  }, [isReady, tableRepository, id]);

  // Handle delete
  const handleDelete = useCallback(async () => {
    if (!tableRepository || !id || !table) return;

    setIsDeleting(true);
    try {
      // Delete relationships first
      const db = getDuckDBService();
      const relationshipRepository = getDuckDBRelationshipRepository(db);
      await relationshipRepository.deleteByTableId(id as TableId);

      // Delete the table
      await tableRepository.delete(id as TableId);

      // Navigate back to tables list
      navigate('/tables');
    } catch (err) {
      console.error('Failed to delete table:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete table');
    } finally {
      setIsDeleting(false);
    }
  }, [tableRepository, id, table, navigate]);

  // Handle save schema
  const handleSaveSchema = useCallback(
    async (tableId: TableId, changes: SchemaChanges) => {
      if (!tableRepository || !table) return;

      // Apply changes to the table
      const updatedTable = table;

      // Remove columns
      for (const columnName of changes.removedColumns) {
        updatedTable.removeColumn(columnName);
      }

      // Apply column changes
      for (const [columnName, change] of changes.columnChanges) {
        if (change.newType !== undefined) {
          updatedTable.updateColumn(columnName, { dataType: change.newType });
        }
        if (change.newNullable !== undefined) {
          updatedTable.updateColumn(columnName, { nullable: change.newNullable });
        }
        if (change.newDescription !== undefined) {
          updatedTable.updateColumn(columnName, { description: change.newDescription });
        }
        if (change.newDisplayName !== undefined) {
          updatedTable.updateColumn(columnName, { displayName: change.newDisplayName });
        }
        // Note: Column renaming would require additional handling
      }

      // Save the table
      await tableRepository.save(updatedTable);

      // Reload table data
      const reloadedTable = await tableRepository.findById(tableId);
      if (reloadedTable) {
        setTable(reloadedTable);
      }
    },
    [tableRepository, table]
  );

  // Handle save relationship
  const handleSaveRelationship = useCallback(
    async (data: CreateRelationshipData) => {
      const db = getDuckDBService();
      const relationshipRepository = getDuckDBRelationshipRepository(db);

      // Create the relationship entity
      const relationship = RelationshipEntity.create({
        name: data.name,
        sourceTableId: data.sourceTableId,
        sourceColumnName: data.sourceColumnName,
        targetTableId: data.targetTableId,
        targetColumnName: data.targetColumnName,
        type: data.type,
      });

      // Save to repository
      await relationshipRepository.save(relationship);

      // Reload relationships
      const rels = await relationshipRepository.findByTableId(id as TableId);
      setRelationships(rels);
    },
    [id]
  );

  // Handle delete relationship
  const handleDeleteRelationship = useCallback(
    async (relationshipId: string) => {
      const db = getDuckDBService();
      const relationshipRepository = getDuckDBRelationshipRepository(db);

      // Delete from repository
      await relationshipRepository.delete(createRelationshipId(relationshipId));

      // Reload relationships
      const rels = await relationshipRepository.findByTableId(id as TableId);
      setRelationships(rels);
    },
    [id]
  );

  // Handle update table name
  const handleUpdateTableName = useCallback(
    async (newName: string) => {
      if (!tableRepository || !table) return;

      try {
        table.rename(newName);
        await tableRepository.save(table);

        // Reload to get updated data
        const reloadedTable = await tableRepository.findById(id as TableId);
        if (reloadedTable) {
          setTable(reloadedTable);
        }
      } catch (err) {
        console.error('Failed to update table name:', err);
        throw err;
      }
    },
    [tableRepository, table, id]
  );

  // Handle update table description
  const handleUpdateTableDescription = useCallback(
    async (newDescription: string) => {
      if (!tableRepository || !table) return;

      try {
        table.updateDescription(newDescription || null);
        await tableRepository.save(table);

        // Reload to get updated data
        const reloadedTable = await tableRepository.findById(id as TableId);
        if (reloadedTable) {
          setTable(reloadedTable);
        }
      } catch (err) {
        console.error('Failed to update table description:', err);
        throw err;
      }
    },
    [tableRepository, table, id]
  );

  // Loading state
  if (!isReady || isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10" />
          <div className="space-y-2">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
        </div>
        <div className="grid grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  // Error state
  if (error || !table) {
    return (
      <div className="space-y-6">
        <Link
          to="/tables"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to Tables
        </Link>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Error
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">{error || 'Table not found'}</p>
            <Button variant="outline" className="mt-4" onClick={() => navigate('/tables')}>
              Back to Tables
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const outgoingRelationships = relationships.filter((r) => r.isSource(id as TableId));
  const incomingRelationships = relationships.filter((r) => r.isTarget(id as TableId));

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <Link
        to="/tables"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" />
        Back to Tables
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <InlineEdit
            value={table.name.displayName}
            onSave={handleUpdateTableName}
            variant="title"
            placeholder="Table name"
          />
          <InlineEdit
            value={table.description || ''}
            onSave={handleUpdateTableDescription}
            variant="subtitle"
            placeholder="Add a description..."
            multiline
          />
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setIsExportOpen(true)}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => navigate(`/queries?table=${id}`)}>
                <ExternalLink className="h-4 w-4 mr-2" />
                Open in Query Builder
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setIsSchemaEditorOpen(true)}>
                <Edit className="h-4 w-4 mr-2" />
                Edit Schema
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <DropdownMenuItem
                    onSelect={(e) => e.preventDefault()}
                    className="text-destructive focus:text-destructive"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Table
                  </DropdownMenuItem>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete "{table.name.displayName}"?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone. This will permanently delete the table and all
                      its data.
                      <div className="mt-4 p-3 bg-muted rounded-md text-sm">
                        <div className="flex items-center gap-2">
                          <Rows3 className="h-4 w-4" />
                          <span>{formatNumber(rowCount ?? 0)} rows will be deleted</span>
                        </div>
                        {relationships.length > 0 && (
                          <div className="flex items-center gap-2 mt-2">
                            <Link2 className="h-4 w-4" />
                            <span>{relationships.length} relationship(s) will be removed</span>
                          </div>
                        )}
                      </div>
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDelete}
                      disabled={isDeleting}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      {isDeleting ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Deleting...
                        </>
                      ) : (
                        'Delete Table'
                      )}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Metadata Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Rows3 className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{formatNumber(rowCount ?? 0)}</p>
                <p className="text-xs text-muted-foreground">Rows</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <Columns className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{table.columnCount}</p>
                <p className="text-xs text-muted-foreground">Columns</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-500/10 rounded-lg">
                <Calendar className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <p className="text-sm font-medium">{formatDate(table.createdAt)}</p>
                <p className="text-xs text-muted-foreground">Created</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-500/10 rounded-lg">
                <RefreshCw className="h-5 w-5 text-orange-500" />
              </div>
              <div>
                <p className="text-sm font-medium">{formatDate(table.updatedAt)}</p>
                <p className="text-xs text-muted-foreground">Updated</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="schema" className="w-full">
        <TabsList>
          <TabsTrigger value="schema">
            <Columns className="h-4 w-4 mr-2" />
            Schema
          </TabsTrigger>
          <TabsTrigger value="data">
            <Hash className="h-4 w-4 mr-2" />
            Data Preview
          </TabsTrigger>
          <TabsTrigger value="relationships">
            <Link2 className="h-4 w-4 mr-2" />
            Relationships
            {relationships.length > 0 && (
              <Badge variant="secondary" className="ml-2">
                {relationships.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Schema Tab */}
        <TabsContent value="schema" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Column Definitions</CardTitle>
              <CardDescription>
                {table.columnCount} column{table.columnCount !== 1 ? 's' : ''} defined
              </CardDescription>
            </CardHeader>
            <CardContent>
              <UITable>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]">#</TableHead>
                    <TableHead>Column Name</TableHead>
                    <TableHead>Display Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Nullable</TableHead>
                    <TableHead>Description</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {table.columns.map((column, index) => (
                    <TableRow key={column.name.value}>
                      <TableCell className="text-muted-foreground">{index + 1}</TableCell>
                      <TableCell className="font-mono text-sm">{column.name.value}</TableCell>
                      <TableCell>{column.displayName}</TableCell>
                      <TableCell>
                        <Badge variant={getTypeBadgeVariant(column.dataType)}>
                          {getDataTypeDisplayName(column.dataType)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={column.nullable ? 'outline' : 'secondary'}>
                          {column.nullable ? 'Yes' : 'No'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {column.description || '-'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </UITable>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Data Preview Tab */}
        <TabsContent value="data" className="mt-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Data Preview</CardTitle>
                  <CardDescription>
                    Showing {paginatedData.length > 0 ? (currentPage - 1) * pageSize + 1 : 0}-
                    {Math.min(currentPage * pageSize, sortedData.length)} of{' '}
                    {formatNumber(rowCount ?? 0)} rows
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm"
                  >
                    <option value={10}>10 rows</option>
                    <option value={25}>25 rows</option>
                    <option value={50}>50 rows</option>
                    <option value={100}>100 rows</option>
                  </select>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/import?append=${id}`)}
                      >
                        <Upload className="h-4 w-4 mr-2" />
                        Append Data
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Import additional data into this table</p>
                    </TooltipContent>
                  </Tooltip>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/queries?table=${id}`)}
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    View All in Query Builder
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {previewData.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No data in this table yet</p>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <UITable>
                      <TableHeader>
                        <TableRow>
                          {table.columns.map((column) => (
                            <TableHead
                              key={column.name.value}
                              className="whitespace-nowrap cursor-pointer hover:bg-muted/50 select-none"
                              onClick={() => handleSort(column.name.value)}
                            >
                              <div className="flex items-center gap-1">
                                {column.displayName}
                                {sortColumn === column.name.value ? (
                                  sortDirection === 'asc' ? (
                                    <ArrowUp className="h-4 w-4" />
                                  ) : (
                                    <ArrowDown className="h-4 w-4" />
                                  )
                                ) : (
                                  <ArrowUpDown className="h-4 w-4 text-muted-foreground/50" />
                                )}
                              </div>
                            </TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paginatedData.map((row, rowIndex) => (
                          <TableRow key={rowIndex}>
                            {table.columns.map((column) => {
                              const value = row[column.name.value];
                              const displayValue =
                                value === null ? (
                                  <span className="text-muted-foreground italic">NULL</span>
                                ) : value === undefined ? (
                                  <span className="text-muted-foreground italic">-</span>
                                ) : (
                                  String(value)
                                );

                              return (
                                <TableCell
                                  key={column.name.value}
                                  className="max-w-[200px] truncate"
                                >
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <span className="cursor-default">{displayValue}</span>
                                    </TooltipTrigger>
                                    {value !== null && value !== undefined && (
                                      <TooltipContent>
                                        <p className="max-w-[300px] break-words">{String(value)}</p>
                                      </TooltipContent>
                                    )}
                                  </Tooltip>
                                </TableCell>
                              );
                            })}
                          </TableRow>
                        ))}
                      </TableBody>
                    </UITable>
                  </div>

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between pt-4 border-t mt-4">
                      <div className="text-sm text-muted-foreground">
                        Page {currentPage} of {totalPages}
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage(1)}
                          disabled={currentPage === 1}
                        >
                          First
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                          disabled={currentPage === 1}
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                          disabled={currentPage === totalPages}
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage(totalPages)}
                          disabled={currentPage === totalPages}
                        >
                          Last
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Relationships Tab */}
        <TabsContent value="relationships" className="mt-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Relationships</CardTitle>
                  <CardDescription>Foreign key relationships involving this table</CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsRelationshipEditorOpen(true)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Relationship
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {relationships.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  No relationships defined for this table
                </p>
              ) : (
                <div className="space-y-6">
                  {/* Outgoing Relationships */}
                  <div>
                    <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                      <span className="text-muted-foreground">Outgoing</span>
                      <Badge variant="outline">{outgoingRelationships.length}</Badge>
                    </h4>
                    {outgoingRelationships.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        This table doesn't reference any other tables
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {outgoingRelationships.map((rel) => (
                          <RelationshipCard
                            key={rel.id}
                            relationship={rel}
                            currentTableId={id as TableId}
                            direction="outgoing"
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <Separator />

                  {/* Incoming Relationships */}
                  <div>
                    <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                      <span className="text-muted-foreground">Incoming</span>
                      <Badge variant="outline">{incomingRelationships.length}</Badge>
                    </h4>
                    {incomingRelationships.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        No tables reference this table
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {incomingRelationships.map((rel) => (
                          <RelationshipCard
                            key={rel.id}
                            relationship={rel}
                            currentTableId={id as TableId}
                            direction="incoming"
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Export Dialog */}
      {exportService && (
        <ExportDialog
          open={isExportOpen}
          onOpenChange={setIsExportOpen}
          exportService={exportService}
        />
      )}

      {/* Schema Editor Dialog */}
      {table && (
        <SchemaEditor
          open={isSchemaEditorOpen}
          onOpenChange={setIsSchemaEditorOpen}
          table={table}
          onSave={handleSaveSchema}
        />
      )}

      {/* Relationship Editor Dialog */}
      {allTables.length > 0 && (
        <RelationshipEditor
          open={isRelationshipEditorOpen}
          onOpenChange={setIsRelationshipEditorOpen}
          tables={allTables}
          sourceTableId={id as TableId}
          onSave={handleSaveRelationship}
          onDelete={handleDeleteRelationship}
        />
      )}
    </div>
  );
}

// ============================================================================
// Subcomponents
// ============================================================================

interface RelationshipCardProps {
  relationship: Relationship;
  currentTableId: TableId;
  direction: 'incoming' | 'outgoing';
}

function RelationshipCard({
  relationship,
  currentTableId,
  direction,
}: RelationshipCardProps): React.ReactElement {
  const otherTableId = relationship.getOtherTableId(currentTableId);
  const { tableRepository, isReady } = useDatabaseContext();
  const [otherTableName, setOtherTableName] = useState<string>('Loading...');

  useEffect(() => {
    const loadTableName = async (): Promise<void> => {
      if (!isReady || !tableRepository) return;
      const table = await tableRepository.findById(otherTableId);
      setOtherTableName(table?.name.displayName ?? 'Unknown Table');
    };
    loadTableName();
  }, [isReady, tableRepository, otherTableId]);

  const sourceColumn =
    direction === 'outgoing'
      ? relationship.sourceColumnName.value
      : relationship.targetColumnName.value;
  const targetColumn =
    direction === 'outgoing'
      ? relationship.targetColumnName.value
      : relationship.sourceColumnName.value;

  return (
    <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
      <div className="flex items-center gap-3">
        <Link2 className="h-4 w-4 text-muted-foreground" />
        <div>
          <p className="text-sm font-medium">
            <Link to={`/tables/${otherTableId}`} className="hover:underline text-primary">
              {otherTableName}
            </Link>
          </p>
          <p className="text-xs text-muted-foreground font-mono">
            {direction === 'outgoing' ? (
              <>
                {sourceColumn} → {otherTableName}.{targetColumn}
              </>
            ) : (
              <>
                {otherTableName}.{targetColumn} → {sourceColumn}
              </>
            )}
          </p>
        </div>
      </div>
      <Badge variant="outline">{relationship.type.replace(/_/g, ' ')}</Badge>
    </div>
  );
}
