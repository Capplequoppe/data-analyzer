/**
 * LazyChartRenderer Component
 *
 * Lazy-loaded version of ChartRenderer that uses dynamic imports
 * to code-split the ECharts library for better initial bundle size.
 */

import { Loader2 } from 'lucide-react';
import * as React from 'react';
import { Suspense, lazy } from 'react';

import type { ChartRendererProps, ChartRendererWithOptionsProps } from './ChartRenderer';

/**
 * Loading fallback component
 */
function ChartLoadingFallback({
  width = '100%',
  height = 400,
  className = '',
}: {
  width?: string | number;
  height?: string | number;
  className?: string;
}): React.ReactElement {
  return (
    <div
      className={`flex items-center justify-center bg-muted/10 rounded-lg ${className}`}
      style={{
        width: typeof width === 'number' ? `${width}px` : width,
        height: typeof height === 'number' ? `${height}px` : height,
      }}
    >
      <div className="flex flex-col items-center gap-2 text-muted-foreground">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="text-sm">Loading chart...</span>
      </div>
    </div>
  );
}

/**
 * Lazy-loaded ChartRenderer
 */
const LazyChartRendererCore = lazy(() =>
  import('./ChartRenderer').then((module) => ({
    default: module.ChartRenderer,
  }))
);

/**
 * Lazy-loaded ChartRendererWithOptions
 */
const LazyChartRendererWithOptionsCore = lazy(() =>
  import('./ChartRenderer').then((module) => ({
    default: module.ChartRendererWithOptions,
  }))
);

/**
 * LazyChartRenderer - Lazy-loaded version of ChartRenderer
 *
 * Use this component for chart rendering to benefit from code splitting.
 * ECharts will only be loaded when the chart is actually rendered.
 */
export function LazyChartRenderer(props: ChartRendererProps): React.ReactElement {
  return (
    <Suspense
      fallback={
        <ChartLoadingFallback
          width={props.width}
          height={props.height}
          className={props.className}
        />
      }
    >
      <LazyChartRendererCore {...props} />
    </Suspense>
  );
}

LazyChartRenderer.displayName = 'LazyChartRenderer';

/**
 * LazyChartRendererWithOptions - Lazy-loaded version with direct ECharts options
 */
export function LazyChartRendererWithOptions(
  props: ChartRendererWithOptionsProps
): React.ReactElement {
  return (
    <Suspense
      fallback={
        <ChartLoadingFallback
          width={props.width}
          height={props.height}
          className={props.className}
        />
      }
    >
      <LazyChartRendererWithOptionsCore {...props} />
    </Suspense>
  );
}

LazyChartRendererWithOptions.displayName = 'LazyChartRendererWithOptions';

export default LazyChartRenderer;
