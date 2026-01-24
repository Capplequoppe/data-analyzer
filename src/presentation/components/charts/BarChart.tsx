/**
 * BarChart Component
 *
 * Specialized component for bar charts with type-specific options.
 */

import * as React from 'react';
import { useMemo, memo } from 'react';

import { toEChartsOptions } from '@/infrastructure/visualization/EChartsAdapter';

import { Chart, ChartType } from '@domain/visualization';

import ChartErrorBoundary from './ChartErrorBoundary';
import { ChartRendererWithOptions, ChartRendererProps } from './ChartRenderer';

export interface BarChartProps extends Omit<ChartRendererProps, 'chart'> {
  /** Chart domain object */
  chart: Chart;
  /** Stack bars on top of each other */
  stacked?: boolean;
  /** Bar width percentage (0-100) */
  barWidth?: number;
  /** Gap between bars percentage (0-100) */
  barGap?: number;
}

/**
 * BarChart Component
 */
export const BarChart = memo(function BarChart({
  chart,
  data,
  stacked,
  barWidth,
  barGap,
  ...props
}: BarChartProps): React.ReactElement {
  // Apply bar-specific overrides
  const modifiedChart = useMemo(() => {
    if (stacked === undefined && barWidth === undefined && barGap === undefined) {
      return chart;
    }

    const currentOptions = chart.options;
    const currentBarOptions =
      currentOptions.typeSpecific.type === 'bar'
        ? currentOptions.typeSpecific.options
        : { stacked: false, barWidth: 50, barGap: 30 };

    const newOptions = currentOptions.withTypeSpecific({
      type: 'bar',
      options: {
        stacked: stacked ?? currentBarOptions.stacked,
        barWidth: barWidth ?? currentBarOptions.barWidth,
        barGap: barGap ?? currentBarOptions.barGap,
      },
    });

    return {
      ...chart,
      type: ChartType.BAR,
      options: newOptions,
    } as Chart;
  }, [chart, stacked, barWidth, barGap]);

  const options = useMemo(() => toEChartsOptions(modifiedChart, data), [modifiedChart, data]);

  return (
    <ChartErrorBoundary chartType="bar">
      <ChartRendererWithOptions options={options} {...props} />
    </ChartErrorBoundary>
  );
});

BarChart.displayName = 'BarChart';

export default BarChart;
