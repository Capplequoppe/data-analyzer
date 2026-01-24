/**
 * DashboardBuilderPage Component
 *
 * Main page for creating and editing dashboards.
 * Allows users to add charts to a grid layout and configure dashboard settings.
 */

import {
  ArrowLeft,
  ChevronRight,
  Clipboard,
  ClipboardPaste,
  Columns,
  Copy,
  Eye,
  EyeOff,
  Grid2X2,
  Grid3X3,
  GripVertical,
  LayoutGrid,
  LayoutTemplate,
  Loader2,
  Lock,
  PanelLeft,
  Plus,
  Redo2,
  Save,
  Search,
  Square,
  Undo2,
  Unlock,
  X,
} from 'lucide-react';
import * as React from 'react';
import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';

import { Dashboard, DashboardLayout } from '@domain/dashboard';
import type { Relationship } from '@domain/data-management/entities';
import type { ChartId } from '@domain/shared';
import { Chart, CHART_TYPE_INFO } from '@domain/visualization';

import { QueryExecutionService } from '@application/services';

import {
  getDuckDBService,
  DuckDBTableRepository,
  getDuckDBRelationshipRepository,
} from '@infrastructure/persistence';
import { DuckDBSqlGenerator } from '@infrastructure/query';

import { ChartRenderer } from '@presentation/components/charts';
import { DashboardGrid, type ChartData } from '@presentation/components/dashboard';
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
  Badge,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  ScrollArea,
  Skeleton,
  Slider,
  Textarea,
} from '@presentation/components/ui';
import { useTheme } from '@presentation/hooks';
import {
  useChartsStore,
  useDashboardsStore,
  useDashboardById,
  useSavedQueriesStore,
} from '@presentation/stores';

/**
 * Layout template definitions
 */
interface LayoutTemplateItem {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface LayoutTemplate {
  id: string;
  name: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  items: LayoutTemplateItem[];
  minCharts: number;
}

const LAYOUT_TEMPLATES: LayoutTemplate[] = [
  {
    id: 'single',
    name: 'Single',
    description: 'One full-width chart',
    icon: Square,
    minCharts: 1,
    items: [{ x: 0, y: 0, w: 12, h: 4 }],
  },
  {
    id: '2-column',
    name: '2 Column',
    description: 'Two charts side by side',
    icon: Columns,
    minCharts: 2,
    items: [
      { x: 0, y: 0, w: 6, h: 4 },
      { x: 6, y: 0, w: 6, h: 4 },
    ],
  },
  {
    id: '2x2',
    name: '2x2 Grid',
    description: 'Four equal charts in a grid',
    icon: Grid2X2,
    minCharts: 4,
    items: [
      { x: 0, y: 0, w: 6, h: 3 },
      { x: 6, y: 0, w: 6, h: 3 },
      { x: 0, y: 3, w: 6, h: 3 },
      { x: 6, y: 3, w: 6, h: 3 },
    ],
  },
  {
    id: '3-across',
    name: '3 Across',
    description: 'Three charts in a row',
    icon: Grid3X3,
    minCharts: 3,
    items: [
      { x: 0, y: 0, w: 4, h: 4 },
      { x: 4, y: 0, w: 4, h: 4 },
      { x: 8, y: 0, w: 4, h: 4 },
    ],
  },
  {
    id: 'sidebar-left',
    name: 'Sidebar Left',
    description: 'Large chart with sidebar on left',
    icon: PanelLeft,
    minCharts: 2,
    items: [
      { x: 0, y: 0, w: 4, h: 6 },
      { x: 4, y: 0, w: 8, h: 6 },
    ],
  },
  {
    id: 'hero-2-under',
    name: 'Hero + 2',
    description: 'Large chart on top, two below',
    icon: LayoutTemplate,
    minCharts: 3,
    items: [
      { x: 0, y: 0, w: 12, h: 4 },
      { x: 0, y: 4, w: 6, h: 3 },
      { x: 6, y: 4, w: 6, h: 3 },
    ],
  },
  {
    id: 'hero-3-under',
    name: 'Hero + 3',
    description: 'Large chart on top, three below',
    icon: LayoutTemplate,
    minCharts: 4,
    items: [
      { x: 0, y: 0, w: 12, h: 4 },
      { x: 0, y: 4, w: 4, h: 3 },
      { x: 4, y: 4, w: 4, h: 3 },
      { x: 8, y: 4, w: 4, h: 3 },
    ],
  },
];

/**
 * Chart card for the chart picker
 */
interface ChartPickerCardProps {
  chart: Chart;
  isInDashboard: boolean;
  onAdd: () => void;
  onRemove: () => void;
  previewData?: ChartData;
  previewLoading?: boolean;
  onHoverStart?: () => void;
  theme?: 'light' | 'dark';
}

function ChartPickerCard({
  chart,
  isInDashboard,
  onAdd,
  onRemove,
  previewData,
  previewLoading = false,
  onHoverStart,
  theme = 'light',
}: ChartPickerCardProps): React.ReactElement {
  const [showPreview, setShowPreview] = useState(false);
  const chartInfo = CHART_TYPE_INFO[chart.type];

  const handleMouseEnter = useCallback(() => {
    setShowPreview(true);
    onHoverStart?.();
  }, [onHoverStart]);

  const handleMouseLeave = useCallback(() => {
    setShowPreview(false);
  }, []);

  return (
    <div className="relative" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
      <div
        className={`
          group flex items-center gap-3 rounded-lg border p-3 transition-colors
          ${isInDashboard ? 'bg-primary/5 border-primary/30' : 'hover:bg-muted/50'}
        `}
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-muted">
          <GripVertical className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium truncate">{chart.name}</p>
          <div className="flex items-center gap-2 mt-0.5">
            <Badge variant="outline" className="text-xs">
              {chartInfo?.label ?? chart.type}
            </Badge>
            {isInDashboard && (
              <Badge variant="secondary" className="text-xs">
                Added
              </Badge>
            )}
          </div>
        </div>
        {isInDashboard ? (
          <Button variant="ghost" size="sm" onClick={onRemove}>
            <X className="h-4 w-4" />
          </Button>
        ) : (
          <Button variant="secondary" size="sm" onClick={onAdd}>
            <Plus className="h-4 w-4 mr-1" />
            Add
          </Button>
        )}
      </div>

      {/* Preview popover */}
      {showPreview && (
        <div className="absolute left-full top-0 ml-2 z-50 w-72 rounded-lg border bg-card shadow-lg p-2">
          <div className="text-xs font-medium mb-2 truncate">{chart.name}</div>
          <div className="h-40 w-full rounded border bg-muted/30">
            {previewLoading ? (
              <div className="flex h-full items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : previewData && previewData.rows.length > 0 ? (
              <ChartRenderer
                chart={chart}
                data={{
                  columns: previewData.columns,
                  rows: previewData.rows,
                }}
                theme={theme}
                height="100%"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                No data available
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * DashboardBuilderPage Component
 */
export function DashboardBuilderPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = !id || id === 'new';

  // Stores
  const { charts, loadCharts } = useChartsStore();
  const { saveDashboard, loadDashboards } = useDashboardsStore();
  const existingDashboard = useDashboardById(isNew ? undefined : id);
  const { queries, loadQueries } = useSavedQueriesStore();
  const { resolvedTheme } = useTheme();

  // Loading state
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Dashboard state
  const [dashboardName, setDashboardName] = useState('');
  const [dashboardDescription, setDashboardDescription] = useState('');
  const [layout, setLayout] = useState<DashboardLayout>(DashboardLayout.empty());
  const [rowHeight, setRowHeight] = useState(100);

  // Undo/Redo history
  const [undoStack, setUndoStack] = useState<DashboardLayout[]>([]);
  const [redoStack, setRedoStack] = useState<DashboardLayout[]>([]);
  const MAX_HISTORY_SIZE = 50;

  // Chart data for preview (dashboard grid)
  const [chartDataMap, setChartDataMap] = useState<Map<ChartId, ChartData>>(new Map());
  const [chartLoadingMap, setChartLoadingMap] = useState<Map<ChartId, boolean>>(new Map());
  const [chartErrorMap, setChartErrorMap] = useState<Map<ChartId, Error>>(new Map());

  // Preview data for hover preview in chart picker
  const [previewDataMap, setPreviewDataMap] = useState<Map<ChartId, ChartData>>(new Map());
  const [previewLoadingMap, setPreviewLoadingMap] = useState<Map<ChartId, boolean>>(new Map());

  // UI state
  const [chartSearchTerm, setChartSearchTerm] = useState('');
  const [showPreview, setShowPreview] = useState(true);
  const [showDiscardDialog, setShowDiscardDialog] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [hasDraftRestored, setHasDraftRestored] = useState(false);

  // Clipboard state for copy/paste
  const [copiedChartId, setCopiedChartId] = useState<ChartId | null>(null);
  const [selectedChartId, setSelectedChartId] = useState<ChartId | null>(null);

  // Lock layout mode
  const [isLayoutLocked, setIsLayoutLocked] = useState(false);

  // Refs for auto-save debouncing
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // LocalStorage key for auto-save draft
  const draftStorageKey = useMemo(() => `dashboard-draft-${isNew ? 'new' : id}`, [isNew, id]);

  // Create a map of charts for the grid
  const chartsMap = useMemo(() => {
    const map = new Map<ChartId, Chart>();
    charts.forEach((chart) => map.set(chart.id as ChartId, chart));
    return map;
  }, [charts]);

  // Filter charts for picker
  const filteredCharts = useMemo(() => {
    if (!chartSearchTerm) return charts;
    const term = chartSearchTerm.toLowerCase();
    return charts.filter(
      (chart) => chart.name.toLowerCase().includes(term) || chart.type.toLowerCase().includes(term)
    );
  }, [charts, chartSearchTerm]);

  // Load initial data
  useEffect(() => {
    const loadData = async (): Promise<void> => {
      setIsLoading(true);
      try {
        await Promise.all([loadCharts(), loadDashboards(), loadQueries()]);

        // If editing, load existing dashboard data
        if (!isNew && existingDashboard) {
          setDashboardName(existingDashboard.name);
          setDashboardDescription(existingDashboard.description ?? '');
          setLayout(existingDashboard.layout);
          setRowHeight(existingDashboard.layout.rowHeight);
        } else if (isNew) {
          setDashboardName('');
          setDashboardDescription('');
          setLayout(DashboardLayout.empty());
          setRowHeight(100);
        }

        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data');
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [loadCharts, loadDashboards, loadQueries, isNew, existingDashboard]);

  // Load chart data when charts are added to dashboard
  const loadChartData = useCallback(
    async (chartId: ChartId) => {
      const chart = chartsMap.get(chartId);
      if (!chart) return;

      const query = queries.find((q) => q.id === chart.queryId);
      if (!query) return;

      setChartLoadingMap((prev) => new Map(prev).set(chartId, true));

      try {
        const db = getDuckDBService();
        const tableRepository = new DuckDBTableRepository(db);
        const relationshipRepository = getDuckDBRelationshipRepository(db);

        // Get relationships for SQL generation
        const relationships: Relationship[] = await relationshipRepository.findAll();
        const sqlGenerator = new DuckDBSqlGenerator(relationships);
        const queryService = new QueryExecutionService(
          db,
          sqlGenerator,
          tableRepository,
          relationships
        );

        const result = await queryService.execute(query);

        const data: ChartData = {
          columns: result.columns.map((c) => c.name),
          rows: result.rows,
        };

        setChartDataMap((prev) => new Map(prev).set(chartId, data));
        setChartErrorMap((prev) => {
          const newMap = new Map(prev);
          newMap.delete(chartId);
          return newMap;
        });
      } catch (err) {
        setChartErrorMap((prev) =>
          new Map(prev).set(
            chartId,
            err instanceof Error ? err : new Error('Failed to load chart data')
          )
        );
      } finally {
        setChartLoadingMap((prev) => new Map(prev).set(chartId, false));
      }
    },
    [chartsMap, queries]
  );

  // Load data for all charts in the dashboard
  useEffect(() => {
    layout.chartIds.forEach((chartId) => {
      if (!chartDataMap.has(chartId) && !chartLoadingMap.get(chartId)) {
        loadChartData(chartId);
      }
    });
  }, [layout.chartIds, chartDataMap, chartLoadingMap, loadChartData]);

  // Auto-save draft to localStorage with debouncing
  useEffect(() => {
    if (!hasUnsavedChanges || isLoading) return;

    // Clear any pending save
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    // Debounce save by 1 second
    saveTimeoutRef.current = setTimeout(() => {
      const draft = {
        name: dashboardName,
        description: dashboardDescription,
        layout: layout.toJSON(),
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(draftStorageKey, JSON.stringify(draft));
    }, 1000);

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [dashboardName, dashboardDescription, layout, hasUnsavedChanges, isLoading, draftStorageKey]);

  // Restore draft from localStorage on initial load
  useEffect(() => {
    if (isLoading || hasDraftRestored) return;

    try {
      const savedDraft = localStorage.getItem(draftStorageKey);
      if (savedDraft) {
        const draft = JSON.parse(savedDraft);

        // Only restore if there's actual content
        if (draft.name || draft.description || draft.layout?.items?.length > 0) {
          // Ask user if they want to restore draft
          const savedAt = new Date(draft.savedAt);
          const formattedDate = savedAt.toLocaleString();

          // For simplicity, auto-restore if newer than 24 hours
          const hoursSinceSave = (Date.now() - savedAt.getTime()) / (1000 * 60 * 60);

          if (hoursSinceSave < 24) {
            setDashboardName(draft.name || '');
            setDashboardDescription(draft.description || '');
            if (draft.layout) {
              setLayout(DashboardLayout.reconstitute(draft.layout));
            }
            setHasUnsavedChanges(true);
            toast.info(`Draft restored from ${formattedDate}`);
          } else {
            // Clear old draft
            localStorage.removeItem(draftStorageKey);
          }
        }
      }
    } catch {
      // Ignore errors when restoring draft
    }

    setHasDraftRestored(true);
  }, [isLoading, draftStorageKey, hasDraftRestored]);

  // Clear draft from localStorage after successful save
  const clearDraft = useCallback(() => {
    localStorage.removeItem(draftStorageKey);
    setHasUnsavedChanges(false);
  }, [draftStorageKey]);

  // Push current layout to undo stack (call before making changes)
  const pushToUndoStack = useCallback((currentLayout: DashboardLayout) => {
    setUndoStack((prev) => {
      const newStack = [...prev, currentLayout];
      if (newStack.length > MAX_HISTORY_SIZE) {
        newStack.shift();
      }
      return newStack;
    });
    // Clear redo stack when new action is taken
    setRedoStack([]);
  }, []);

  // Undo handler
  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;

    const previousLayout = undoStack[undoStack.length - 1];
    setRedoStack((prev) => [...prev, layout]);
    setUndoStack((prev) => prev.slice(0, -1));
    setLayout(previousLayout);
    setRowHeight(previousLayout.rowHeight);
    setHasUnsavedChanges(true);
  }, [undoStack, layout]);

  // Redo handler
  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;

    const nextLayout = redoStack[redoStack.length - 1];
    setUndoStack((prev) => [...prev, layout]);
    setRedoStack((prev) => prev.slice(0, -1));
    setLayout(nextLayout);
    setRowHeight(nextLayout.rowHeight);
    setHasUnsavedChanges(true);
  }, [redoStack, layout]);

  // Copy handler
  const handleCopy = useCallback(() => {
    if (!selectedChartId || !layout.hasChart(selectedChartId)) {
      toast.error('No chart selected to copy');
      return;
    }
    setCopiedChartId(selectedChartId);
    toast.success('Chart copied to clipboard');
  }, [selectedChartId, layout]);

  // Paste handler
  const handlePaste = useCallback(() => {
    if (!copiedChartId) {
      toast.error('Nothing to paste. Copy a chart first.');
      return;
    }

    // Check if the chart is still in the dashboard
    if (!layout.hasChart(copiedChartId)) {
      // The chart was removed, just duplicate it at a new position
      try {
        pushToUndoStack(layout);
        const newLayout = layout.addItem(copiedChartId);
        setLayout(newLayout);
        setHasUnsavedChanges(true);
        loadChartData(copiedChartId);
        toast.success('Chart pasted');
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to paste chart');
      }
      return;
    }

    // Chart is already in the dashboard - we can't add duplicates of the same chart
    // Instead, move the chart to a new position
    const copiedItem = layout.getItem(copiedChartId);
    if (!copiedItem) return;

    // Find next available position with same size
    const newPosition = layout.findNextAvailablePosition(copiedItem.width, copiedItem.height);

    // Move the chart to the new position
    try {
      pushToUndoStack(layout);
      const newLayout = layout.updateItem(copiedChartId, {
        x: newPosition.x,
        y: newPosition.y,
      });
      setLayout(newLayout);
      setHasUnsavedChanges(true);
      toast.success('Chart moved to new position');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to move chart');
    }
  }, [copiedChartId, layout, pushToUndoStack, loadChartData]);

  // Select chart handler (for copy/paste support)
  const handleSelectChart = useCallback((chartId: ChartId | null) => {
    setSelectedChartId(chartId);
  }, []);

  // Keyboard shortcuts for undo/redo/copy/paste
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      // Ctrl+Z / Cmd+Z for undo
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      }

      // Ctrl+Shift+Z / Cmd+Shift+Z or Ctrl+Y / Cmd+Y for redo
      if (
        ((e.ctrlKey || e.metaKey) && e.key === 'z' && e.shiftKey) ||
        ((e.ctrlKey || e.metaKey) && e.key === 'y')
      ) {
        e.preventDefault();
        handleRedo();
      }

      // Ctrl+C / Cmd+C for copy
      if ((e.ctrlKey || e.metaKey) && e.key === 'c' && !e.shiftKey) {
        if (selectedChartId) {
          e.preventDefault();
          handleCopy();
        }
      }

      // Ctrl+V / Cmd+V for paste
      if ((e.ctrlKey || e.metaKey) && e.key === 'v' && !e.shiftKey) {
        if (copiedChartId) {
          e.preventDefault();
          handlePaste();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo, handleRedo, handleCopy, handlePaste, selectedChartId, copiedChartId]);

  // Load preview data for chart picker hover
  const loadPreviewData = useCallback(
    async (chartId: ChartId) => {
      // Skip if already loaded or loading
      if (previewDataMap.has(chartId) || previewLoadingMap.get(chartId)) return;

      const chart = chartsMap.get(chartId);
      if (!chart) return;

      const query = queries.find((q) => q.id === chart.queryId);
      if (!query) return;

      setPreviewLoadingMap((prev) => new Map(prev).set(chartId, true));

      try {
        const db = getDuckDBService();
        const tableRepository = new DuckDBTableRepository(db);
        const relationshipRepository = getDuckDBRelationshipRepository(db);

        const relationships: Relationship[] = await relationshipRepository.findAll();
        const sqlGenerator = new DuckDBSqlGenerator(relationships);
        const queryService = new QueryExecutionService(
          db,
          sqlGenerator,
          tableRepository,
          relationships
        );

        const result = await queryService.execute(query);

        const data: ChartData = {
          columns: result.columns.map((c) => c.name),
          rows: result.rows,
        };

        setPreviewDataMap((prev) => new Map(prev).set(chartId, data));
      } catch {
        // Silently fail for preview - user will see "No data available"
      } finally {
        setPreviewLoadingMap((prev) => new Map(prev).set(chartId, false));
      }
    },
    [chartsMap, queries, previewDataMap, previewLoadingMap]
  );

  // Handlers
  const handleNameChange = useCallback((name: string) => {
    setDashboardName(name);
    setHasUnsavedChanges(true);
  }, []);

  const handleDescriptionChange = useCallback((description: string) => {
    setDashboardDescription(description);
    setHasUnsavedChanges(true);
  }, []);

  const handleAddChart = useCallback(
    (chartId: ChartId) => {
      try {
        pushToUndoStack(layout);
        const newLayout = layout.addItem(chartId);
        setLayout(newLayout);
        setHasUnsavedChanges(true);
        loadChartData(chartId);
        toast.success('Chart added to dashboard');
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to add chart');
      }
    },
    [layout, loadChartData, pushToUndoStack]
  );

  const handleRemoveChart = useCallback(
    (chartId: ChartId) => {
      try {
        pushToUndoStack(layout);
        const newLayout = layout.removeItem(chartId);
        setLayout(newLayout);
        setHasUnsavedChanges(true);
        toast.success('Chart removed from dashboard');
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to remove chart');
      }
    },
    [layout, pushToUndoStack]
  );

  const handleLayoutChange = useCallback(
    (newLayout: DashboardLayout) => {
      pushToUndoStack(layout);
      setLayout(newLayout);
      setHasUnsavedChanges(true);
    },
    [layout, pushToUndoStack]
  );

  const handleRowHeightChange = useCallback(
    (value: number[]) => {
      const newRowHeight = value[0];
      pushToUndoStack(layout);
      setRowHeight(newRowHeight);
      setLayout((prevLayout) => prevLayout.withRowHeight(newRowHeight));
      setHasUnsavedChanges(true);
    },
    [layout, pushToUndoStack]
  );

  const handleApplyTemplate = useCallback(
    (template: LayoutTemplate) => {
      const chartIds = layout.chartIds;
      if (chartIds.length === 0) {
        toast.error('Add some charts first before applying a template');
        return;
      }

      if (chartIds.length < template.minCharts) {
        toast.error(
          `This template requires at least ${template.minCharts} charts. You have ${chartIds.length}.`
        );
        return;
      }

      // Save current layout for undo
      pushToUndoStack(layout);

      // Apply the template positions to existing charts
      let newLayout = layout;
      const templateItems = template.items;

      chartIds.forEach((chartId, index) => {
        if (index < templateItems.length) {
          const templateItem = templateItems[index];
          newLayout = newLayout.updateItem(chartId, {
            x: templateItem.x,
            y: templateItem.y,
            width: templateItem.w,
            height: templateItem.h,
          });
        } else {
          // For extra charts beyond the template, stack them below
          const lastTemplateItem = templateItems[templateItems.length - 1];
          const extraIndex = index - templateItems.length;
          const row = Math.floor(extraIndex / 2);
          const col = extraIndex % 2;
          newLayout = newLayout.updateItem(chartId, {
            x: col * 6,
            y: lastTemplateItem.y + lastTemplateItem.h + row * 3,
            width: 6,
            height: 3,
          });
        }
      });

      setLayout(newLayout);
      setHasUnsavedChanges(true);
      toast.success(`Applied "${template.name}" layout template`);
    },
    [layout, pushToUndoStack]
  );

  const handleCancel = useCallback(() => {
    if (hasUnsavedChanges) {
      setShowDiscardDialog(true);
    } else {
      navigate('/dashboards');
    }
  }, [hasUnsavedChanges, navigate]);

  const handleConfirmDiscard = useCallback(() => {
    clearDraft();
    setShowDiscardDialog(false);
    navigate('/dashboards');
  }, [navigate, clearDraft]);

  const handleSave = useCallback(async () => {
    if (!dashboardName.trim()) {
      toast.error('Dashboard name is required');
      return;
    }

    setIsSaving(true);

    try {
      let dashboard: Dashboard;

      if (isNew) {
        dashboard = Dashboard.create({
          name: dashboardName,
          description: dashboardDescription || null,
          layout,
        });
      } else if (existingDashboard) {
        dashboard = existingDashboard;
        dashboard.rename(dashboardName);
        dashboard.setDescription(dashboardDescription || null);
        dashboard.setLayout(layout);
      } else {
        throw new Error('Dashboard not found');
      }

      await saveDashboard(dashboard);
      clearDraft();
      toast.success(isNew ? 'Dashboard created' : 'Dashboard saved');
      navigate(`/dashboards/${dashboard.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save dashboard');
    } finally {
      setIsSaving(false);
    }
  }, [
    dashboardName,
    dashboardDescription,
    layout,
    isNew,
    existingDashboard,
    saveDashboard,
    navigate,
    clearDraft,
  ]);

  // Render chart in grid
  const renderChart = useCallback(
    (_chartId: ChartId, chart: Chart, data: ChartData) => {
      // ChartRenderer expects QueryResultData with columns: string[]
      const queryResultData = {
        columns: data.columns,
        rows: data.rows,
      };

      return (
        <ChartRenderer
          chart={chart}
          data={queryResultData}
          theme={resolvedTheme as 'light' | 'dark'}
          height="100%"
        />
      );
    },
    [resolvedTheme]
  );

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="flex gap-6">
          <Skeleton className="h-[600px] w-72" />
          <Skeleton className="h-[600px] flex-1" />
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
        <Button onClick={() => navigate('/dashboards')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Dashboards
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Breadcrumb */}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to="/dashboards">Dashboards</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator>
            <ChevronRight className="h-4 w-4" />
          </BreadcrumbSeparator>
          <BreadcrumbItem>
            <BreadcrumbPage>{isNew ? 'New Dashboard' : 'Edit Dashboard'}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/dashboards')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{isNew ? 'Create Dashboard' : 'Edit Dashboard'}</h1>
            <p className="text-sm text-muted-foreground">
              Add charts and arrange them in a grid layout
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Undo/Redo buttons */}
          <div className="flex items-center border rounded-md">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              title="Undo (Ctrl+Z)"
              className="px-2"
            >
              <Undo2 className="h-4 w-4" />
            </Button>
            <div className="h-4 w-px bg-border" />
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              title="Redo (Ctrl+Shift+Z)"
              className="px-2"
            >
              <Redo2 className="h-4 w-4" />
            </Button>
          </div>
          {/* Copy/Paste buttons */}
          <div className="flex items-center border rounded-md">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCopy}
              disabled={!selectedChartId}
              title="Copy chart (Ctrl+C)"
              className="px-2"
            >
              <Copy className="h-4 w-4" />
            </Button>
            <div className="h-4 w-px bg-border" />
            <Button
              variant="ghost"
              size="sm"
              onClick={handlePaste}
              disabled={!copiedChartId}
              title="Paste chart (Ctrl+V)"
              className="px-2"
            >
              <ClipboardPaste className="h-4 w-4" />
            </Button>
            {copiedChartId && (
              <Badge variant="secondary" className="ml-1 text-xs">
                <Clipboard className="h-3 w-3 mr-1" />1
              </Badge>
            )}
          </div>
          {/* Lock layout toggle */}
          <Button
            variant={isLayoutLocked ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => setIsLayoutLocked(!isLayoutLocked)}
            title={
              isLayoutLocked ? 'Unlock layout (allow editing)' : 'Lock layout (prevent editing)'
            }
          >
            {isLayoutLocked ? (
              <>
                <Lock className="h-4 w-4 mr-2" />
                Locked
              </>
            ) : (
              <>
                <Unlock className="h-4 w-4 mr-2" />
                Unlocked
              </>
            )}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowPreview(!showPreview)}>
            {showPreview ? (
              <>
                <EyeOff className="h-4 w-4 mr-2" />
                Hide Preview
              </>
            ) : (
              <>
                <Eye className="h-4 w-4 mr-2" />
                Show Preview
              </>
            )}
          </Button>
          <Button variant="outline" onClick={handleCancel}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving || !dashboardName.trim()}>
            {isSaving ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            {isNew ? 'Create Dashboard' : 'Save Changes'}
          </Button>
        </div>
      </div>

      {/* Main content */}
      <div className="flex gap-6 min-h-[600px]">
        {/* Left sidebar - Chart Picker */}
        <div className="w-80 shrink-0 space-y-4">
          {/* Dashboard settings */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Dashboard Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="dashboard-name">Name *</Label>
                <Input
                  id="dashboard-name"
                  value={dashboardName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Enter dashboard name..."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dashboard-description">Description</Label>
                <Textarea
                  id="dashboard-description"
                  value={dashboardDescription}
                  onChange={(e) => handleDescriptionChange(e.target.value)}
                  placeholder="Enter description..."
                  rows={2}
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="row-height">Row Height</Label>
                  <span className="text-sm text-muted-foreground">{rowHeight}px</span>
                </div>
                <Slider
                  id="row-height"
                  value={[rowHeight]}
                  onValueChange={handleRowHeightChange}
                  min={50}
                  max={200}
                  step={10}
                  className="w-full"
                />
              </div>
            </CardContent>
          </Card>

          {/* Layout templates */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <LayoutTemplate className="h-4 w-4" />
                Layout Templates
              </CardTitle>
              <CardDescription>Apply a preset layout to arrange your charts</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-2">
                {LAYOUT_TEMPLATES.map((template) => {
                  const Icon = template.icon;
                  const hasEnoughCharts = layout.chartIds.length >= template.minCharts;
                  return (
                    <Button
                      key={template.id}
                      variant="outline"
                      size="sm"
                      className="h-auto flex-col gap-1 p-2"
                      onClick={() => handleApplyTemplate(template)}
                      disabled={layout.chartIds.length === 0}
                      title={
                        !hasEnoughCharts
                          ? `Requires at least ${template.minCharts} chart${template.minCharts > 1 ? 's' : ''}`
                          : template.description
                      }
                    >
                      <Icon className={`h-5 w-5 ${!hasEnoughCharts ? 'opacity-50' : ''}`} />
                      <span className={`text-xs ${!hasEnoughCharts ? 'opacity-50' : ''}`}>
                        {template.name}
                      </span>
                    </Button>
                  );
                })}
              </div>
              {layout.chartIds.length === 0 && (
                <p className="text-xs text-muted-foreground text-center mt-2">
                  Add charts to enable templates
                </p>
              )}
            </CardContent>
          </Card>

          {/* Chart picker */}
          <Card className="flex-1">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <LayoutGrid className="h-4 w-4" />
                Available Charts
              </CardTitle>
              <CardDescription>
                {layout.itemCount} chart{layout.itemCount !== 1 ? 's' : ''} in dashboard
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search charts..."
                  className="pl-8"
                  value={chartSearchTerm}
                  onChange={(e) => setChartSearchTerm(e.target.value)}
                />
              </div>
              <ScrollArea className="h-[400px]">
                <div className="space-y-2 pr-4">
                  {filteredCharts.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      {charts.length === 0
                        ? 'No charts available. Create some charts first.'
                        : 'No charts match your search.'}
                    </p>
                  ) : (
                    filteredCharts.map((chart) => (
                      <ChartPickerCard
                        key={chart.id}
                        chart={chart}
                        isInDashboard={layout.hasChart(chart.id as ChartId)}
                        onAdd={() => handleAddChart(chart.id as ChartId)}
                        onRemove={() => handleRemoveChart(chart.id as ChartId)}
                        previewData={previewDataMap.get(chart.id as ChartId)}
                        previewLoading={previewLoadingMap.get(chart.id as ChartId)}
                        onHoverStart={() => loadPreviewData(chart.id as ChartId)}
                        theme={resolvedTheme as 'light' | 'dark'}
                      />
                    ))
                  )}
                </div>
              </ScrollArea>
              {charts.length === 0 && (
                <Button variant="outline" className="w-full" asChild>
                  <Link to="/charts/new">
                    <Plus className="h-4 w-4 mr-2" />
                    Create Your First Chart
                  </Link>
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right side - Dashboard Grid */}
        <div className="flex-1">
          <Card className="h-full">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Dashboard Layout</CardTitle>
              <CardDescription>Drag and resize charts to arrange your dashboard</CardDescription>
            </CardHeader>
            <CardContent>
              {showPreview ? (
                <DashboardGrid
                  layout={layout}
                  charts={chartsMap}
                  chartData={chartDataMap}
                  chartLoading={chartLoadingMap}
                  chartErrors={chartErrorMap}
                  editMode={!isLayoutLocked}
                  theme={resolvedTheme as 'light' | 'dark'}
                  onLayoutChange={handleLayoutChange}
                  onChartRemove={handleRemoveChart}
                  renderChart={renderChart}
                  className="min-h-[500px]"
                  selectedChartId={selectedChartId}
                  onChartSelect={handleSelectChart}
                />
              ) : (
                <div className="flex h-[500px] items-center justify-center text-muted-foreground">
                  Preview hidden
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Discard Changes Confirmation Dialog */}
      <AlertDialog open={showDiscardDialog} onOpenChange={setShowDiscardDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard Changes?</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved changes. Are you sure you want to leave? Your changes will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Continue Editing</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDiscard}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Discard Changes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default DashboardBuilderPage;
