/**
 * DonutChart Component
 *
 * Specialized component for donut charts (pie with center hole).
 */

import * as React from 'react';
import { useMemo, memo } from 'react';

import { toEChartsOptions } from '@/infrastructure/visualization/EChartsAdapter';

import { Chart, ChartType } from '@domain/visualization';

import ChartErrorBoundary from './ChartErrorBoundary';
import { ChartRendererWithOptions, ChartRendererProps } from './ChartRenderer';

export interface DonutChartProps extends Omit<ChartRendererProps, 'chart'> {
  /** Chart domain object */
  chart: Chart;
  /** Inner radius percentage (0-100), controls hole size */
  innerRadius?: number;
  /** Show labels on slices */
  showLabels?: boolean;
  /** Show percentage values */
  showPercentages?: boolean;
}

/**
 * DonutChart Component
 */
export const DonutChart = memo(function DonutChart({
  chart,
  data,
  innerRadius = 50,
  showLabels,
  showPercentages,
  ...props
}: DonutChartProps): React.ReactElement {
  // Apply donut-specific overrides
  const modifiedChart = useMemo(() => {
    const currentOptions = chart.options;
    const currentPieOptions =
      currentOptions.typeSpecific.type === 'pie'
        ? currentOptions.typeSpecific.options
        : { innerRadius: 50, showLabels: true, showPercentages: true };

    const newOptions = currentOptions.withTypeSpecific({
      type: 'pie',
      options: {
        innerRadius: innerRadius ?? currentPieOptions.innerRadius,
        showLabels: showLabels ?? currentPieOptions.showLabels,
        showPercentages: showPercentages ?? currentPieOptions.showPercentages,
      },
    });

    return {
      ...chart,
      type: ChartType.DONUT,
      options: newOptions,
    } as Chart;
  }, [chart, innerRadius, showLabels, showPercentages]);

  const options = useMemo(() => toEChartsOptions(modifiedChart, data), [modifiedChart, data]);

  return (
    <ChartErrorBoundary chartType="donut">
      <ChartRendererWithOptions options={options} {...props} />
    </ChartErrorBoundary>
  );
});

DonutChart.displayName = 'DonutChart';

export default DonutChart;
