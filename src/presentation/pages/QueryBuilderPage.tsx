import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Copy,
  Download,
  Play,
  Redo2,
  Save,
  Undo2,
  X,
  Loader2,
} from 'lucide-react';
import * as React from 'react';
import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { toast } from 'sonner';

import type { Table, Relationship } from '@domain/data-management/entities';
import {
  Query,
  TableReference,
  ColumnReference,
  ColumnSelection,
  Filter,
  Aggregation,
  Join,
  JoinType,
  LogicalOperator,
  OrderBy,
} from '@domain/query';
import { TableId, RelationshipId, createQueryId } from '@domain/shared';

import { QueryExecutionService, QueryResult } from '@application/services';

import {
  getDuckDBService,
  DuckDBTableRepository,
  getDuckDBRelationshipRepository,
  getDuckDBQueryRepository,
} from '@infrastructure/persistence';
import { DuckDBSqlGenerator } from '@infrastructure/query';

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Table as UITable,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  ScrollArea,
  Toggle,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@presentation/components/ui';
import {
  TableSelector,
  ColumnSelector,
  JoinPanel,
  JoinDialog,
  FilterBuilder,
  AggregationBuilder,
  GroupByBuilder,
  OrderByBuilder,
  SaveQueryDialog,
  QueryHistorySidebar,
  type ColumnWithTable,
  type JoinInfo,
} from '@presentation/features/query-builder';
import type { QueryHistoryEntry } from '@presentation/hooks';
import { useDatabaseContext } from '@presentation/providers/DatabaseProvider';

/**
 * QueryBuilderPage Component
 *
 * Main page for building and executing queries visually.
 * Integrates all query builder components and provides
 * results preview and SQL generation.
 */
export function QueryBuilderPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isNew = !id;
  const shouldAutoRun = searchParams.get('run') === 'true';

  // Database context
  const { tableRepository, isReady } = useDatabaseContext();

  // Data state
  const [tables, setTables] = useState<Table[]>([]);
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  // Current query entity (for editing existing queries)
  const [currentQuery, setCurrentQuery] = useState<Query | null>(null);
  const [queryName, setQueryName] = useState<string>('');
  const [queryDescription, setQueryDescription] = useState<string>('');

  // Query state
  const [sourceTableId, setSourceTableId] = useState<TableId | null>(null);
  const [joins, setJoins] = useState<JoinInfo[]>([]);
  const [selectedColumns, setSelectedColumns] = useState<ColumnWithTable[]>([]);
  const [filters, setFilters] = useState<Filter[]>([]);
  const [aggregations, setAggregations] = useState<Aggregation[]>([]);
  const [groupByColumns, setGroupByColumns] = useState<ColumnReference[]>([]);
  const [orderByItems, setOrderByItems] = useState<OrderBy[]>([]);
  const [limit, setLimit] = useState<number | null>(100);
  const [logicalOperator, setLogicalOperator] = useState<LogicalOperator>(LogicalOperator.AND);

  // UI state
  const [isJoinDialogOpen, setIsJoinDialogOpen] = useState(false);
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  const [showSqlPreview, setShowSqlPreview] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [queryResult, setQueryResult] = useState<QueryResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const hasAutoRun = useRef(false);

  // View mode (simple vs advanced)
  const [viewMode, setViewMode] = useState<'simple' | 'advanced'>(() => {
    const saved = localStorage.getItem('query-builder-view-mode');
    return saved === 'simple' ? 'simple' : 'advanced';
  });

  // Undo/Redo state
  interface QueryState {
    sourceTableId: TableId | null;
    joins: JoinInfo[];
    selectedColumns: ColumnWithTable[];
    filters: Filter[];
    aggregations: Aggregation[];
    groupByColumns: ColumnReference[];
    orderByItems: OrderBy[];
    limit: number | null;
  }

  const [undoStack, setUndoStack] = useState<QueryState[]>([]);
  const [redoStack, setRedoStack] = useState<QueryState[]>([]);
  const isUndoRedoAction = useRef(false);

  // Query history
  const [queryHistory, setQueryHistory] = useState<QueryHistoryEntry[]>(() => {
    try {
      const saved = localStorage.getItem('query-builder-history');
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.map((entry: Record<string, unknown>) => ({
          ...entry,
          timestamp: new Date(entry.timestamp as string),
        }));
      }
    } catch {
      // Ignore parse errors
    }
    return [];
  });

  // Auto-refresh debounce ref
  const autoRefreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Result sorting state
  const [resultSortColumn, setResultSortColumn] = useState<string | null>(null);
  const [resultSortDirection, setResultSortDirection] = useState<'asc' | 'desc'>('asc');

  // Sorted results
  const sortedResults = useMemo(() => {
    if (!queryResult || !resultSortColumn) return queryResult?.rows ?? [];

    return [...queryResult.rows].sort((a, b) => {
      const aVal = a[resultSortColumn];
      const bVal = b[resultSortColumn];

      // Handle nulls
      if (aVal === null || aVal === undefined) return resultSortDirection === 'asc' ? 1 : -1;
      if (bVal === null || bVal === undefined) return resultSortDirection === 'asc' ? -1 : 1;

      // Compare values
      let comparison = 0;
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        comparison = aVal - bVal;
      } else if (aVal instanceof Date && bVal instanceof Date) {
        comparison = aVal.getTime() - bVal.getTime();
      } else {
        comparison = String(aVal).localeCompare(String(bVal));
      }

      return resultSortDirection === 'asc' ? comparison : -comparison;
    });
  }, [queryResult, resultSortColumn, resultSortDirection]);

  // Handle column header click for sorting
  const handleResultColumnSort = useCallback(
    (columnName: string) => {
      if (resultSortColumn === columnName) {
        // Toggle direction or clear
        if (resultSortDirection === 'asc') {
          setResultSortDirection('desc');
        } else {
          setResultSortColumn(null);
          setResultSortDirection('asc');
        }
      } else {
        setResultSortColumn(columnName);
        setResultSortDirection('asc');
      }
    },
    [resultSortColumn, resultSortDirection]
  );

  // Export results to CSV
  const handleExportCsv = useCallback(() => {
    if (!queryResult || queryResult.rows.length === 0) return;

    const columns = queryResult.columns.map((c) => c.name);
    const rows = queryResult.rows;

    // Create CSV content
    const escapeCsvValue = (val: unknown): string => {
      if (val === null || val === undefined) return '';
      const str = val instanceof Date ? val.toISOString() : String(val);
      // Escape quotes and wrap in quotes if contains comma, quote, or newline
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const csvLines = [
      columns.join(','),
      ...rows.map((row) => columns.map((col) => escapeCsvValue(row[col])).join(',')),
    ];
    const csvContent = csvLines.join('\n');

    // Create and trigger download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `query-results-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success(`Exported ${rows.length} rows to CSV`);
  }, [queryResult]);

  // Load tables, relationships, and existing query on mount
  useEffect(() => {
    const loadData = async (): Promise<void> => {
      if (!isReady || !tableRepository) {
        return;
      }

      setDataLoading(true);

      try {
        const db = getDuckDBService();

        // Load all tables
        const allTables = await tableRepository.findAll();
        setTables(allTables);

        // Load all relationships
        const relationshipRepository = getDuckDBRelationshipRepository(db);
        const allRelationships = await relationshipRepository.findAll();
        setRelationships(allRelationships);

        // Load existing query if editing
        if (id) {
          const queryRepository = getDuckDBQueryRepository(db);
          const existingQuery = await queryRepository.findById(createQueryId(id));

          if (existingQuery) {
            setCurrentQuery(existingQuery);
            setQueryName(existingQuery.name);
            setQueryDescription(existingQuery.description ?? '');

            // Restore query state
            setSourceTableId(existingQuery.sourceTable.tableId as TableId);

            // Restore joins
            const restoredJoins: JoinInfo[] = [];
            for (const join of existingQuery.joins) {
              const relationship = allRelationships.find(
                (r: Relationship) => r.id === join.relationshipId
              );
              const targetTable = allTables.find((t: Table) => t.id === join.targetTable.tableId);
              if (relationship && targetTable) {
                restoredJoins.push({ join, relationship, targetTable });
              }
            }
            setJoins(restoredJoins);

            // Restore selected columns
            const restoredColumns: ColumnWithTable[] = [];
            for (const selection of existingQuery.selectedColumns) {
              const table = allTables.find((t: Table) => t.id === selection.column.tableId);
              if (table) {
                const column = table.columns.find(
                  (c) => c.name.value === selection.column.columnName
                );
                if (column) {
                  restoredColumns.push({
                    column,
                    tableId: table.id,
                    tableName: table.name.value,
                  });
                }
              }
            }
            setSelectedColumns(restoredColumns);

            // Restore filters, aggregations, group by, order by
            setFilters([...existingQuery.filters]);
            setAggregations([...existingQuery.aggregations]);
            setGroupByColumns([...existingQuery.groupBy]);
            setOrderByItems([...existingQuery.orderBy]);
            setLimit(existingQuery.limit);
          } else {
            toast.error('Query not found');
            navigate('/queries');
          }
        }
      } catch (err) {
        console.error('Failed to load data:', err);
        setError(err instanceof Error ? err.message : 'Failed to load data');
      } finally {
        setDataLoading(false);
      }
    };

    loadData();
  }, [isReady, tableRepository, id, navigate]);

  // Get source table
  const sourceTable = useMemo(
    () => tables.find((t: Table) => t.id === sourceTableId),
    [tables, sourceTableId]
  );

  // Get all available columns (source + joined tables)
  const availableColumns = useMemo<ColumnWithTable[]>(() => {
    const cols: ColumnWithTable[] = [];

    if (sourceTable) {
      for (const column of sourceTable.columns) {
        cols.push({
          column,
          tableId: sourceTable.id,
          tableName: sourceTable.name.value,
        });
      }
    }

    for (const joinInfo of joins) {
      for (const column of joinInfo.targetTable.columns) {
        cols.push({
          column,
          tableId: joinInfo.targetTable.id,
          tableName: joinInfo.targetTable.name.value,
        });
      }
    }

    return cols;
  }, [sourceTable, joins]);

  // Build Query object from state
  const buildQuery = useCallback(
    (name?: string, description?: string): Query | null => {
      if (!sourceTable) return null;

      const query = Query.create({
        name: name || queryName || 'Untitled Query',
        description: description || queryDescription || null,
        sourceTable: TableReference.create(sourceTable.id, sourceTable.name.value),
      });

      // Add joins
      for (const joinInfo of joins) {
        query.addJoin(joinInfo.join);
      }

      // Add selected columns
      for (const col of selectedColumns) {
        query.addColumn(
          ColumnSelection.create(ColumnReference.create(col.tableId, col.column.name.value))
        );
      }

      // Add filters
      for (const filter of filters) {
        query.addFilter(filter);
      }

      // Add aggregations
      for (const agg of aggregations) {
        query.addAggregation(agg);
      }

      // Set group by
      query.setGroupBy(groupByColumns);

      // Set order by
      query.setOrderBy(orderByItems);

      // Set limit
      query.setLimit(limit);

      return query;
    },
    [
      sourceTable,
      joins,
      selectedColumns,
      filters,
      aggregations,
      groupByColumns,
      orderByItems,
      limit,
      queryName,
      queryDescription,
    ]
  );

  // Generate SQL preview
  const sqlPreview = useMemo(() => {
    const query = buildQuery();
    if (!query) return '';

    const generator = new DuckDBSqlGenerator(relationships);
    const result = generator.generate(query);
    return result.sql;
  }, [buildQuery, relationships]);

  // Execute query
  const executeQuery = useCallback(async () => {
    const query = buildQuery();
    if (!query) {
      setError('Please select a source table');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const dbService = getDuckDBService();
      const tableRepo = new DuckDBTableRepository(dbService);
      const sqlGenerator = new DuckDBSqlGenerator(relationships);
      const executionService = new QueryExecutionService(
        dbService,
        sqlGenerator,
        tableRepo,
        relationships
      );

      const result = await executionService.preview(query, 100);
      setQueryResult(result);
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Query execution failed';
      setError(message);
      setQueryResult(null);
    } finally {
      setIsLoading(false);
    }
  }, [buildQuery, relationships]);

  // Auto-run query if navigated with ?run=true
  useEffect(() => {
    if (shouldAutoRun && !hasAutoRun.current && sourceTableId && !dataLoading) {
      hasAutoRun.current = true;
      // Execute after a short delay to ensure state is settled
      const timer = setTimeout(() => {
        executeQuery();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [shouldAutoRun, sourceTableId, dataLoading, executeQuery]);

  // Save view mode preference
  const handleViewModeChange = useCallback((mode: 'simple' | 'advanced') => {
    setViewMode(mode);
    localStorage.setItem('query-builder-view-mode', mode);
  }, []);

  // Get current state for undo/redo
  const getCurrentState = useCallback(
    (): QueryState => ({
      sourceTableId,
      joins,
      selectedColumns,
      filters,
      aggregations,
      groupByColumns,
      orderByItems,
      limit,
    }),
    [
      sourceTableId,
      joins,
      selectedColumns,
      filters,
      aggregations,
      groupByColumns,
      orderByItems,
      limit,
    ]
  );

  // Push to undo stack
  const pushToUndoStack = useCallback(() => {
    if (isUndoRedoAction.current) return;
    const currentState = getCurrentState();
    setUndoStack((prev) => [...prev.slice(-49), currentState]);
    setRedoStack([]);
  }, [getCurrentState]);

  // Undo action
  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;

    const previousState = undoStack[undoStack.length - 1];
    const currentState = getCurrentState();

    isUndoRedoAction.current = true;
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev, currentState]);

    setSourceTableId(previousState.sourceTableId);
    setJoins(previousState.joins);
    setSelectedColumns(previousState.selectedColumns);
    setFilters(previousState.filters);
    setAggregations(previousState.aggregations);
    setGroupByColumns(previousState.groupByColumns);
    setOrderByItems(previousState.orderByItems);
    setLimit(previousState.limit);

    setTimeout(() => {
      isUndoRedoAction.current = false;
    }, 0);
  }, [undoStack, getCurrentState]);

  // Redo action
  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;

    const nextState = redoStack[redoStack.length - 1];
    const currentState = getCurrentState();

    isUndoRedoAction.current = true;
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev, currentState]);

    setSourceTableId(nextState.sourceTableId);
    setJoins(nextState.joins);
    setSelectedColumns(nextState.selectedColumns);
    setFilters(nextState.filters);
    setAggregations(nextState.aggregations);
    setGroupByColumns(nextState.groupByColumns);
    setOrderByItems(nextState.orderByItems);
    setLimit(nextState.limit);

    setTimeout(() => {
      isUndoRedoAction.current = false;
    }, 0);
  }, [redoStack, getCurrentState]);

  // Add to query history
  const addToQueryHistory = useCallback(
    (tableName: string) => {
      const entry: QueryHistoryEntry = {
        id: crypto.randomUUID(),
        timestamp: new Date(),
        sourceTableName: tableName,
        filterCount: filters.length,
        aggregationCount: aggregations.length,
        snapshot: {
          sourceTableId,
          joins,
          selectedColumns,
          filters,
          aggregations,
          groupByColumns,
          orderByItems,
          limit,
          logicalOperator,
        },
      };

      setQueryHistory((prev) => {
        const newHistory = [entry, ...prev].slice(0, 10);
        localStorage.setItem('query-builder-history', JSON.stringify(newHistory));
        return newHistory;
      });
    },
    [
      sourceTableId,
      joins,
      selectedColumns,
      filters,
      aggregations,
      groupByColumns,
      orderByItems,
      limit,
      logicalOperator,
    ]
  );

  // Restore from history
  const handleRestoreFromHistory = useCallback(
    (entry: QueryHistoryEntry) => {
      pushToUndoStack();
      const snapshot = entry.snapshot;
      setSourceTableId(snapshot.sourceTableId);
      setJoins(snapshot.joins);
      setSelectedColumns(snapshot.selectedColumns);
      setFilters(snapshot.filters);
      setAggregations(snapshot.aggregations);
      setGroupByColumns(snapshot.groupByColumns);
      setOrderByItems(snapshot.orderByItems);
      setLimit(snapshot.limit);
      setLogicalOperator(snapshot.logicalOperator);
      toast.success('Query restored from history');
    },
    [pushToUndoStack]
  );

  // Clear history
  const handleClearHistory = useCallback(() => {
    setQueryHistory([]);
    localStorage.removeItem('query-builder-history');
    toast.success('Query history cleared');
  }, []);

  // Auto-refresh with debounce
  useEffect(() => {
    if (!sourceTableId || dataLoading) return;

    // Clear existing timer
    if (autoRefreshTimer.current) {
      clearTimeout(autoRefreshTimer.current);
    }

    // Set new timer for auto-refresh (500ms debounce)
    autoRefreshTimer.current = setTimeout(() => {
      // Only auto-execute if we have a valid query configuration
      if (sourceTableId && (selectedColumns.length > 0 || aggregations.length > 0)) {
        executeQuery();
      }
    }, 500);

    return () => {
      if (autoRefreshTimer.current) {
        clearTimeout(autoRefreshTimer.current);
      }
    };
  }, [
    sourceTableId,
    selectedColumns,
    filters,
    aggregations,
    groupByColumns,
    orderByItems,
    limit,
    dataLoading,
  ]);

  // Handlers
  const handleSelectTable = useCallback((tableId: TableId, _tableName: string) => {
    setSourceTableId(tableId);
    setJoins([]);
    setSelectedColumns([]);
    setFilters([]);
    setAggregations([]);
    setGroupByColumns([]);
    setOrderByItems([]);
    setQueryResult(null);
  }, []);

  const handleAddJoin = useCallback(
    (relationshipId: RelationshipId, joinType: JoinType) => {
      const relationship = relationships.find((r: Relationship) => r.id === relationshipId);
      if (!relationship || !sourceTableId) return;

      const targetTableId =
        relationship.sourceTableId === sourceTableId
          ? relationship.targetTableId
          : relationship.sourceTableId;

      const targetTable = tables.find((t: Table) => t.id === targetTableId);
      if (!targetTable) return;

      const join = Join.create(
        relationshipId,
        TableReference.create(targetTable.id, targetTable.name.value),
        joinType
      );

      setJoins((prev) => [...prev, { join, relationship, targetTable }]);
    },
    [relationships, tables, sourceTableId]
  );

  const handleRemoveJoin = useCallback((relationshipId: RelationshipId) => {
    setJoins((prev) => prev.filter((j) => j.join.relationshipId !== relationshipId));
  }, []);

  const handleToggleColumn = useCallback((col: ColumnWithTable) => {
    setSelectedColumns((prev) => {
      const exists = prev.some(
        (c) => c.column.name.value === col.column.name.value && c.tableId === col.tableId
      );
      if (exists) {
        return prev.filter(
          (c) => !(c.column.name.value === col.column.name.value && c.tableId === col.tableId)
        );
      }
      return [...prev, col];
    });
  }, []);

  const handleSelectAllColumns = useCallback(() => {
    setSelectedColumns(availableColumns);
  }, [availableColumns]);

  const handleClearColumns = useCallback(() => {
    setSelectedColumns([]);
  }, []);

  const handleAddFilter = useCallback((filter: Filter) => {
    setFilters((prev) => [...prev, filter]);
  }, []);

  const handleUpdateFilter = useCallback((filterId: string, filter: Filter) => {
    setFilters((prev) => prev.map((f) => (f.id === filterId ? filter : f)));
  }, []);

  const handleRemoveFilter = useCallback((filterId: string) => {
    setFilters((prev) => prev.filter((f) => f.id !== filterId));
  }, []);

  const handleReorderFilters = useCallback((fromIndex: number, toIndex: number) => {
    setFilters((prev) => {
      const newFilters = [...prev];
      const [removed] = newFilters.splice(fromIndex, 1);
      newFilters.splice(toIndex, 0, removed);
      return newFilters;
    });
  }, []);

  const handleAddAggregation = useCallback((agg: Aggregation) => {
    setAggregations((prev) => [...prev, agg]);
  }, []);

  const handleUpdateAggregation = useCallback((aggId: string, agg: Aggregation) => {
    setAggregations((prev) => prev.map((a) => (a.id === aggId ? agg : a)));
  }, []);

  const handleRemoveAggregation = useCallback((aggId: string) => {
    setAggregations((prev) => prev.filter((a) => a.id !== aggId));
  }, []);

  const handleAddGroupBy = useCallback((col: ColumnReference) => {
    setGroupByColumns((prev) => [...prev, col]);
  }, []);

  const handleRemoveGroupBy = useCallback((columnName: string, tableId: string) => {
    setGroupByColumns((prev) =>
      prev.filter((c) => !(c.columnName === columnName && c.tableId === tableId))
    );
  }, []);

  const handleReorderGroupBy = useCallback((fromIndex: number, toIndex: number) => {
    setGroupByColumns((prev) => {
      const newColumns = [...prev];
      const [removed] = newColumns.splice(fromIndex, 1);
      newColumns.splice(toIndex, 0, removed);
      return newColumns;
    });
  }, []);

  const handleCopySql = useCallback(() => {
    navigator.clipboard.writeText(sqlPreview);
    toast.success('SQL copied to clipboard');
  }, [sqlPreview]);

  const handleClear = useCallback(() => {
    setSourceTableId(null);
    setJoins([]);
    setSelectedColumns([]);
    setFilters([]);
    setAggregations([]);
    setGroupByColumns([]);
    setOrderByItems([]);
    setLimit(100);
    setQueryResult(null);
    setError(null);
    setCurrentQuery(null);
    setQueryName('');
    setQueryDescription('');
  }, []);

  // Order By handlers
  const handleAddOrderBy = useCallback((orderBy: OrderBy) => {
    setOrderByItems((prev) => [...prev, orderBy]);
  }, []);

  const handleUpdateOrderBy = useCallback((index: number, orderBy: OrderBy) => {
    setOrderByItems((prev) => prev.map((item, i) => (i === index ? orderBy : item)));
  }, []);

  const handleRemoveOrderBy = useCallback((index: number) => {
    setOrderByItems((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleReorderOrderBy = useCallback((fromIndex: number, toIndex: number) => {
    setOrderByItems((prev) => {
      const newItems = [...prev];
      const [removed] = newItems.splice(fromIndex, 1);
      newItems.splice(toIndex, 0, removed);
      return newItems;
    });
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      const isMod = e.metaKey || e.ctrlKey;

      // Cmd/Ctrl+Enter: Run query
      if (isMod && e.key === 'Enter') {
        e.preventDefault();
        if (sourceTableId && !isLoading) {
          executeQuery();
        }
      }

      // Cmd/Ctrl+S: Save query
      if (isMod && e.key === 's') {
        e.preventDefault();
        if (sourceTableId) {
          setIsSaveDialogOpen(true);
        }
      }

      // Cmd/Ctrl+Z: Undo
      if (isMod && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      }

      // Cmd/Ctrl+Shift+Z: Redo
      if (isMod && e.shiftKey && e.key === 'z') {
        e.preventDefault();
        handleRedo();
      }

      // Cmd/Ctrl+Shift+C: Copy SQL
      if (isMod && e.shiftKey && e.key === 'c') {
        e.preventDefault();
        if (sqlPreview) {
          navigator.clipboard.writeText(sqlPreview);
          toast.success('SQL copied to clipboard');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sourceTableId, isLoading, executeQuery, sqlPreview, handleUndo, handleRedo]);

  // Save query handler
  const handleSaveQuery = useCallback(
    async (name: string, description: string) => {
      const query = buildQuery(name, description);
      if (!query) {
        throw new Error('Please select a source table');
      }

      const db = getDuckDBService();
      const queryRepository = getDuckDBQueryRepository(db);

      if (currentQuery) {
        // Update existing query
        currentQuery.rename(name);
        currentQuery.setDescription(description);

        // Update all query properties from current state
        currentQuery.setSelectedColumns(
          selectedColumns.map((col) =>
            ColumnSelection.create(ColumnReference.create(col.tableId, col.column.name.value))
          )
        );
        currentQuery.setFilters(filters);
        currentQuery.setAggregations(aggregations);
        currentQuery.setGroupBy(groupByColumns);
        currentQuery.setOrderBy(orderByItems);
        currentQuery.setLimit(limit);

        await queryRepository.save(currentQuery);
        setQueryName(name);
        setQueryDescription(description);
        toast.success('Query updated successfully');
      } else {
        // Create new query
        await queryRepository.save(query);
        setCurrentQuery(query);
        setQueryName(name);
        setQueryDescription(description);
        toast.success('Query saved successfully');
        // Navigate to edit mode with the new ID
        navigate(`/query-builder/${query.id}`, { replace: true });
      }
    },
    [
      buildQuery,
      currentQuery,
      selectedColumns,
      filters,
      aggregations,
      groupByColumns,
      orderByItems,
      limit,
      navigate,
    ]
  );

  // Show loading state while loading initial data
  if (dataLoading) {
    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {isNew ? 'New Query' : 'Edit Query'}
          </h1>
          <p className="text-sm text-muted-foreground">
            Build queries visually without writing SQL
          </p>
        </div>
        <div className="flex h-[400px] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Breadcrumb Navigation */}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to="/queries">Queries</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator>
            <ChevronRight className="h-4 w-4" />
          </BreadcrumbSeparator>
          <BreadcrumbItem>
            <BreadcrumbPage>{currentQuery ? queryName : 'New Query'}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {currentQuery ? `Edit: ${queryName}` : 'New Query'}
          </h1>
          <p className="text-sm text-muted-foreground">
            Build queries visually without writing SQL
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Undo/Redo */}
          <div className="flex items-center border rounded-md">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleUndo}
                  disabled={undoStack.length === 0}
                  className="rounded-r-none"
                >
                  <Undo2 className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Undo (Cmd+Z)</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleRedo}
                  disabled={redoStack.length === 0}
                  className="rounded-l-none border-l"
                >
                  <Redo2 className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Redo (Cmd+Shift+Z)</TooltipContent>
            </Tooltip>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center border rounded-md">
            <Toggle
              pressed={viewMode === 'simple'}
              onPressedChange={() => handleViewModeChange('simple')}
              className="rounded-r-none data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
              size="sm"
            >
              Simple
            </Toggle>
            <Toggle
              pressed={viewMode === 'advanced'}
              onPressedChange={() => handleViewModeChange('advanced')}
              className="rounded-l-none border-l data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
              size="sm"
            >
              Advanced
            </Toggle>
          </div>

          {/* Query History */}
          <QueryHistorySidebar
            history={queryHistory}
            onRestoreEntry={handleRestoreFromHistory}
            onClearHistory={handleClearHistory}
          />

          <Button variant="outline" onClick={handleClear}>
            <X className="mr-2 h-4 w-4" />
            Clear
          </Button>
          <Button
            variant="outline"
            onClick={() => setIsSaveDialogOpen(true)}
            disabled={!sourceTableId}
          >
            <Save className="mr-2 h-4 w-4" />
            {currentQuery ? 'Update' : 'Save'}
          </Button>
          <Button
            onClick={() => {
              if (sourceTable) {
                addToQueryHistory(sourceTable.name.value);
              }
              executeQuery();
            }}
            disabled={!sourceTableId || isLoading}
          >
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Play className="mr-2 h-4 w-4" />
            )}
            Run Query
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left Panel - Query Configuration */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Source Table</CardTitle>
            </CardHeader>
            <CardContent>
              <TableSelector
                tables={tables}
                selectedTableId={sourceTableId}
                onSelectTable={handleSelectTable}
                placeholder="Select a table to query..."
              />
            </CardContent>
          </Card>

          {sourceTableId && (
            <>
              {/* Joins - Advanced mode only */}
              {viewMode === 'advanced' && (
                <Card>
                  <CardContent className="pt-4">
                    <JoinPanel
                      joins={joins}
                      availableRelationships={relationships}
                      availableTables={tables}
                      sourceTableId={sourceTableId}
                      onAddJoin={() => setIsJoinDialogOpen(true)}
                      onRemoveJoin={handleRemoveJoin}
                      onChangeJoinType={() => {}}
                    />
                  </CardContent>
                </Card>
              )}

              {/* Columns - Always shown */}
              <Card>
                <CardContent className="pt-4">
                  <h4 className="text-sm font-medium mb-3">Columns</h4>
                  <ColumnSelector
                    tables={sourceTable ? [sourceTable, ...joins.map((j) => j.targetTable)] : []}
                    selectedColumns={selectedColumns}
                    onToggleColumn={handleToggleColumn}
                    onSelectAll={handleSelectAllColumns}
                    onClearAll={handleClearColumns}
                  />
                </CardContent>
              </Card>

              {/* Filters - Always shown */}
              <Card>
                <CardContent className="pt-4">
                  <FilterBuilder
                    filters={filters}
                    columns={availableColumns}
                    logicalOperator={logicalOperator}
                    onAddFilter={handleAddFilter}
                    onUpdateFilter={handleUpdateFilter}
                    onRemoveFilter={handleRemoveFilter}
                    onChangeLogicalOperator={setLogicalOperator}
                    onReorderFilters={handleReorderFilters}
                  />
                </CardContent>
              </Card>

              {/* Aggregations - Advanced mode only */}
              {viewMode === 'advanced' && (
                <Card>
                  <CardContent className="pt-4">
                    <AggregationBuilder
                      aggregations={aggregations}
                      columns={availableColumns}
                      onAddAggregation={handleAddAggregation}
                      onUpdateAggregation={handleUpdateAggregation}
                      onRemoveAggregation={handleRemoveAggregation}
                    />
                  </CardContent>
                </Card>
              )}

              {/* Group By - Advanced mode only, when aggregations exist */}
              {viewMode === 'advanced' && aggregations.length > 0 && (
                <Card>
                  <CardContent className="pt-4">
                    <GroupByBuilder
                      groupByColumns={groupByColumns}
                      columns={availableColumns}
                      selectedColumns={selectedColumns}
                      onAddGroupBy={handleAddGroupBy}
                      onRemoveGroupBy={handleRemoveGroupBy}
                      onReorderGroupBy={handleReorderGroupBy}
                      hasAggregations={aggregations.length > 0}
                    />
                  </CardContent>
                </Card>
              )}

              {/* Order By - Advanced mode only */}
              {viewMode === 'advanced' && (
                <Card>
                  <CardContent className="pt-4">
                    <OrderByBuilder
                      orderByItems={orderByItems}
                      columns={availableColumns}
                      aggregations={aggregations}
                      onAddOrderBy={handleAddOrderBy}
                      onUpdateOrderBy={handleUpdateOrderBy}
                      onRemoveOrderBy={handleRemoveOrderBy}
                      onReorderOrderBy={handleReorderOrderBy}
                    />
                  </CardContent>
                </Card>
              )}

              {/* Simple mode hint */}
              {viewMode === 'simple' && (
                <div className="text-xs text-muted-foreground text-center py-2">
                  Switch to Advanced mode for joins, aggregations, and sorting options
                </div>
              )}
            </>
          )}
        </div>

        {/* Right Panel - Results */}
        <div className="space-y-4">
          {/* Results Preview */}
          <Card className="min-h-[400px]">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Results Preview</CardTitle>
                <div className="flex items-center gap-2">
                  {queryResult && queryResult.rows.length > 0 && (
                    <Button variant="outline" size="sm" onClick={handleExportCsv} className="h-7">
                      <Download className="mr-1 h-3 w-3" />
                      Export CSV
                    </Button>
                  )}
                  {queryResult && (
                    <span className="text-sm text-muted-foreground">
                      {queryResult.rowCount} rows
                      {queryResult.truncated && ' (truncated)'}
                      {' • '}
                      {queryResult.executionTime.toFixed(0)}ms
                    </span>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {error && (
                <div className="rounded-md bg-destructive/10 p-4 text-sm text-destructive">
                  {error}
                </div>
              )}

              {!error && !queryResult && !isLoading && (
                <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">
                  {sourceTableId ? 'Click "Run Query" to see results' : 'Select a table to begin'}
                </div>
              )}

              {isLoading && (
                <div className="flex h-[300px] items-center justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              )}

              {queryResult && queryResult.rows.length > 0 && (
                <ScrollArea className="h-[350px]">
                  <UITable>
                    <TableHeader>
                      <TableRow>
                        {queryResult.columns.map((col) => (
                          <TableHead
                            key={col.name}
                            className="cursor-pointer hover:bg-muted/50 select-none"
                            onClick={() => handleResultColumnSort(col.name)}
                          >
                            <div className="flex items-center gap-1">
                              {col.name}
                              {resultSortColumn === col.name &&
                                (resultSortDirection === 'asc' ? (
                                  <ArrowUp className="h-3 w-3" />
                                ) : (
                                  <ArrowDown className="h-3 w-3" />
                                ))}
                            </div>
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortedResults.map((row, i) => (
                        <TableRow key={i}>
                          {queryResult.columns.map((col) => (
                            <TableCell key={col.name}>{formatCellValue(row[col.name])}</TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </UITable>
                </ScrollArea>
              )}

              {queryResult && queryResult.rows.length === 0 && (
                <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">
                  No results found
                </div>
              )}
            </CardContent>
          </Card>

          {/* SQL Preview */}
          <Collapsible open={showSqlPreview} onOpenChange={setShowSqlPreview}>
            <Card>
              <CardHeader className="pb-3">
                <CollapsibleTrigger asChild>
                  <div className="flex cursor-pointer items-center justify-between">
                    <CardTitle className="text-base">SQL Preview</CardTitle>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopySql();
                        }}
                        disabled={!sqlPreview}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      {showSqlPreview ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </div>
                  </div>
                </CollapsibleTrigger>
              </CardHeader>
              <CollapsibleContent>
                <CardContent>
                  <pre className="overflow-x-auto rounded-md bg-muted p-4 text-sm">
                    <code>
                      <SqlHighlight sql={sqlPreview || '-- Select a table to see SQL'} />
                    </code>
                  </pre>
                </CardContent>
              </CollapsibleContent>
            </Card>
          </Collapsible>
        </div>
      </div>

      {/* Join Dialog */}
      {sourceTableId && (
        <JoinDialog
          open={isJoinDialogOpen}
          onOpenChange={setIsJoinDialogOpen}
          sourceTableId={sourceTableId}
          relationships={relationships}
          tables={tables}
          existingJoinRelationshipIds={joins.map((j) => j.join.relationshipId)}
          onAddJoin={handleAddJoin}
        />
      )}

      {/* Save Query Dialog */}
      <SaveQueryDialog
        open={isSaveDialogOpen}
        onOpenChange={setIsSaveDialogOpen}
        onSave={handleSaveQuery}
        initialName={queryName}
        initialDescription={queryDescription}
        isUpdate={!!currentQuery}
      />
    </div>
  );
}

/**
 * Format a cell value for display
 */
function formatCellValue(value: unknown): string {
  if (value === null || value === undefined) {
    return '-';
  }
  if (value instanceof Date) {
    return value.toLocaleString();
  }
  if (typeof value === 'object') {
    return JSON.stringify(value);
  }
  return String(value);
}

/**
 * SQL Syntax Highlighting Component
 * Highlights SQL keywords, strings, numbers, and comments
 */
function SqlHighlight({ sql }: { sql: string }): React.ReactElement {
  const highlightedParts = useMemo(() => {
    const parts: {
      text: string;
      type: 'keyword' | 'string' | 'number' | 'comment' | 'function' | 'default';
    }[] = [];

    // SQL keywords
    const keywords = [
      'SELECT',
      'FROM',
      'WHERE',
      'AND',
      'OR',
      'NOT',
      'IN',
      'IS',
      'NULL',
      'LIKE',
      'BETWEEN',
      'JOIN',
      'INNER',
      'LEFT',
      'RIGHT',
      'OUTER',
      'ON',
      'GROUP',
      'BY',
      'ORDER',
      'ASC',
      'DESC',
      'LIMIT',
      'OFFSET',
      'AS',
      'DISTINCT',
      'COUNT',
      'SUM',
      'AVG',
      'MIN',
      'MAX',
      'HAVING',
      'UNION',
      'INSERT',
      'UPDATE',
      'DELETE',
      'CREATE',
      'DROP',
      'ALTER',
      'TABLE',
      'TRUE',
      'FALSE',
      'CASE',
      'WHEN',
      'THEN',
      'ELSE',
      'END',
    ];

    // Aggregate functions
    const functions = [
      'COUNT',
      'SUM',
      'AVG',
      'MIN',
      'MAX',
      'MEDIAN',
      'STDDEV',
      'VARIANCE',
      'QUANTILE_CONT',
      'APPROX_QUANTILE',
      'APPROX_COUNT_DISTINCT',
      'COUNT_DISTINCT',
    ];

    // Simple tokenizer - regex based
    const tokenRegex =
      /('(?:[^'\\]|\\.)*')|("(?:[^"\\]|\\.)*")|(--[^\n]*)|(\b\d+(?:\.\d+)?\b)|(\b[A-Z_][A-Z0-9_]*\b)|(\S+)/gi;

    let match;
    let lastIndex = 0;

    while ((match = tokenRegex.exec(sql)) !== null) {
      // Add any whitespace before the match
      if (match.index > lastIndex) {
        parts.push({ text: sql.slice(lastIndex, match.index), type: 'default' });
      }

      const token = match[0];
      const upperToken = token.toUpperCase();

      if (match[1] || match[2]) {
        // String literal
        parts.push({ text: token, type: 'string' });
      } else if (match[3]) {
        // Comment
        parts.push({ text: token, type: 'comment' });
      } else if (match[4]) {
        // Number
        parts.push({ text: token, type: 'number' });
      } else if (match[5]) {
        // Potential keyword or function
        if (functions.includes(upperToken)) {
          parts.push({ text: token, type: 'function' });
        } else if (keywords.includes(upperToken)) {
          parts.push({ text: token, type: 'keyword' });
        } else {
          parts.push({ text: token, type: 'default' });
        }
      } else {
        parts.push({ text: token, type: 'default' });
      }

      lastIndex = tokenRegex.lastIndex;
    }

    // Add any remaining text
    if (lastIndex < sql.length) {
      parts.push({ text: sql.slice(lastIndex), type: 'default' });
    }

    return parts;
  }, [sql]);

  return (
    <>
      {highlightedParts.map((part, i) => {
        let className = '';
        switch (part.type) {
          case 'keyword':
            className = 'text-blue-600 dark:text-blue-400 font-semibold';
            break;
          case 'function':
            className = 'text-purple-600 dark:text-purple-400';
            break;
          case 'string':
            className = 'text-green-600 dark:text-green-400';
            break;
          case 'number':
            className = 'text-orange-600 dark:text-orange-400';
            break;
          case 'comment':
            className = 'text-gray-500 dark:text-gray-400 italic';
            break;
          default:
            className = '';
        }
        return className ? (
          <span key={i} className={className}>
            {part.text}
          </span>
        ) : (
          <React.Fragment key={i}>{part.text}</React.Fragment>
        );
      })}
    </>
  );
}
