/**
 * useQueryBuilderState Hook
 *
 * Comprehensive state management for the query builder with:
 * - Undo/Redo support
 * - Auto-refresh with debouncing
 * - Auto-save draft to localStorage
 * - Query history tracking
 */

import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

import type { Table, Relationship } from '@domain/data-management/entities';
import {
  Query,
  Filter,
  Aggregation,
  OrderBy,
  ColumnReference,
  LogicalOperator,
} from '@domain/query';
import { TableId } from '@domain/shared';

import type { ColumnWithTable } from '@presentation/features/query-builder';
import type { JoinInfo } from '@presentation/features/query-builder';

// ============================================================================
// Types
// ============================================================================

export interface QueryBuilderSnapshot {
  sourceTableId: TableId | null;
  joins: JoinInfo[];
  selectedColumns: ColumnWithTable[];
  filters: Filter[];
  aggregations: Aggregation[];
  groupByColumns: ColumnReference[];
  orderByItems: OrderBy[];
  limit: number | null;
  logicalOperator: LogicalOperator;
}

export interface QueryHistoryEntry {
  id: string;
  timestamp: Date;
  sourceTableName: string;
  filterCount: number;
  aggregationCount: number;
  snapshot: QueryBuilderSnapshot;
}

interface UseQueryBuilderStateOptions {
  /** Debounce delay for auto-refresh (ms) */
  autoRefreshDelay?: number;
  /** Maximum undo history size */
  maxHistorySize?: number;
  /** LocalStorage key for draft */
  draftKey?: string;
  /** Callback when state changes (for auto-refresh) */
  onStateChange?: () => void;
}

interface UseQueryBuilderStateReturn {
  // State
  state: QueryBuilderSnapshot;
  // View mode
  viewMode: 'simple' | 'advanced';
  setViewMode: (mode: 'simple' | 'advanced') => void;
  // State setters
  setSourceTableId: (id: TableId | null) => void;
  setJoins: (joins: JoinInfo[]) => void;
  setSelectedColumns: (columns: ColumnWithTable[]) => void;
  setFilters: (filters: Filter[]) => void;
  setAggregations: (aggregations: Aggregation[]) => void;
  setGroupByColumns: (columns: ColumnReference[]) => void;
  setOrderByItems: (items: OrderBy[]) => void;
  setLimit: (limit: number | null) => void;
  setLogicalOperator: (operator: LogicalOperator) => void;
  // Undo/Redo
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  // History
  history: QueryHistoryEntry[];
  addToHistory: (tableName: string) => void;
  restoreFromHistory: (entry: QueryHistoryEntry) => void;
  clearHistory: () => void;
  // Draft
  hasDraft: boolean;
  saveDraft: () => void;
  loadDraft: () => boolean;
  clearDraft: () => void;
  // Reset
  reset: () => void;
  // Load from Query entity
  loadFromQuery: (query: Query, tables: Table[], relationships: Relationship[]) => void;
  // URL state sync
  syncToUrl: () => void;
}

// ============================================================================
// Constants
// ============================================================================

const DRAFT_KEY_PREFIX = 'query-builder-draft';
const HISTORY_KEY = 'query-builder-history';
const VIEW_MODE_KEY = 'query-builder-view-mode';
const MAX_HISTORY_ENTRIES = 10;

const INITIAL_STATE: QueryBuilderSnapshot = {
  sourceTableId: null,
  joins: [],
  selectedColumns: [],
  filters: [],
  aggregations: [],
  groupByColumns: [],
  orderByItems: [],
  limit: 100,
  logicalOperator: LogicalOperator.AND,
};

// ============================================================================
// Hook
// ============================================================================

export function useQueryBuilderState(
  options: UseQueryBuilderStateOptions = {}
): UseQueryBuilderStateReturn {
  const {
    autoRefreshDelay = 500,
    maxHistorySize = 50,
    draftKey = DRAFT_KEY_PREFIX,
    onStateChange,
  } = options;

  const [searchParams, setSearchParams] = useSearchParams();

  // Current state
  const [state, setState] = useState<QueryBuilderSnapshot>(INITIAL_STATE);

  // View mode (simple vs advanced)
  const [viewMode, setViewModeInternal] = useState<'simple' | 'advanced'>(() => {
    const saved = localStorage.getItem(VIEW_MODE_KEY);
    return saved === 'simple' ? 'simple' : 'advanced';
  });

  // Undo/Redo stacks
  const [undoStack, setUndoStack] = useState<QueryBuilderSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<QueryBuilderSnapshot[]>([]);

  // Query history
  const [history, setHistory] = useState<QueryHistoryEntry[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_KEY);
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

  // Refs for debouncing
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLoadingRef = useRef(false);

  // Save view mode preference
  const setViewMode = useCallback((mode: 'simple' | 'advanced') => {
    setViewModeInternal(mode);
    localStorage.setItem(VIEW_MODE_KEY, mode);
  }, []);

  // Push current state to undo stack before making changes
  const pushToUndoStack = useCallback(
    (currentState: QueryBuilderSnapshot) => {
      setUndoStack((prev) => {
        const newStack = [...prev, currentState];
        // Limit history size
        if (newStack.length > maxHistorySize) {
          return newStack.slice(-maxHistorySize);
        }
        return newStack;
      });
      // Clear redo stack when new action is taken
      setRedoStack([]);
    },
    [maxHistorySize]
  );

  // Create state setter that manages undo stack
  const createStateSetter = useCallback(
    <K extends keyof QueryBuilderSnapshot>(key: K, value: QueryBuilderSnapshot[K]) => {
      setState((prev) => {
        // Don't track if loading from query/draft
        if (!isLoadingRef.current) {
          pushToUndoStack(prev);
        }
        return { ...prev, [key]: value };
      });
    },
    [pushToUndoStack]
  );

  // Individual setters (setSourceTableId is replaced by handleSourceTableChange below)
  const setJoins = useCallback(
    (value: JoinInfo[]) => createStateSetter('joins', value),
    [createStateSetter]
  );
  const setSelectedColumns = useCallback(
    (value: ColumnWithTable[]) => createStateSetter('selectedColumns', value),
    [createStateSetter]
  );
  const setFilters = useCallback(
    (value: Filter[]) => createStateSetter('filters', value),
    [createStateSetter]
  );
  const setAggregations = useCallback(
    (value: Aggregation[]) => createStateSetter('aggregations', value),
    [createStateSetter]
  );
  const setGroupByColumns = useCallback(
    (value: ColumnReference[]) => createStateSetter('groupByColumns', value),
    [createStateSetter]
  );
  const setOrderByItems = useCallback(
    (value: OrderBy[]) => createStateSetter('orderByItems', value),
    [createStateSetter]
  );
  const setLimit = useCallback(
    (value: number | null) => createStateSetter('limit', value),
    [createStateSetter]
  );
  const setLogicalOperator = useCallback(
    (value: LogicalOperator) => createStateSetter('logicalOperator', value),
    [createStateSetter]
  );

  // Handle source table change - reset dependent state
  const handleSourceTableChange = useCallback(
    (id: TableId | null) => {
      setState((prev) => {
        if (!isLoadingRef.current) {
          pushToUndoStack(prev);
        }
        return {
          ...INITIAL_STATE,
          sourceTableId: id,
        };
      });
    },
    [pushToUndoStack]
  );

  // Undo
  const undo = useCallback(() => {
    if (undoStack.length === 0) return;

    const previousState = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev, state]);
    setState(previousState);
  }, [undoStack, state]);

  // Redo
  const redo = useCallback(() => {
    if (redoStack.length === 0) return;

    const nextState = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev, state]);
    setState(nextState);
  }, [redoStack, state]);

  // Add to query history
  const addToHistory = useCallback(
    (tableName: string) => {
      const entry: QueryHistoryEntry = {
        id: crypto.randomUUID(),
        timestamp: new Date(),
        sourceTableName: tableName,
        filterCount: state.filters.length,
        aggregationCount: state.aggregations.length,
        snapshot: { ...state },
      };

      setHistory((prev) => {
        const newHistory = [entry, ...prev].slice(0, MAX_HISTORY_ENTRIES);
        // Save to localStorage
        try {
          localStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory));
        } catch {
          // Ignore storage errors
        }
        return newHistory;
      });
    },
    [state]
  );

  // Restore from history
  const restoreFromHistory = useCallback((entry: QueryHistoryEntry) => {
    isLoadingRef.current = true;
    setState(entry.snapshot);
    isLoadingRef.current = false;
  }, []);

  // Clear history
  const clearHistory = useCallback(() => {
    setHistory([]);
    localStorage.removeItem(HISTORY_KEY);
  }, []);

  // Check if draft exists
  const hasDraft = useMemo(() => {
    try {
      return localStorage.getItem(draftKey) !== null;
    } catch {
      return false;
    }
  }, [draftKey]);

  // Save draft to localStorage
  const saveDraft = useCallback(() => {
    try {
      // We need to serialize the state, but JoinInfo contains complex objects
      // For now, save a simplified version
      const draftData = {
        sourceTableId: state.sourceTableId,
        // Note: joins, columns require special handling - storing IDs only
        filterCount: state.filters.length,
        aggregationCount: state.aggregations.length,
        limit: state.limit,
        timestamp: new Date().toISOString(),
      };
      localStorage.setItem(draftKey, JSON.stringify(draftData));
    } catch {
      // Ignore storage errors
    }
  }, [state, draftKey]);

  // Load draft from localStorage
  const loadDraft = useCallback((): boolean => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.sourceTableId) {
          isLoadingRef.current = true;
          setState((prev) => ({
            ...prev,
            sourceTableId: parsed.sourceTableId,
            limit: parsed.limit ?? 100,
          }));
          isLoadingRef.current = false;
          return true;
        }
      }
    } catch {
      // Ignore parse errors
    }
    return false;
  }, [draftKey]);

  // Clear draft
  const clearDraft = useCallback(() => {
    try {
      localStorage.removeItem(draftKey);
    } catch {
      // Ignore errors
    }
  }, [draftKey]);

  // Reset state
  const reset = useCallback(() => {
    pushToUndoStack(state);
    setState(INITIAL_STATE);
    clearDraft();
  }, [pushToUndoStack, state, clearDraft]);

  // Load from Query entity
  const loadFromQuery = useCallback(
    (query: Query, tables: Table[], relationships: Relationship[]) => {
      isLoadingRef.current = true;

      const restoredState: QueryBuilderSnapshot = {
        sourceTableId: query.sourceTable.tableId as TableId,
        joins: [],
        selectedColumns: [],
        filters: [...query.filters],
        aggregations: [...query.aggregations],
        groupByColumns: [...query.groupBy],
        orderByItems: [...query.orderBy],
        limit: query.limit,
        logicalOperator: LogicalOperator.AND,
      };

      // Restore joins
      for (const join of query.joins) {
        const relationship = relationships.find((r) => r.id === join.relationshipId);
        const targetTable = tables.find((t) => t.id === join.targetTable.tableId);
        if (relationship && targetTable) {
          restoredState.joins.push({ join, relationship, targetTable });
        }
      }

      // Restore selected columns
      for (const selection of query.selectedColumns) {
        const table = tables.find((t) => t.id === selection.column.tableId);
        if (table) {
          const column = table.columns.find((c) => c.name.value === selection.column.columnName);
          if (column) {
            restoredState.selectedColumns.push({
              column,
              tableId: table.id,
              tableName: table.name.value,
            });
          }
        }
      }

      setState(restoredState);
      isLoadingRef.current = false;
    },
    []
  );

  // Sync view mode to URL
  const syncToUrl = useCallback(() => {
    const newParams = new URLSearchParams(searchParams);
    if (state.sourceTableId) {
      newParams.set('table', state.sourceTableId);
    } else {
      newParams.delete('table');
    }
    newParams.set('mode', viewMode);
    setSearchParams(newParams, { replace: true });
  }, [searchParams, setSearchParams, state.sourceTableId, viewMode]);

  // Auto-refresh effect
  useEffect(() => {
    if (!onStateChange) return;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      onStateChange();
    }, autoRefreshDelay);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [
    state.sourceTableId,
    state.filters,
    state.aggregations,
    state.groupByColumns,
    state.orderByItems,
    state.limit,
    state.selectedColumns,
    state.joins,
    autoRefreshDelay,
    onStateChange,
  ]);

  // Auto-save draft on changes
  useEffect(() => {
    if (state.sourceTableId) {
      saveDraft();
    }
  }, [state, saveDraft]);

  // Load view mode from URL on mount
  useEffect(() => {
    const modeParam = searchParams.get('mode');
    if (modeParam === 'simple' || modeParam === 'advanced') {
      setViewModeInternal(modeParam);
    }
    const tableParam = searchParams.get('table');
    if (tableParam && !state.sourceTableId) {
      setState((prev) => ({ ...prev, sourceTableId: tableParam as TableId }));
    }
  }, []); // Only on mount

  return {
    state,
    viewMode,
    setViewMode,
    setSourceTableId: handleSourceTableChange,
    setJoins,
    setSelectedColumns,
    setFilters,
    setAggregations,
    setGroupByColumns,
    setOrderByItems,
    setLimit,
    setLogicalOperator,
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
    undo,
    redo,
    history,
    addToHistory,
    restoreFromHistory,
    clearHistory,
    hasDraft,
    saveDraft,
    loadDraft,
    clearDraft,
    reset,
    loadFromQuery,
    syncToUrl,
  };
}
