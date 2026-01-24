/**
 * DashboardViewPage Component
 *
 * Read-only view of a dashboard with chart visualization.
 * Supports refresh and navigation to edit mode.
 */

import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import {
  ArrowLeft,
  CalendarRange,
  ChevronRight,
  Clock,
  Download,
  Edit2,
  FileImage,
  FileText,
  Filter,
  Loader2,
  Maximize,
  Maximize2,
  Minimize,
  MoreHorizontal,
  RefreshCw,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import * as React from 'react';
import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { toast } from 'sonner';

import type { Relationship } from '@domain/data-management/entities';
import type { ChartId } from '@domain/shared';
import { Chart } from '@domain/visualization';

import { QueryExecutionService } from '@application/services';

import {
  getDuckDBService,
  DuckDBTableRepository,
  getDuckDBRelationshipRepository,
} from '@infrastructure/persistence';
import { DuckDBSqlGenerator } from '@infrastructure/query';

import { ChartRenderer } from '@presentation/components/charts';
import {
  DashboardGrid,
  type ChartData,
  type ChartDataClickEvent,
  type CrossFilter,
} from '@presentation/components/dashboard';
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
  DateRangePicker,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  RELATIVE_DATE_PRESETS,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
} from '@presentation/components/ui';
import { useTheme } from '@presentation/hooks';
import {
  useChartsStore,
  useDashboardsStore,
  useDashboardById,
  useSavedQueriesStore,
} from '@presentation/stores';

/**
 * DashboardViewPage Component
 */
export function DashboardViewPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Stores
  const { charts, loadCharts } = useChartsStore();
  const { deleteDashboard, loadDashboards } = useDashboardsStore();
  const dashboard = useDashboardById(id);
  const { queries, loadQueries } = useSavedQueriesStore();
  const { resolvedTheme } = useTheme();

  // Loading state
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Chart data for rendering
  const [chartDataMap, setChartDataMap] = useState<Map<ChartId, ChartData>>(new Map());
  const [chartLoadingMap, setChartLoadingMap] = useState<Map<ChartId, boolean>>(new Map());
  const [chartErrorMap, setChartErrorMap] = useState<Map<ChartId, Error>>(new Map());

  // Delete confirmation dialog
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Auto-refresh state
  const [autoRefreshInterval, setAutoRefreshInterval] = useState<number | null>(null);
  const autoRefreshTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Expanded chart modal state
  const [expandedChartId, setExpandedChartId] = useState<ChartId | null>(null);

  // Fullscreen mode state
  const [isFullscreen, setIsFullscreen] = useState(false);
  const dashboardContainerRef = useRef<HTMLDivElement>(null);

  // Export state
  const [isExporting, setIsExporting] = useState(false);

  // Global date range filter state - initialize from URL params
  const [dateRangeFrom, setDateRangeFrom] = useState<Date | null>(() => {
    const fromParam = searchParams.get('dateFrom');
    return fromParam ? new Date(fromParam) : null;
  });
  const [dateRangeTo, setDateRangeTo] = useState<Date | null>(() => {
    const toParam = searchParams.get('dateTo');
    return toParam ? new Date(toParam) : null;
  });
  const [activePreset, setActivePreset] = useState<string | null>(() => {
    return searchParams.get('datePreset');
  });

  // Sync date filter to URL params
  useEffect(() => {
    const newParams = new URLSearchParams(searchParams);

    if (dateRangeFrom) {
      newParams.set('dateFrom', dateRangeFrom.toISOString().split('T')[0]);
    } else {
      newParams.delete('dateFrom');
    }

    if (dateRangeTo) {
      newParams.set('dateTo', dateRangeTo.toISOString().split('T')[0]);
    } else {
      newParams.delete('dateTo');
    }

    if (activePreset) {
      newParams.set('datePreset', activePreset);
    } else {
      newParams.delete('datePreset');
    }

    // Only update if params actually changed
    const currentString = searchParams.toString();
    const newString = newParams.toString();
    if (currentString !== newString) {
      setSearchParams(newParams, { replace: true });
    }
  }, [dateRangeFrom, dateRangeTo, activePreset, searchParams, setSearchParams]);

  // Drill-down state
  const [drillDownData, setDrillDownData] = useState<{
    chartId: ChartId;
    chartName: string;
    clickEvent: ChartDataClickEvent;
    rows: Record<string, unknown>[];
  } | null>(null);

  // Cross-filter state
  const [crossFilter, setCrossFilter] = useState<CrossFilter | null>(null);

  // Create a map of charts for the grid
  const chartsMap = useMemo(() => {
    const map = new Map<ChartId, Chart>();
    charts.forEach((chart) => map.set(chart.id as ChartId, chart));
    return map;
  }, [charts]);

  // Load initial data
  useEffect(() => {
    const loadData = async (): Promise<void> => {
      setIsLoading(true);
      try {
        await Promise.all([loadCharts(), loadDashboards(), loadQueries()]);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data');
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [loadCharts, loadDashboards, loadQueries]);

  // Load chart data
  const loadChartData = useCallback(
    async (chartId: ChartId, forceRefresh = false) => {
      // Skip if already loaded and not forcing refresh
      if (!forceRefresh && chartDataMap.has(chartId)) return;

      const chart = chartsMap.get(chartId);
      if (!chart) return;

      const query = queries.find((q) => q.id === chart.queryId);
      if (!query) return;

      setChartLoadingMap((prev) => new Map(prev).set(chartId, true));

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
    [chartsMap, queries, chartDataMap]
  );

  // Load data for all charts in the dashboard
  useEffect(() => {
    if (!dashboard) return;

    dashboard.layout.chartIds.forEach((chartId) => {
      if (!chartDataMap.has(chartId) && !chartLoadingMap.get(chartId)) {
        loadChartData(chartId);
      }
    });
  }, [dashboard, chartDataMap, chartLoadingMap, loadChartData]);

  // Refresh all chart data
  const handleRefresh = useCallback(async () => {
    if (!dashboard) return;

    setIsRefreshing(true);

    try {
      // Refresh all charts
      const refreshPromises = dashboard.layout.chartIds.map((chartId) =>
        loadChartData(chartId, true)
      );
      await Promise.all(refreshPromises);
      toast.success('Dashboard refreshed');
    } catch {
      toast.error('Failed to refresh dashboard');
    } finally {
      setIsRefreshing(false);
    }
  }, [dashboard, loadChartData]);

  // Refresh individual chart
  const handleChartRefresh = useCallback(
    (chartId: ChartId) => {
      loadChartData(chartId, true);
    },
    [loadChartData]
  );

  // Handle chart configure/edit - navigate to chart builder
  const handleChartConfigure = useCallback(
    (chartId: ChartId) => {
      navigate(`/charts/${chartId}/edit`);
    },
    [navigate]
  );

  // Handle delete
  const handleDelete = useCallback(async () => {
    if (!dashboard) return;

    setIsDeleting(true);

    try {
      await deleteDashboard(dashboard.id);
      toast.success('Dashboard deleted');
      navigate('/dashboards');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete dashboard');
    } finally {
      setIsDeleting(false);
      setShowDeleteDialog(false);
    }
  }, [dashboard, deleteDashboard, navigate]);

  // Auto-refresh effect
  useEffect(() => {
    // Clear existing timer
    if (autoRefreshTimerRef.current) {
      clearInterval(autoRefreshTimerRef.current);
      autoRefreshTimerRef.current = null;
    }

    // Set up new timer if interval is selected
    if (autoRefreshInterval && dashboard) {
      autoRefreshTimerRef.current = setInterval(() => {
        // Silently refresh without showing toast each time
        if (!isRefreshing) {
          const refreshPromises = dashboard.layout.chartIds.map((chartId) =>
            loadChartData(chartId, true)
          );
          Promise.all(refreshPromises).catch(() => {
            // Silently fail for auto-refresh
          });
        }
      }, autoRefreshInterval * 1000);
    }

    return () => {
      if (autoRefreshTimerRef.current) {
        clearInterval(autoRefreshTimerRef.current);
      }
    };
  }, [autoRefreshInterval, dashboard, isRefreshing, loadChartData]);

  // Handle chart expand
  const handleChartExpand = useCallback((chartId: ChartId) => {
    setExpandedChartId(chartId);
  }, []);

  // Close expanded chart
  const handleCloseExpandedChart = useCallback(() => {
    setExpandedChartId(null);
  }, []);

  // Get expanded chart data
  const expandedChart = expandedChartId ? chartsMap.get(expandedChartId) : null;
  const expandedChartData = expandedChartId ? chartDataMap.get(expandedChartId) : null;

  // Toggle fullscreen mode
  const toggleFullscreen = useCallback(async () => {
    if (!dashboardContainerRef.current) return;

    try {
      if (!document.fullscreenElement) {
        await dashboardContainerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch (err) {
      console.error('Failed to toggle fullscreen:', err);
    }
  }, []);

  // Listen for fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = (): void => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Export to PNG
  const handleExportPNG = useCallback(async () => {
    if (!dashboardContainerRef.current || !dashboard) return;

    setIsExporting(true);

    try {
      const canvas = await html2canvas(dashboardContainerRef.current, {
        backgroundColor: resolvedTheme === 'dark' ? '#0a0a0a' : '#ffffff',
        scale: 2, // Higher resolution
        useCORS: true,
        logging: false,
      });

      // Create download link
      const link = document.createElement('a');
      link.download = `${dashboard.name.replace(/[^a-z0-9]/gi, '_')}_${new Date().toISOString().split('T')[0]}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();

      toast.success('Dashboard exported as PNG');
    } catch (err) {
      console.error('Failed to export PNG:', err);
      toast.error('Failed to export dashboard as PNG');
    } finally {
      setIsExporting(false);
    }
  }, [dashboard, resolvedTheme]);

  // Export to PDF
  const handleExportPDF = useCallback(async () => {
    if (!dashboardContainerRef.current || !dashboard) return;

    setIsExporting(true);

    try {
      const canvas = await html2canvas(dashboardContainerRef.current, {
        backgroundColor: resolvedTheme === 'dark' ? '#0a0a0a' : '#ffffff',
        scale: 2,
        useCORS: true,
        logging: false,
      });

      const imgData = canvas.toDataURL('image/png');
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;

      // Calculate PDF dimensions (A4 or fit to content)
      const pdfWidth = 210; // A4 width in mm
      const pdfHeight = (imgHeight * pdfWidth) / imgWidth;

      const pdf = new jsPDF({
        orientation: pdfHeight > pdfWidth ? 'portrait' : 'landscape',
        unit: 'mm',
        format: pdfHeight > 297 ? [pdfWidth, pdfHeight] : 'a4',
      });

      // Add title
      pdf.setFontSize(16);
      pdf.text(dashboard.name, 10, 15);

      // Add description if exists
      if (dashboard.description) {
        pdf.setFontSize(10);
        pdf.text(dashboard.description, 10, 22);
      }

      // Add image
      const yOffset = dashboard.description ? 30 : 22;
      pdf.addImage(imgData, 'PNG', 0, yOffset, pdfWidth, pdfHeight - yOffset);

      // Add footer with timestamp
      pdf.setFontSize(8);
      pdf.text(`Generated: ${new Date().toLocaleString()}`, 10, pdf.internal.pageSize.height - 10);

      pdf.save(
        `${dashboard.name.replace(/[^a-z0-9]/gi, '_')}_${new Date().toISOString().split('T')[0]}.pdf`
      );

      toast.success('Dashboard exported as PDF');
    } catch (err) {
      console.error('Failed to export PDF:', err);
      toast.error('Failed to export dashboard as PDF');
    } finally {
      setIsExporting(false);
    }
  }, [dashboard, resolvedTheme]);

  // Date range filter handlers
  const handleDateRangeChange = useCallback(
    (from: Date | null, to: Date | null) => {
      setDateRangeFrom(from);
      setDateRangeTo(to);
      setActivePreset(null);

      // Trigger refresh of all charts with the new filter
      if (dashboard) {
        dashboard.layout.chartIds.forEach((chartId) => {
          loadChartData(chartId, true);
        });
      }
    },
    [dashboard, loadChartData]
  );

  const handlePresetSelect = useCallback(
    (preset: (typeof RELATIVE_DATE_PRESETS)[0]) => {
      const fromDate = preset.getValue();
      const toDate = new Date();
      setDateRangeFrom(fromDate);
      setDateRangeTo(toDate);
      setActivePreset(preset.label);

      // Trigger refresh of all charts with the new filter
      if (dashboard) {
        dashboard.layout.chartIds.forEach((chartId) => {
          loadChartData(chartId, true);
        });
      }
    },
    [dashboard, loadChartData]
  );

  const handleClearDateFilter = useCallback(() => {
    setDateRangeFrom(null);
    setDateRangeTo(null);
    setActivePreset(null);

    // Trigger refresh of all charts
    if (dashboard) {
      dashboard.layout.chartIds.forEach((chartId) => {
        loadChartData(chartId, true);
      });
    }
  }, [dashboard, loadChartData]);

  // Check if date filter is active
  const hasDateFilter = dateRangeFrom !== null || dateRangeTo !== null;

  // Filter chart data by date range
  const filteredChartDataMap = useMemo(() => {
    if (!hasDateFilter) return chartDataMap;

    const filtered = new Map<ChartId, ChartData>();

    chartDataMap.forEach((data, chartId) => {
      // Try to find a date column in the data
      const dateColumnIndex = data.columns.findIndex((col) => {
        const lowerCol = col.toLowerCase();
        return (
          lowerCol.includes('date') ||
          lowerCol.includes('time') ||
          lowerCol.includes('created') ||
          lowerCol.includes('updated') ||
          lowerCol === 'day' ||
          lowerCol === 'month' ||
          lowerCol === 'year'
        );
      });

      if (dateColumnIndex === -1) {
        // No date column found, return unfiltered data
        filtered.set(chartId, data);
        return;
      }

      const dateColumn = data.columns[dateColumnIndex];
      const filteredRows = data.rows.filter((row) => {
        const dateValue = row[dateColumn];
        if (!dateValue) return true;

        let rowDate: Date;
        if (dateValue instanceof Date) {
          rowDate = dateValue;
        } else if (typeof dateValue === 'string' || typeof dateValue === 'number') {
          rowDate = new Date(dateValue);
          if (isNaN(rowDate.getTime())) return true; // Invalid date, include row
        } else {
          return true; // Unknown type, include row
        }

        // Apply filter
        if (dateRangeFrom && rowDate < dateRangeFrom) return false;
        if (dateRangeTo) {
          // Include the entire end day
          const endOfDay = new Date(dateRangeTo);
          endOfDay.setHours(23, 59, 59, 999);
          if (rowDate > endOfDay) return false;
        }
        return true;
      });

      filtered.set(chartId, {
        columns: data.columns,
        rows: filteredRows,
      });
    });

    return filtered;
  }, [chartDataMap, dateRangeFrom, dateRangeTo, hasDateFilter]);

  // Render chart in grid
  // Handle chart data click for drill-down
  const handleChartDataClick = useCallback(
    (chartId: ChartId, clickEvent: ChartDataClickEvent) => {
      const chart = chartsMap.get(chartId);
      if (!chart) return;

      const data = filteredChartDataMap.get(chartId);
      if (!data) return;

      // Find matching rows for the clicked data point
      const matchingRows: Record<string, unknown>[] = [];
      const categoryColumn = chart.mapping.categoryField ?? data.columns[0];

      data.rows.forEach((row) => {
        const rowData = row as Record<string, unknown>;
        const categoryValue = rowData[categoryColumn];
        if (String(categoryValue) === String(clickEvent.name)) {
          matchingRows.push(rowData);
        }
      });

      setDrillDownData({
        chartId,
        chartName: chart.name,
        clickEvent,
        rows:
          matchingRows.length > 0
            ? matchingRows
            : [{ name: clickEvent.name, value: clickEvent.value }],
      });
    },
    [chartsMap, filteredChartDataMap]
  );

  // Handle cross-filter toggle
  const handleCrossFilter = useCallback(
    (chartId: ChartId, clickEvent: ChartDataClickEvent) => {
      const chart = chartsMap.get(chartId);
      if (!chart) return;

      const dimension = chart.mapping.categoryField ?? '';

      // Toggle filter - if same filter, clear it
      if (
        crossFilter &&
        crossFilter.sourceChartId === chartId &&
        crossFilter.value === clickEvent.name
      ) {
        setCrossFilter(null);
        toast.success('Cross-filter cleared');
      } else {
        setCrossFilter({
          sourceChartId: chartId,
          dimension,
          value: clickEvent.name,
        });
        toast.success(`Filtering by: ${clickEvent.name}`);
      }
    },
    [chartsMap, crossFilter]
  );

  // Apply cross-filter to chart data
  const crossFilteredChartDataMap = useMemo(() => {
    if (!crossFilter) return filteredChartDataMap;

    const filtered = new Map<ChartId, ChartData>();
    filteredChartDataMap.forEach((data, chartId) => {
      // Don't filter the source chart
      if (chartId === crossFilter.sourceChartId) {
        filtered.set(chartId, data);
        return;
      }

      // Check if this chart has the filter dimension
      const chart = chartsMap.get(chartId);
      if (!chart) {
        filtered.set(chartId, data);
        return;
      }

      // Try to find matching column
      const filterDimension = crossFilter.dimension;
      if (data.columns.includes(filterDimension)) {
        const filteredRows = data.rows.filter((row) => {
          const rowData = row as Record<string, unknown>;
          return String(rowData[filterDimension]) === String(crossFilter.value);
        });
        filtered.set(chartId, { columns: data.columns, rows: filteredRows });
      } else {
        // No matching dimension, keep original data
        filtered.set(chartId, data);
      }
    });

    return filtered;
  }, [filteredChartDataMap, crossFilter, chartsMap]);

  const renderChart = useCallback(
    (chartId: ChartId, chart: Chart, data: ChartData) => {
      const queryResultData = {
        columns: data.columns,
        rows: data.rows,
      };

      // ECharts click event handler
      const handleClick = (params: unknown): void => {
        const eventParams = params as {
          name?: string;
          value?: unknown;
          seriesName?: string;
          dataIndex?: number;
          seriesIndex?: number;
          data?: unknown;
        };

        if (eventParams.name !== undefined) {
          const clickEvent: ChartDataClickEvent = {
            value: eventParams.value,
            name: String(eventParams.name),
            seriesName: eventParams.seriesName,
            dataIndex: eventParams.dataIndex ?? 0,
            seriesIndex: eventParams.seriesIndex,
            data: eventParams.data,
          };

          // Shift+Click for cross-filter, regular click for drill-down
          handleChartDataClick(chartId, clickEvent);
        }
      };

      // Double-click for cross-filter
      const handleDoubleClick = (params: unknown): void => {
        const eventParams = params as {
          name?: string;
          value?: unknown;
          seriesName?: string;
          dataIndex?: number;
          seriesIndex?: number;
          data?: unknown;
        };

        if (eventParams.name !== undefined) {
          const clickEvent: ChartDataClickEvent = {
            value: eventParams.value,
            name: String(eventParams.name),
            seriesName: eventParams.seriesName,
            dataIndex: eventParams.dataIndex ?? 0,
            seriesIndex: eventParams.seriesIndex,
            data: eventParams.data,
          };

          handleCrossFilter(chartId, clickEvent);
        }
      };

      return (
        <ChartRenderer
          chart={chart}
          data={queryResultData}
          theme={resolvedTheme as 'light' | 'dark'}
          height="100%"
          onEvents={{
            click: handleClick,
            dblclick: handleDoubleClick,
          }}
        />
      );
    },
    [resolvedTheme, handleChartDataClick, handleCrossFilter]
  );

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-[600px] w-full" />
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

  // Not found state
  if (!dashboard) {
    return (
      <div className="space-y-6">
        <Alert variant="destructive">
          <AlertDescription>Dashboard not found</AlertDescription>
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
            <BreadcrumbPage>{dashboard.name}</BreadcrumbPage>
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
            <h1 className="text-2xl font-bold">{dashboard.name}</h1>
            {dashboard.description && (
              <p className="text-sm text-muted-foreground">{dashboard.description}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isRefreshing}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Select
            value={autoRefreshInterval?.toString() ?? 'off'}
            onValueChange={(v) => setAutoRefreshInterval(v === 'off' ? null : parseInt(v, 10))}
          >
            <SelectTrigger className="w-[130px]">
              <Clock className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Auto-refresh" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="off">Off</SelectItem>
              <SelectItem value="30">30 seconds</SelectItem>
              <SelectItem value="60">1 minute</SelectItem>
              <SelectItem value="300">5 minutes</SelectItem>
              <SelectItem value="600">10 minutes</SelectItem>
            </SelectContent>
          </Select>
          {/* Global Date Range Filter */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant={hasDateFilter ? 'default' : 'outline'} size="sm" className="gap-2">
                <CalendarRange className="h-4 w-4" />
                {activePreset
                  ? activePreset
                  : hasDateFilter && dateRangeFrom && dateRangeTo
                    ? `${dateRangeFrom.toLocaleDateString()} - ${dateRangeTo.toLocaleDateString()}`
                    : 'Date Filter'}
                {hasDateFilter && (
                  <Badge variant="secondary" className="ml-1 px-1 py-0 text-xs">
                    Active
                  </Badge>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80" align="end">
              <div className="space-y-4">
                <div className="space-y-2">
                  <h4 className="font-medium text-sm">Quick Presets</h4>
                  <div className="flex flex-wrap gap-2">
                    {RELATIVE_DATE_PRESETS.map((preset) => (
                      <Button
                        key={preset.label}
                        variant={activePreset === preset.label ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => handlePresetSelect(preset)}
                      >
                        {preset.label}
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium text-sm">Custom Range</h4>
                  <DateRangePicker
                    fromValue={dateRangeFrom}
                    toValue={dateRangeTo}
                    onFromChange={(from) => handleDateRangeChange(from, dateRangeTo)}
                    onToChange={(to) => handleDateRangeChange(dateRangeFrom, to)}
                    placeholder="Select date range"
                    className="w-full"
                  />
                </div>
                {hasDateFilter && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleClearDateFilter}
                    className="w-full"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Clear Filter
                  </Button>
                )}
              </div>
            </PopoverContent>
          </Popover>
          {/* Cross-filter indicator */}
          {crossFilter && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setCrossFilter(null)}
              className="gap-2"
            >
              <Filter className="h-4 w-4" />
              Filtering: {String(crossFilter.value)}
              <X className="h-3 w-3 ml-1" />
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" disabled={isExporting}>
                {isExporting ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Download className="h-4 w-4 mr-2" />
                )}
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleExportPNG} disabled={isExporting}>
                <FileImage className="h-4 w-4 mr-2" />
                Export as PNG
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleExportPDF} disabled={isExporting}>
                <FileText className="h-4 w-4 mr-2" />
                Export as PDF
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            variant="outline"
            size="sm"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link to={`/dashboards/${dashboard.id}/edit`}>
              <Edit2 className="h-4 w-4 mr-2" />
              Edit
            </Link>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link to={`/dashboards/${dashboard.id}/edit`}>
                  <Edit2 className="h-4 w-4 mr-2" />
                  Edit Dashboard
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleExportPNG} disabled={isExporting}>
                <FileImage className="h-4 w-4 mr-2" />
                Export as PNG
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleExportPDF} disabled={isExporting}>
                <FileText className="h-4 w-4 mr-2" />
                Export as PDF
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => setShowDeleteDialog(true)}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Dashboard
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Dashboard Grid */}
      <div
        ref={dashboardContainerRef}
        className={`rounded-lg border bg-card p-4 ${isFullscreen ? 'fixed inset-0 z-50 overflow-auto' : ''}`}
      >
        {/* Fullscreen header overlay */}
        {isFullscreen && (
          <div className="flex items-center justify-between mb-4 pb-4 border-b">
            <h2 className="text-xl font-bold">{dashboard.name}</h2>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isRefreshing}>
                <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button variant="outline" size="sm" onClick={toggleFullscreen}>
                <Minimize className="h-4 w-4 mr-2" />
                Exit Fullscreen
              </Button>
            </div>
          </div>
        )}
        {dashboard.layout.itemCount === 0 ? (
          <div className="flex flex-col items-center justify-center h-[400px] text-muted-foreground">
            <p className="mb-4">This dashboard is empty</p>
            <Button asChild>
              <Link to={`/dashboards/${dashboard.id}/edit`}>
                <Edit2 className="h-4 w-4 mr-2" />
                Add Charts
              </Link>
            </Button>
          </div>
        ) : (
          <DashboardGrid
            layout={dashboard.layout}
            charts={chartsMap}
            chartData={crossFilteredChartDataMap}
            chartLoading={chartLoadingMap}
            chartErrors={chartErrorMap}
            editMode={false}
            theme={resolvedTheme as 'light' | 'dark'}
            onChartRefresh={handleChartRefresh}
            onChartExpand={handleChartExpand}
            onChartConfigure={handleChartConfigure}
            renderChart={renderChart}
            className={isFullscreen ? 'min-h-[calc(100vh-120px)]' : 'min-h-[400px]'}
          />
        )}
      </div>

      {/* Dashboard info */}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          {dashboard.layout.itemCount} chart{dashboard.layout.itemCount !== 1 ? 's' : ''}
        </span>
        <span>Last updated: {dashboard.updatedAt.toLocaleString()}</span>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Dashboard</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{dashboard.name}"? This action cannot be undone.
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

      {/* Expanded Chart Modal */}
      <Dialog
        open={expandedChartId !== null}
        onOpenChange={(open) => !open && handleCloseExpandedChart()}
      >
        <DialogContent className="max-w-[90vw] max-h-[90vh] w-full h-[80vh]">
          <DialogHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <DialogTitle className="flex items-center gap-2">
              <Maximize2 className="h-4 w-4" />
              {expandedChart?.name ?? 'Chart'}
            </DialogTitle>
            <div className="flex items-center gap-2">
              {expandedChartId && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => loadChartData(expandedChartId, true)}
                  disabled={chartLoadingMap.get(expandedChartId)}
                >
                  <RefreshCw
                    className={`h-4 w-4 mr-2 ${chartLoadingMap.get(expandedChartId) ? 'animate-spin' : ''}`}
                  />
                  Refresh
                </Button>
              )}
              <Button variant="ghost" size="icon" onClick={handleCloseExpandedChart}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogHeader>
          <div className="flex-1 min-h-0 h-full pt-4">
            {expandedChart && expandedChartData ? (
              <ChartRenderer
                chart={expandedChart}
                data={{
                  columns: expandedChartData.columns,
                  rows: expandedChartData.rows,
                }}
                theme={resolvedTheme as 'light' | 'dark'}
                height="100%"
              />
            ) : chartLoadingMap.get(expandedChartId!) ? (
              <div className="flex h-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground">
                No data available
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Drill-Down Dialog */}
      <Dialog open={!!drillDownData} onOpenChange={() => setDrillDownData(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Table2 className="h-5 w-5" />
              Drill-Down: {drillDownData?.chartName}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 flex-1 overflow-auto">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="font-medium">Selected:</span>
              <Badge variant="secondary">{drillDownData?.clickEvent.name}</Badge>
              {drillDownData?.clickEvent.seriesName && (
                <>
                  <span>in series</span>
                  <Badge variant="outline">{drillDownData.clickEvent.seriesName}</Badge>
                </>
              )}
            </div>
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted">
                  <tr>
                    {drillDownData?.rows[0] &&
                      Object.keys(drillDownData.rows[0]).map((col) => (
                        <th key={col} className="px-4 py-2 text-left font-medium">
                          {col}
                        </th>
                      ))}
                  </tr>
                </thead>
                <tbody>
                  {drillDownData?.rows.map((row, idx) => (
                    <tr key={idx} className="border-t">
                      {Object.values(row).map((val, colIdx) => (
                        <td key={colIdx} className="px-4 py-2">
                          {val === null || val === undefined
                            ? '-'
                            : typeof val === 'object'
                              ? JSON.stringify(val)
                              : String(val)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {drillDownData?.rows.length === 0 && (
                <div className="px-4 py-8 text-center text-muted-foreground">
                  No matching data found
                </div>
              )}
            </div>
            <div className="text-xs text-muted-foreground">
              <p>
                <strong>Tip:</strong> Double-click on a chart data point to apply a cross-filter
                that affects all charts.
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default DashboardViewPage;
