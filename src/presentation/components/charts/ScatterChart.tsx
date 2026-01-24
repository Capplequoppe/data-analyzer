/**
 * ScatterChart Component
 *
 * Specialized component for scatter/bubble charts.
 */

import * as React from 'react';
import { useMemo, memo } from 'react';

import { toEChartsOptions } from '@/infrastructure/visualization/EChartsAdapter';

import { Chart, ChartType } from '@domain/visualization';

import ChartErrorBoundary from './ChartErrorBoundary';
import { ChartRendererWithOptions, ChartRendererProps } from './ChartRenderer';

export interface ScatterChartProps extends Omit<ChartRendererProps, 'chart'> {
  /** Chart domain object */
  chart: Chart;
  /** Minimum point size */
  pointSizeMin?: number;
  /** Maximum point size (for bubble effect) */
  pointSizeMax?: number;
}

/**
 * ScatterChart Component
 */
export const ScatterChart = memo(function ScatterChart({
  chart,
  data,
  pointSizeMin = 5,
  pointSizeMax = 20,
  ...props
}: ScatterChartProps): React.ReactElement {
  const modifiedChart = useMemo(() => {
    const currentOptions = chart.options;

    const newOptions = currentOptions.withTypeSpecific({
      type: 'scatter',
      options: {
        pointSizeMin,
        pointSizeMax,
      },
    });

    return {
      ...chart,
      type: ChartType.SCATTER,
      options: newOptions,
    } as Chart;
  }, [chart, pointSizeMin, pointSizeMax]);

  const options = useMemo(() => toEChartsOptions(modifiedChart, data), [modifiedChart, data]);

  return (
    <ChartErrorBoundary chartType="scatter">
      <ChartRendererWithOptions options={options} {...props} />
    </ChartErrorBoundary>
  );
});

ScatterChart.displayName = 'ScatterChart';

export default ScatterChart;
