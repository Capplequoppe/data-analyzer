/**
 * PieChart Component
 *
 * Specialized component for pie charts showing proportions.
 */

import * as React from 'react';
import { useMemo, memo } from 'react';

import { toEChartsOptions } from '@/infrastructure/visualization/EChartsAdapter';

import { Chart, ChartType } from '@domain/visualization';

import ChartErrorBoundary from './ChartErrorBoundary';
import { ChartRendererWithOptions, ChartRendererProps } from './ChartRenderer';

export interface PieChartProps extends Omit<ChartRendererProps, 'chart'> {
  /** Chart domain object */
  chart: Chart;
  /** Show labels on pie slices */
  showLabels?: boolean;
  /** Show percentage values */
  showPercentages?: boolean;
}

/**
 * PieChart Component
 */
export const PieChart = memo(function PieChart({
  chart,
  data,
  showLabels,
  showPercentages,
  ...props
}: PieChartProps): React.ReactElement {
  // Apply pie-specific overrides
  const modifiedChart = useMemo(() => {
    if (showLabels === undefined && showPercentages === undefined) {
      return chart;
    }

    const currentOptions = chart.options;
    const currentPieOptions =
      currentOptions.typeSpecific.type === 'pie'
        ? currentOptions.typeSpecific.options
        : { innerRadius: 0, showLabels: true, showPercentages: false };

    const newOptions = currentOptions.withTypeSpecific({
      type: 'pie',
      options: {
        innerRadius: 0, // Pie always has 0 inner radius
        showLabels: showLabels ?? currentPieOptions.showLabels,
        showPercentages: showPercentages ?? currentPieOptions.showPercentages,
      },
    });

    return {
      ...chart,
      type: ChartType.PIE,
      options: newOptions,
    } as Chart;
  }, [chart, showLabels, showPercentages]);

  const options = useMemo(() => toEChartsOptions(modifiedChart, data), [modifiedChart, data]);

  return (
    <ChartErrorBoundary chartType="pie">
      <ChartRendererWithOptions options={options} {...props} />
    </ChartErrorBoundary>
  );
});

PieChart.displayName = 'PieChart';

export default PieChart;
