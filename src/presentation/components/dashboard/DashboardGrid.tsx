/**
 * DashboardGrid Component
 *
 * Grid layout system for arranging charts on dashboards.
 * Wraps react-grid-layout with domain model integration.
 * Supports responsive breakpoints and drop zones.
 */

import { Loader2, AlertCircle, Edit2, Maximize2, RefreshCw, Settings, X, Plus } from 'lucide-react';
import * as React from 'react';
import { useCallback, useMemo, useState, useRef, useEffect } from 'react';
// Use legacy wrapper for v1 API compatibility with WidthProvider and Responsive
import { Responsive, WidthProvider } from 'react-grid-layout/legacy';

import {
  DashboardLayout,
  LayoutItem,
  DEFAULT_LAYOUT_ITEM,
  type LayoutItemJSON,
} from '@domain/dashboard';
import type { ChartId } from '@domain/shared';
import { Chart } from '@domain/visualization';

// Create width-aware responsive grid layout
const ResponsiveGridLayout = WidthProvider(Responsive);

import { Button, Alert, AlertDescription } from '@presentation/components/ui';

// Import react-grid-layout styles
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';

/**
 * Query result data for charts
 */
export interface ChartData {
  columns: string[];
  rows: Record<string, unknown>[];
}

/**
 * react-grid-layout Layout item type
 */
interface RGLLayoutItem {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  minH?: number;
  maxW?: number;
  maxH?: number;
  static?: boolean;
}

/**
 * Responsive layouts object
 */
interface ResponsiveLayouts {
  [key: string]: RGLLayoutItem[];
}

/**
 * Responsive breakpoints configuration
 */
const BREAKPOINTS = { lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 };
const COLS = { lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 };

/**
 * DashboardGrid Props
 */
export interface DashboardGridProps {
  /** Dashboard layout configuration */
  layout: DashboardLayout;
  /** Charts to render (map of chartId -> Chart) */
  charts: Map<ChartId, Chart>;
  /** Data for each chart (map of chartId -> data) */
  chartData: Map<ChartId, ChartData>;
  /** Loading state for each chart */
  chartLoading?: Map<ChartId, boolean>;
  /** Error state for each chart */
  chartErrors?: Map<ChartId, Error>;
  /** Edit mode enables drag and resize */
  editMode?: boolean;
  /** Theme for charts */
  theme?: 'light' | 'dark';
  /** Show grid lines in edit mode */
  showGrid?: boolean;
  /** Show alignment guides when dragging */
  showAlignmentGuides?: boolean;
  /** Enable keyboard navigation in edit mode */
  enableKeyboardNav?: boolean;
  /** Callback when layout changes (drag/resize) */
  onLayoutChange?: (layout: DashboardLayout) => void;
  /** Callback when chart is removed */
  onChartRemove?: (chartId: ChartId) => void;
  /** Callback when chart configure button clicked */
  onChartConfigure?: (chartId: ChartId) => void;
  /** Callback when chart is expanded */
  onChartExpand?: (chartId: ChartId) => void;
  /** Callback when chart data should be refreshed */
  onChartRefresh?: (chartId: ChartId) => void;
  /** Callback when add chart button in empty slot clicked */
  onAddChart?: () => void;
  /** Custom chart renderer */
  renderChart?: (chartId: ChartId, chart: Chart, data: ChartData) => React.ReactNode;
  /** Custom class name */
  className?: string;
  /** Currently selected chart ID (controlled mode) */
  selectedChartId?: ChartId | null;
  /** Callback when chart is selected */
  onChartSelect?: (chartId: ChartId | null) => void;
  /** Callback when chart data point is clicked (for drill-down) */
  onChartDataClick?: (chartId: ChartId, dataPoint: ChartDataClickEvent) => void;
  /** Active cross-filter (applied to all charts) */
  crossFilter?: CrossFilter | null;
  /** Callback when cross-filter changes */
  onCrossFilterChange?: (filter: CrossFilter | null) => void;
}

/**
 * Data click event from chart
 */
export interface ChartDataClickEvent {
  /** The value that was clicked */
  value: unknown;
  /** The name/label of the clicked element */
  name: string;
  /** The series name if applicable */
  seriesName?: string;
  /** The data index in the series */
  dataIndex: number;
  /** The series index if multiple series */
  seriesIndex?: number;
  /** Raw data from the chart */
  data: unknown;
}

/**
 * Cross-filter for filtering charts
 */
export interface CrossFilter {
  /** The chart ID that initiated the filter */
  sourceChartId: ChartId;
  /** The column/dimension being filtered */
  dimension: string;
  /** The value to filter by */
  value: unknown;
}

/**
 * GridItem Props - wrapper for individual chart in the grid
 */
interface GridItemProps {
  chartId: ChartId;
  chart: Chart | undefined;
  data: ChartData | undefined;
  loading?: boolean;
  error?: Error;
  editMode: boolean;
  theme: 'light' | 'dark';
  isSelected?: boolean;
  onSelect?: () => void;
  onRemove?: () => void;
  onConfigure?: () => void;
  onExpand?: () => void;
  onRefresh?: () => void;
  renderChart?: (chartId: ChartId, chart: Chart, data: ChartData) => React.ReactNode;
}

/**
 * GridItem - wrapper component for each chart in the grid
 */
const GridItem = React.forwardRef<
  HTMLDivElement,
  GridItemProps & React.HTMLAttributes<HTMLDivElement>
>(function GridItem(
  {
    chartId,
    chart,
    data,
    loading = false,
    error,
    editMode,
    theme: _theme,
    isSelected = false,
    onSelect,
    onRemove,
    onConfigure,
    onExpand,
    onRefresh,
    renderChart,
    className = '',
    style,
    ...divProps
  },
  ref
) {
  const [isHovered, setIsHovered] = useState(false);

  // Chart name or fallback
  const chartName = chart?.name ?? 'Unknown Chart';

  // Handle click to select
  const handleClick = useCallback(() => {
    if (editMode && onSelect) {
      onSelect();
    }
  }, [editMode, onSelect]);

  // Render chart content
  const renderContent = (): React.ReactNode => {
    if (loading) {
      return (
        <div className="flex h-full w-full items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center p-4">
          <AlertCircle className="h-8 w-8 text-destructive mb-2" />
          <p className="text-sm text-destructive text-center">{error.message}</p>
          {onRefresh && (
            <Button variant="outline" size="sm" className="mt-2" onClick={onRefresh}>
              <RefreshCw className="h-3 w-3 mr-1" />
              Retry
            </Button>
          )}
        </div>
      );
    }

    if (!chart) {
      return (
        <Alert variant="destructive" className="m-4">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>Chart not found</AlertDescription>
        </Alert>
      );
    }

    if (!data || data.rows.length === 0) {
      return (
        <div className="flex h-full w-full items-center justify-center text-muted-foreground">
          <p className="text-sm">No data available</p>
        </div>
      );
    }

    // Use custom renderer if provided
    if (renderChart) {
      return renderChart(chartId, chart, data);
    }

    // Default: placeholder for chart
    return (
      <div className="flex h-full w-full items-center justify-center text-muted-foreground">
        <p className="text-sm">Chart: {chartName}</p>
      </div>
    );
  };

  return (
    <div
      ref={ref}
      className={`group relative rounded-lg border bg-card shadow-sm overflow-hidden ${isSelected ? 'ring-2 ring-primary ring-offset-2' : ''} ${className}`}
      style={style}
      onClick={handleClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      {...divProps}
    >
      {/* Header */}
      <div
        className={`
            flex items-center justify-between px-3 py-2 border-b bg-muted/30
            ${editMode ? 'cursor-move' : ''}
          `}
      >
        <span className="text-sm font-medium truncate">{chartName}</span>

        {/* Actions - shown on hover or in edit mode */}
        <div
          className={`
              flex items-center gap-1 transition-opacity
              ${isHovered || editMode ? 'opacity-100' : 'opacity-0'}
            `}
        >
          {onRefresh && !editMode && (
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={onRefresh}
              title="Refresh"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          )}
          {onExpand && !editMode && (
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={onExpand}
              title="Expand"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </Button>
          )}
          {onConfigure && (
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={onConfigure}
              title={editMode ? 'Configure' : 'Edit Chart'}
            >
              {editMode ? <Settings className="h-3.5 w-3.5" /> : <Edit2 className="h-3.5 w-3.5" />}
            </Button>
          )}
          {onRemove && editMode && (
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 hover:bg-destructive/10 hover:text-destructive"
              onClick={onRemove}
              title="Remove from dashboard"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="h-[calc(100%-44px)] w-full">{renderContent()}</div>
    </div>
  );
});

/**
 * DropZone - visual indicator for adding charts
 */
interface DropZoneProps {
  onClick?: () => void;
}

function DropZone({ onClick }: DropZoneProps): React.ReactElement {
  return (
    <div
      className="flex h-full w-full items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/30 bg-muted/10 cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors"
      onClick={onClick}
    >
      <div className="flex flex-col items-center gap-2 text-muted-foreground">
        <Plus className="h-8 w-8" />
        <span className="text-sm">Add Chart</span>
      </div>
    </div>
  );
}

/**
 * AlignmentGuides - visual guides shown when dragging items
 */
interface AlignmentGuidesProps {
  guides: {
    vertical: number[];
    horizontal: number[];
  };
  containerWidth: number;
  containerHeight: number;
}

function AlignmentGuides({
  guides,
  containerWidth,
  containerHeight,
}: AlignmentGuidesProps): React.ReactElement {
  return (
    <div className="pointer-events-none absolute inset-0 z-50">
      {/* Vertical guides */}
      {guides.vertical.map((x, idx) => (
        <div
          key={`v-${idx}`}
          className="absolute top-0 w-px bg-primary/70"
          style={{
            left: `${(x / 12) * 100}%`,
            height: containerHeight,
          }}
        />
      ))}
      {/* Horizontal guides */}
      {guides.horizontal.map((y, idx) => (
        <div
          key={`h-${idx}`}
          className="absolute left-0 h-px bg-primary/70"
          style={{
            top: y,
            width: containerWidth,
          }}
        />
      ))}
    </div>
  );
}

/**
 * Convert domain LayoutItem to react-grid-layout Layout
 */
function toRGLLayout(items: readonly LayoutItem[]): RGLLayoutItem[] {
  return items.map((item) => ({
    i: item.chartId,
    x: item.x,
    y: item.y,
    w: item.width,
    h: item.height,
    minW: DEFAULT_LAYOUT_ITEM.minWidth,
    minH: DEFAULT_LAYOUT_ITEM.minHeight,
  }));
}

/**
 * Generate responsive layouts from base layout
 */
function generateResponsiveLayouts(items: readonly LayoutItem[]): ResponsiveLayouts {
  const baseLayout = toRGLLayout(items);

  // For smaller breakpoints, stack items vertically
  const mdLayout = baseLayout.map((item) => ({
    ...item,
    x: Math.min(item.x, 10 - item.w),
    w: Math.min(item.w, 10),
  }));

  const smLayout = baseLayout.map((item, idx) => ({
    ...item,
    x: 0,
    y: idx * 2,
    w: 6,
    h: item.h,
  }));

  const xsLayout = baseLayout.map((item, idx) => ({
    ...item,
    x: 0,
    y: idx * 2,
    w: 4,
    h: item.h,
  }));

  const xxsLayout = baseLayout.map((item, idx) => ({
    ...item,
    x: 0,
    y: idx * 2,
    w: 2,
    h: item.h,
  }));

  return {
    lg: baseLayout,
    md: mdLayout,
    sm: smLayout,
    xs: xsLayout,
    xxs: xxsLayout,
  };
}

/**
 * Convert react-grid-layout Layout to domain LayoutItem array
 */
function fromRGLLayout(rglLayout: RGLLayoutItem[]): LayoutItemJSON[] {
  return rglLayout.map((item) => ({
    chartId: item.i,
    x: item.x,
    y: item.y,
    width: item.w,
    height: item.h,
  }));
}

/**
 * DashboardGrid Component
 */
export function DashboardGrid({
  layout,
  charts,
  chartData,
  chartLoading,
  chartErrors,
  editMode = false,
  theme = 'light',
  showGrid = false,
  showAlignmentGuides = true,
  enableKeyboardNav = true,
  onLayoutChange,
  onChartRemove,
  onChartConfigure,
  onChartExpand,
  onChartRefresh,
  onAddChart,
  renderChart,
  className = '',
  selectedChartId: controlledSelectedChartId,
  onChartSelect,
}: DashboardGridProps): React.ReactElement {
  const containerRef = useRef<HTMLDivElement>(null);
  const [currentBreakpoint, setCurrentBreakpoint] = useState<string>('lg');
  const [isDragging, setIsDragging] = useState(false);
  const [_draggingItem, setDraggingItem] = useState<RGLLayoutItem | null>(null);
  const [alignmentGuides, setAlignmentGuides] = useState<{
    vertical: number[];
    horizontal: number[];
  }>({
    vertical: [],
    horizontal: [],
  });
  // Keyboard navigation state (internal if not controlled)
  const [internalSelectedChartId, setInternalSelectedChartId] = useState<ChartId | null>(null);

  // Use controlled or uncontrolled selection
  const isControlled = controlledSelectedChartId !== undefined;
  const selectedChartId = isControlled ? controlledSelectedChartId : internalSelectedChartId;
  const setSelectedChartId = useCallback(
    (chartId: ChartId | null) => {
      if (isControlled) {
        onChartSelect?.(chartId);
      } else {
        setInternalSelectedChartId(chartId);
      }
    },
    [isControlled, onChartSelect]
  );

  // Generate responsive layouts
  const layouts = useMemo(() => generateResponsiveLayouts(layout.items), [layout.items]);

  // Handle layout change from react-grid-layout
  const handleLayoutChange = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (currentLayout: any, _allLayouts: any) => {
      if (!onLayoutChange) return;

      // Only update from the large breakpoint to maintain consistency
      if (currentBreakpoint !== 'lg') return;

      // Convert back to domain format
      const items = fromRGLLayout(currentLayout as RGLLayoutItem[]);

      // Create new DashboardLayout with updated items
      const reconstitutedItems = items.map((item) => LayoutItem.reconstitute(item));
      const newDashboardLayout = DashboardLayout.create(
        layout.columns,
        layout.rowHeight,
        reconstitutedItems
      );

      onLayoutChange(newDashboardLayout);
    },
    [layout.columns, layout.rowHeight, onLayoutChange, currentBreakpoint]
  );

  // Handle breakpoint change
  const handleBreakpointChange = useCallback((newBreakpoint: string) => {
    setCurrentBreakpoint(newBreakpoint);
  }, []);

  // Calculate alignment guides based on other items
  const calculateAlignmentGuides = useCallback(
    (draggedItem: RGLLayoutItem, allItems: readonly LayoutItem[]) => {
      const vertical: number[] = [];
      const horizontal: number[] = [];

      const dragLeft = draggedItem.x;
      const dragRight = draggedItem.x + draggedItem.w;
      const dragTop = draggedItem.y;
      const dragBottom = draggedItem.y + draggedItem.h;

      // Check alignment with other items
      allItems.forEach((item) => {
        if (item.chartId === draggedItem.i) return; // Skip the dragged item

        const itemLeft = item.x;
        const itemRight = item.x + item.width;
        const itemTop = item.y;
        const itemBottom = item.y + item.height;

        // Vertical alignments (left and right edges)
        if (dragLeft === itemLeft) vertical.push(itemLeft);
        if (dragLeft === itemRight) vertical.push(itemRight);
        if (dragRight === itemLeft) vertical.push(itemLeft);
        if (dragRight === itemRight) vertical.push(itemRight);

        // Horizontal alignments (top and bottom edges)
        // Convert grid units to pixels
        const topPx = itemTop * (layout.rowHeight + 16);
        const bottomPx = itemBottom * (layout.rowHeight + 16);
        const dragTopPx = dragTop * (layout.rowHeight + 16);
        const dragBottomPx = dragBottom * (layout.rowHeight + 16);

        if (Math.abs(dragTopPx - topPx) < 5) horizontal.push(topPx);
        if (Math.abs(dragTopPx - bottomPx) < 5) horizontal.push(bottomPx);
        if (Math.abs(dragBottomPx - topPx) < 5) horizontal.push(topPx);
        if (Math.abs(dragBottomPx - bottomPx) < 5) horizontal.push(bottomPx);
      });

      // Remove duplicates
      return {
        vertical: [...new Set(vertical)],
        horizontal: [...new Set(horizontal)],
      };
    },
    [layout.rowHeight]
  );

  // Handle drag start
  const handleDragStart = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (_layoutItems: any, oldItem: any, _newItem: any, _placeholder: any, _e: any, _element: any) => {
      setIsDragging(true);
      setDraggingItem(oldItem as RGLLayoutItem);
    },
    []
  );

  // Handle drag
  const handleDrag = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (_layoutItems: any, _oldItem: any, newItem: any, _placeholder: any, _e: any, _element: any) => {
      if (!showAlignmentGuides || !editMode) return;

      setDraggingItem(newItem as RGLLayoutItem);
      const guides = calculateAlignmentGuides(newItem as RGLLayoutItem, layout.items);
      setAlignmentGuides(guides);
    },
    [showAlignmentGuides, editMode, layout.items, calculateAlignmentGuides]
  );

  // Handle drag stop
  const handleDragStop = useCallback(() => {
    setIsDragging(false);
    setDraggingItem(null);
    setAlignmentGuides({ vertical: [], horizontal: [] });
  }, []);

  // Handle resize start
  const handleResizeStart = useCallback(() => {
    setIsDragging(true);
  }, []);

  // Handle resize
  const handleResize = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (_layoutItems: any, _oldItem: any, newItem: any, _placeholder: any, _e: any, _element: any) => {
      if (!showAlignmentGuides || !editMode) return;

      setDraggingItem(newItem as RGLLayoutItem);
      const guides = calculateAlignmentGuides(newItem as RGLLayoutItem, layout.items);
      setAlignmentGuides(guides);
    },
    [showAlignmentGuides, editMode, layout.items, calculateAlignmentGuides]
  );

  // Handle resize stop
  const handleResizeStop = useCallback(() => {
    setIsDragging(false);
    setDraggingItem(null);
    setAlignmentGuides({ vertical: [], horizontal: [] });
  }, []);

  // Keyboard navigation handlers
  useEffect(() => {
    if (!editMode || !enableKeyboardNav) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't handle if user is typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      // Tab to cycle through charts
      if (e.key === 'Tab' && !e.shiftKey && layout.items.length > 0) {
        e.preventDefault();
        const currentIndex = selectedChartId
          ? layout.items.findIndex((item) => item.chartId === selectedChartId)
          : -1;
        const nextIndex = (currentIndex + 1) % layout.items.length;
        setSelectedChartId(layout.items[nextIndex].chartId);
        return;
      }

      // Shift+Tab to cycle backwards
      if (e.key === 'Tab' && e.shiftKey && layout.items.length > 0) {
        e.preventDefault();
        const currentIndex = selectedChartId
          ? layout.items.findIndex((item) => item.chartId === selectedChartId)
          : 0;
        const prevIndex = currentIndex <= 0 ? layout.items.length - 1 : currentIndex - 1;
        setSelectedChartId(layout.items[prevIndex].chartId);
        return;
      }

      // Only handle arrow keys and delete if a chart is selected
      if (!selectedChartId) return;

      const selectedItem = layout.items.find((item) => item.chartId === selectedChartId);
      if (!selectedItem) return;

      // Escape to deselect
      if (e.key === 'Escape') {
        e.preventDefault();
        setSelectedChartId(null);
        return;
      }

      // Delete to remove chart
      if ((e.key === 'Delete' || e.key === 'Backspace') && onChartRemove) {
        e.preventDefault();
        onChartRemove(selectedChartId);
        setSelectedChartId(null);
        return;
      }

      // Arrow keys to move (or resize with Shift)
      const isResize = e.shiftKey;
      let dx = 0,
        dy = 0,
        dw = 0,
        dh = 0;

      switch (e.key) {
        case 'ArrowLeft':
          if (isResize) dw = -1;
          else dx = -1;
          break;
        case 'ArrowRight':
          if (isResize) dw = 1;
          else dx = 1;
          break;
        case 'ArrowUp':
          if (isResize) dh = -1;
          else dy = -1;
          break;
        case 'ArrowDown':
          if (isResize) dh = 1;
          else dy = 1;
          break;
        default:
          return;
      }

      e.preventDefault();

      // Calculate new position/size
      const newX = Math.max(
        0,
        Math.min(layout.columns - selectedItem.width - dw, selectedItem.x + dx)
      );
      const newY = Math.max(0, selectedItem.y + dy);
      const newW = Math.max(
        DEFAULT_LAYOUT_ITEM.minWidth,
        Math.min(layout.columns - selectedItem.x, selectedItem.width + dw)
      );
      const newH = Math.max(DEFAULT_LAYOUT_ITEM.minHeight, selectedItem.height + dh);

      // Check if anything changed
      if (
        newX === selectedItem.x &&
        newY === selectedItem.y &&
        newW === selectedItem.width &&
        newH === selectedItem.height
      ) {
        return;
      }

      // Update layout
      if (onLayoutChange) {
        try {
          const updatedItem = LayoutItem.create(
            selectedChartId,
            newX,
            newY,
            newW,
            newH,
            layout.columns
          );
          const newItems = layout.items.map((item) =>
            item.chartId === selectedChartId ? updatedItem : item
          );
          const newLayout = DashboardLayout.create(layout.columns, layout.rowHeight, newItems);
          onLayoutChange(newLayout);
        } catch {
          // Invalid move, ignore
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editMode, enableKeyboardNav, layout, selectedChartId, onLayoutChange, onChartRemove]);

  // Calculate margin based on row height
  const margin: [number, number] = [16, 16];

  // Grid background style for edit mode
  const gridStyle = useMemo(() => {
    if (!editMode || !showGrid) return {};

    const cols = COLS[currentBreakpoint as keyof typeof COLS] || 12;
    const cellWidth = `calc((100% - ${(cols - 1) * margin[0]}px) / ${cols})`;

    return {
      backgroundImage: `
        linear-gradient(to right, hsl(var(--muted-foreground) / 0.1) 1px, transparent 1px),
        linear-gradient(to bottom, hsl(var(--muted-foreground) / 0.1) 1px, transparent 1px)
      `,
      backgroundSize: `calc(${cellWidth} + ${margin[0]}px) ${layout.rowHeight + margin[1]}px`,
    };
  }, [editMode, showGrid, currentBreakpoint, margin, layout.rowHeight]);

  // Empty state
  if (layout.isEmpty) {
    return (
      <div
        ref={containerRef}
        className={`flex min-h-[400px] items-center justify-center rounded-lg border-2 border-dashed bg-muted/20 ${className}`}
      >
        {editMode && onAddChart ? (
          <DropZone onClick={onAddChart} />
        ) : (
          <div className="text-center">
            <p className="text-muted-foreground">
              {editMode ? 'Click "Add Chart" to get started' : 'This dashboard has no charts yet'}
            </p>
          </div>
        )}
      </div>
    );
  }

  // Get container dimensions for alignment guides
  const containerWidth = containerRef.current?.clientWidth ?? 0;
  const containerHeight = containerRef.current?.clientHeight ?? 0;

  return (
    <div ref={containerRef} className={`dashboard-grid relative ${className}`} style={gridStyle}>
      {/* Alignment guides overlay */}
      {isDragging &&
        showAlignmentGuides &&
        editMode &&
        (alignmentGuides.vertical.length > 0 || alignmentGuides.horizontal.length > 0) && (
          <AlignmentGuides
            guides={alignmentGuides}
            containerWidth={containerWidth}
            containerHeight={containerHeight}
          />
        )}
      <ResponsiveGridLayout
        className="layout"
        layouts={layouts}
        breakpoints={BREAKPOINTS}
        cols={COLS}
        rowHeight={layout.rowHeight}
        margin={margin}
        containerPadding={[0, 0]}
        isDraggable={editMode && currentBreakpoint === 'lg'}
        isResizable={editMode && currentBreakpoint === 'lg'}
        compactType={null}
        preventCollision={true}
        onLayoutChange={handleLayoutChange}
        onBreakpointChange={handleBreakpointChange}
        onDragStart={handleDragStart}
        onDrag={handleDrag}
        onDragStop={handleDragStop}
        onResizeStart={handleResizeStart}
        onResize={handleResize}
        onResizeStop={handleResizeStop}
        draggableHandle=".cursor-move"
      >
        {layout.items.map((item) => (
          <div key={item.chartId}>
            <GridItem
              chartId={item.chartId}
              chart={charts.get(item.chartId)}
              data={chartData.get(item.chartId)}
              loading={chartLoading?.get(item.chartId) ?? false}
              error={chartErrors?.get(item.chartId)}
              editMode={editMode}
              theme={theme}
              isSelected={selectedChartId === item.chartId}
              onSelect={() => setSelectedChartId(item.chartId)}
              onRemove={onChartRemove ? () => onChartRemove(item.chartId) : undefined}
              onConfigure={onChartConfigure ? () => onChartConfigure(item.chartId) : undefined}
              onExpand={onChartExpand ? () => onChartExpand(item.chartId) : undefined}
              onRefresh={onChartRefresh ? () => onChartRefresh(item.chartId) : undefined}
              renderChart={renderChart}
              style={{ height: '100%' }}
            />
          </div>
        ))}
      </ResponsiveGridLayout>

      {/* Drop zone for adding more charts in edit mode */}
      {editMode && onAddChart && layout.itemCount > 0 && (
        <div className="mt-4 h-32">
          <DropZone onClick={onAddChart} />
        </div>
      )}
    </div>
  );
}

export default DashboardGrid;
