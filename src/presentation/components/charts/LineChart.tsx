/**
 * LineChart Component
 *
 * Specialized component for line charts with type-specific options.
 */

import * as React from 'react';
import { useMemo, memo } from 'react';

import { toEChartsOptions } from '@/infrastructure/visualization/EChartsAdapter';

import { Chart, ChartType } from '@domain/visualization';

import ChartErrorBoundary from './ChartErrorBoundary';
import { ChartRendererWithOptions, ChartRendererProps } from './ChartRenderer';

export interface LineChartProps extends Omit<ChartRendererProps, 'chart'> {
  /** Chart domain object (must be LINE type) */
  chart: Chart;
  /** Smooth lines (curves vs straight) */
  smooth?: boolean;
  /** Show data point markers */
  showPoints?: boolean;
  /** Fill area below line */
  areaFill?: boolean;
  /** Step line style */
  stepped?: boolean;
}

/**
 * LineChart Component
 */
export const LineChart = memo(function LineChart({
  chart,
  data,
  smooth,
  showPoints,
  areaFill,
  stepped,
  ...props
}: LineChartProps): React.ReactElement {
  // Apply line-specific overrides to chart options
  const modifiedChart = useMemo(() => {
    // Only apply overrides if explicitly provided
    if (
      smooth === undefined &&
      showPoints === undefined &&
      areaFill === undefined &&
      stepped === undefined
    ) {
      return chart;
    }

    const currentOptions = chart.options;
    const currentLineOptions =
      currentOptions.typeSpecific.type === 'line'
        ? currentOptions.typeSpecific.options
        : { smooth: true, showPoints: true, areaFill: false, stepped: false };

    const newOptions = currentOptions.withTypeSpecific({
      type: 'line',
      options: {
        smooth: smooth ?? currentLineOptions.smooth,
        showPoints: showPoints ?? currentLineOptions.showPoints,
        areaFill: areaFill ?? currentLineOptions.areaFill,
        stepped: stepped ?? currentLineOptions.stepped,
      },
    });

    // Create a modified chart with new options
    // Since Chart is immutable, we work with a view model here
    return {
      ...chart,
      type: ChartType.LINE,
      options: newOptions,
    } as Chart;
  }, [chart, smooth, showPoints, areaFill, stepped]);

  // Generate ECharts options
  const options = useMemo(() => toEChartsOptions(modifiedChart, data), [modifiedChart, data]);

  return (
    <ChartErrorBoundary chartType="line">
      <ChartRendererWithOptions options={options} {...props} />
    </ChartErrorBoundary>
  );
});

LineChart.displayName = 'LineChart';

export default LineChart;
