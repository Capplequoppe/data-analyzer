/**
 * ChartRenderer Component
 *
 * Base component that renders charts using ECharts.
 * Handles responsive sizing, loading states, and error boundaries.
 */

import * as echarts from 'echarts';
import type { EChartsType, EChartsOption } from 'echarts';
import { Loader2, AlertCircle, BarChart3 } from 'lucide-react';
import * as React from 'react';
import { useEffect, useRef, useCallback, memo, useState } from 'react';

import { toEChartsOptions, QueryResultData } from '@/infrastructure/visualization/EChartsAdapter';

import { Chart } from '@domain/visualization';

import { Alert, AlertDescription, AlertTitle, Button } from '@presentation/components/ui';

/**
 * Debounce helper
 */
function debounce<T extends (...args: unknown[]) => void>(fn: T, delay: number): T {
  let timeoutId: ReturnType<typeof setTimeout>;
  return ((...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  }) as T;
}

/**
 * ChartRenderer Props
 */
export interface ChartRendererProps {
  /** Chart domain object */
  chart: Chart;
  /** Query result data */
  data: QueryResultData;
  /** Width (CSS value or number) */
  width?: string | number;
  /** Height (CSS value or number) */
  height?: string | number;
  /** Loading state */
  loading?: boolean;
  /** Callback when chart is ready */
  onChartReady?: (instance: EChartsType) => void;
  /** Event handlers */
  onEvents?: Record<string, (params: unknown) => void>;
  /** Custom class name */
  className?: string;
  /** Theme mode */
  theme?: 'light' | 'dark';
}

/**
 * ChartRenderer with direct ECharts options
 */
export interface ChartRendererWithOptionsProps {
  /** ECharts options */
  options: EChartsOption;
  /** Width (CSS value or number) */
  width?: string | number;
  /** Height (CSS value or number) */
  height?: string | number;
  /** Loading state */
  loading?: boolean;
  /** Callback when chart is ready */
  onChartReady?: (instance: EChartsType) => void;
  /** Event handlers */
  onEvents?: Record<string, (params: unknown) => void>;
  /** Custom class name */
  className?: string;
  /** Theme mode */
  theme?: 'light' | 'dark';
}

/**
 * Empty State Component
 */
function EmptyState({ message }: { message: string }): React.ReactElement {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center text-muted-foreground">
      <BarChart3 className="h-12 w-12 opacity-50" />
      <p className="mt-4 text-sm">{message}</p>
    </div>
  );
}

/**
 * Loading State Component
 */
function LoadingState(): React.ReactElement {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
    </div>
  );
}

/**
 * Error Fallback Component
 */
function ErrorFallback({
  error,
  onRetry,
}: {
  error: Error;
  onRetry: () => void;
}): React.ReactElement {
  return (
    <Alert variant="destructive" className="m-4">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>Chart Error</AlertTitle>
      <AlertDescription className="mt-2">
        <p className="text-sm">{error.message}</p>
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
          Retry
        </Button>
      </AlertDescription>
    </Alert>
  );
}

/**
 * Base chart renderer with ECharts options
 */
export const ChartRendererWithOptions = memo(function ChartRendererWithOptions({
  options,
  width = '100%',
  height = 400,
  loading = false,
  onChartReady,
  onEvents,
  className = '',
  theme = 'light',
}: ChartRendererWithOptionsProps): React.ReactElement {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<EChartsType | null>(null);
  const [error, setError] = useState<Error | null>(null);

  // Initialize chart
  useEffect(() => {
    if (!containerRef.current) return;

    try {
      // Initialize ECharts instance
      chartRef.current = echarts.init(containerRef.current, theme === 'dark' ? 'dark' : undefined);

      // Notify parent when chart is ready
      if (onChartReady && chartRef.current) {
        onChartReady(chartRef.current);
      }

      // ResizeObserver for responsive sizing
      const resizeObserver = new ResizeObserver(
        debounce(() => {
          chartRef.current?.resize();
        }, 100)
      );
      resizeObserver.observe(containerRef.current);

      // Cleanup on unmount
      return () => {
        resizeObserver.disconnect();
        chartRef.current?.dispose();
        chartRef.current = null;
      };
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to initialize chart'));
    }
  }, [theme, onChartReady]);

  // Update chart options
  useEffect(() => {
    if (!chartRef.current || !options) return;

    try {
      chartRef.current.setOption(options, true);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to render chart'));
    }
  }, [options]);

  // Bind events
  useEffect(() => {
    if (!chartRef.current || !onEvents) return;

    const chart = chartRef.current;
    Object.entries(onEvents).forEach(([eventName, handler]) => {
      chart.on(eventName, handler);
    });

    return () => {
      Object.entries(onEvents).forEach(([eventName, handler]) => {
        chart.off(eventName, handler);
      });
    };
  }, [onEvents]);

  // Show loading state
  useEffect(() => {
    if (chartRef.current) {
      if (loading) {
        chartRef.current.showLoading();
      } else {
        chartRef.current.hideLoading();
      }
    }
  }, [loading]);

  const handleRetry = useCallback(() => {
    setError(null);
    if (chartRef.current && options) {
      try {
        chartRef.current.setOption(options, true);
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Failed to render chart'));
      }
    }
  }, [options]);

  if (error) {
    return <ErrorFallback error={error} onRetry={handleRetry} />;
  }

  if (loading && !chartRef.current) {
    return (
      <div
        className={`relative ${className}`}
        style={{
          width: typeof width === 'number' ? `${width}px` : width,
          height: typeof height === 'number' ? `${height}px` : height,
        }}
      >
        <LoadingState />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative ${className}`}
      style={{
        width: typeof width === 'number' ? `${width}px` : width,
        height: typeof height === 'number' ? `${height}px` : height,
      }}
    />
  );
});

ChartRendererWithOptions.displayName = 'ChartRendererWithOptions';

/**
 * Main ChartRenderer that takes a Chart domain object
 */
export const ChartRenderer = memo(function ChartRenderer({
  chart,
  data,
  width = '100%',
  height = 400,
  loading = false,
  onChartReady,
  onEvents,
  className = '',
  theme = 'light',
}: ChartRendererProps): React.ReactElement {
  // Check if we have data
  const hasData = data.rows.length > 0;

  // Check if chart mapping is complete
  const validation = chart.mapping.validateForChartType(chart.type);

  // Generate ECharts options from domain model (must be called unconditionally for hooks rules)
  const options = React.useMemo(
    () => (validation.valid && hasData ? toEChartsOptions(chart, data) : null),
    [chart, data, validation.valid, hasData]
  );

  // Container style for empty/error states
  const containerStyle = {
    width: typeof width === 'number' ? `${width}px` : width,
    height: typeof height === 'number' ? `${height}px` : height,
  };

  if (!validation.valid) {
    return (
      <div className={`relative ${className}`} style={containerStyle}>
        <EmptyState message={validation.errors[0] || 'Chart configuration is incomplete'} />
      </div>
    );
  }

  if (!hasData) {
    return (
      <div className={`relative ${className}`} style={containerStyle}>
        <EmptyState message="No data available" />
      </div>
    );
  }

  return (
    <ChartRendererWithOptions
      options={options!}
      width={width}
      height={height}
      loading={loading}
      onChartReady={onChartReady}
      onEvents={onEvents}
      className={className}
      theme={theme}
    />
  );
});

ChartRenderer.displayName = 'ChartRenderer';

export default ChartRenderer;
