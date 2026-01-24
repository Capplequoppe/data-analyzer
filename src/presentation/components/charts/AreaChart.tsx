/**
 * AreaChart Component
 *
 * Specialized component for area charts (line with filled area).
 */

import * as React from 'react';
import { useMemo, memo } from 'react';

import { toEChartsOptions } from '@/infrastructure/visualization/EChartsAdapter';

import { Chart, ChartType } from '@domain/visualization';

import ChartErrorBoundary from './ChartErrorBoundary';
import { ChartRendererWithOptions, ChartRendererProps } from './ChartRenderer';

export interface AreaChartProps extends Omit<ChartRendererProps, 'chart'> {
  /** Chart domain object */
  chart: Chart;
  /** Smooth lines */
  smooth?: boolean;
  /** Stack areas */
  stacked?: boolean;
}

/**
 * AreaChart Component
 */
export const AreaChart = memo(function AreaChart({
  chart,
  data,
  smooth = true,
  stacked = false,
  ...props
}: AreaChartProps): React.ReactElement {
  const modifiedChart = useMemo(() => {
    const currentOptions = chart.options;

    const newOptions = currentOptions.withTypeSpecific({
      type: 'line',
      options: {
        smooth,
        showPoints: false,
        areaFill: true,
        stepped: false,
      },
    });

    return {
      ...chart,
      type: stacked ? ChartType.STACKED_AREA : ChartType.AREA,
      options: newOptions,
    } as Chart;
  }, [chart, smooth, stacked]);

  const options = useMemo(() => toEChartsOptions(modifiedChart, data), [modifiedChart, data]);

  return (
    <ChartErrorBoundary chartType="area">
      <ChartRendererWithOptions options={options} {...props} />
    </ChartErrorBoundary>
  );
});

AreaChart.displayName = 'AreaChart';

export default AreaChart;
