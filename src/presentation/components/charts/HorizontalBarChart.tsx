/**
 * HorizontalBarChart Component
 *
 * Specialized component for horizontal bar charts.
 * Good for rankings and category comparisons with long labels.
 */

import * as React from 'react';
import { useMemo, memo } from 'react';

import { toEChartsOptions } from '@/infrastructure/visualization/EChartsAdapter';

import { Chart, ChartType } from '@domain/visualization';

import ChartErrorBoundary from './ChartErrorBoundary';
import { ChartRendererWithOptions, ChartRendererProps } from './ChartRenderer';

export interface HorizontalBarChartProps extends Omit<ChartRendererProps, 'chart'> {
  /** Chart domain object */
  chart: Chart;
  /** Bar width percentage (0-100) */
  barWidth?: number;
}

/**
 * HorizontalBarChart Component
 */
export const HorizontalBarChart = memo(function HorizontalBarChart({
  chart,
  data,
  barWidth,
  ...props
}: HorizontalBarChartProps): React.ReactElement {
  // Apply horizontal bar-specific overrides
  const modifiedChart = useMemo(() => {
    const currentOptions = chart.options;
    const currentBarOptions =
      currentOptions.typeSpecific.type === 'bar'
        ? currentOptions.typeSpecific.options
        : { stacked: false, barWidth: 50, barGap: 30 };

    const newOptions = currentOptions.withTypeSpecific({
      type: 'bar',
      options: {
        ...currentBarOptions,
        barWidth: barWidth ?? currentBarOptions.barWidth,
      },
    });

    return {
      ...chart,
      type: ChartType.HORIZONTAL_BAR,
      options: newOptions,
    } as Chart;
  }, [chart, barWidth]);

  const options = useMemo(() => toEChartsOptions(modifiedChart, data), [modifiedChart, data]);

  return (
    <ChartErrorBoundary chartType="horizontal-bar">
      <ChartRendererWithOptions options={options} {...props} />
    </ChartErrorBoundary>
  );
});

HorizontalBarChart.displayName = 'HorizontalBarChart';

export default HorizontalBarChart;
