/**
 * EChartsAdapter
 *
 * Converts domain Chart configurations to ECharts options.
 * This adapter layer keeps our domain clean and provides a single point
 * of change if we ever need to switch chart libraries.
 */

import type { EChartsOption, SeriesOption } from 'echarts';

import {
  Chart,
  ChartType,
  ChartOptions,
  DataMapping,
  chartTypeIsCartesian,
} from '@domain/visualization';

/**
 * Query result data structure
 */
export interface QueryResultData {
  columns: string[];
  rows: Record<string, unknown>[];
}

/**
 * Convert a Chart domain object and query data to ECharts options
 */
export function toEChartsOptions(chart: Chart, data: QueryResultData): EChartsOption {
  const { type, mapping, options } = chart;

  switch (type) {
    case ChartType.LINE:
      return lineChartOptions(mapping, options, data);
    case ChartType.BAR:
      return barChartOptions(mapping, options, data, false);
    case ChartType.HORIZONTAL_BAR:
      return barChartOptions(mapping, options, data, true);
    case ChartType.PIE:
      return pieChartOptions(mapping, options, data, 0);
    case ChartType.DONUT:
      return pieChartOptions(mapping, options, data, 50);
    case ChartType.AREA:
      return areaChartOptions(mapping, options, data, false);
    case ChartType.STACKED_AREA:
      return areaChartOptions(mapping, options, data, true);
    case ChartType.SCATTER:
      return scatterChartOptions(mapping, options, data);
    case ChartType.RADAR:
      return radarChartOptions(mapping, options, data);
    case ChartType.TREEMAP:
      return treemapChartOptions(mapping, options, data);
    case ChartType.HEATMAP:
      return heatmapChartOptions(mapping, options, data);
    default:
      return lineChartOptions(mapping, options, data);
  }
}

/**
 * Generate common options shared across chart types
 */
function commonOptions(options: ChartOptions): Partial<EChartsOption> {
  return {
    title: options.title.show
      ? {
          text: options.title.text ?? undefined,
          top: options.title.position === 'top' ? 10 : undefined,
          bottom: options.title.position === 'bottom' ? 10 : undefined,
          left: 'center',
        }
      : undefined,
    tooltip: options.tooltip.show
      ? {
          trigger: 'item',
          formatter: options.tooltip.format ?? undefined,
        }
      : undefined,
    legend: options.legend.show
      ? {
          show: true,
          top: options.legend.position === 'top' ? 30 : undefined,
          bottom: options.legend.position === 'bottom' ? 10 : undefined,
          left: options.legend.position === 'left' ? 10 : undefined,
          right: options.legend.position === 'right' ? 10 : undefined,
          orient: options.legend.orientation,
        }
      : undefined,
    color: options.colors as string[],
  };
}

/**
 * Generate grid options for cartesian charts
 */
function gridOptions(options: ChartOptions): { grid: EChartsOption['grid'] } {
  return {
    grid: {
      left: '10%',
      right: '10%',
      bottom: '15%',
      top: options.legend.show ? 60 : 40,
      containLabel: true,
    },
  };
}

/**
 * Generate axis options
 */
function axisOptions(
  options: ChartOptions,
  mapping: DataMapping,
  data: QueryResultData,
  horizontal = false
): { xAxis: EChartsOption['xAxis']; yAxis: EChartsOption['yAxis'] } {
  const categories = mapping.categoryField
    ? data.rows.map((row) => String(row[mapping.categoryField!] ?? ''))
    : [];

  const categoryAxis = {
    type: 'category' as const,
    data: categories,
    name: options.axis.xAxis.label ?? undefined,
    show: options.axis.xAxis.show,
    axisLine: { show: true },
    axisTick: { show: true },
    splitLine: { show: options.axis.xAxis.gridLines },
  };

  const valueAxis = {
    type: 'value' as const,
    name: options.axis.yAxis.label ?? undefined,
    show: options.axis.yAxis.show,
    splitLine: { show: options.axis.yAxis.gridLines },
  };

  return horizontal
    ? { xAxis: valueAxis, yAxis: categoryAxis }
    : { xAxis: categoryAxis, yAxis: valueAxis };
}

/**
 * Extract series data from query results
 */
function extractSeriesData(
  mapping: DataMapping,
  data: QueryResultData
): { name: string; data: (number | null)[] }[] {
  return mapping.valueFields.map((vf) => ({
    name: vf.label,
    data: data.rows.map((row) => {
      const val = row[vf.field];
      return val === null || val === undefined ? null : Number(val);
    }),
  }));
}

/**
 * Line chart options
 */
function lineChartOptions(
  mapping: DataMapping,
  options: ChartOptions,
  data: QueryResultData
): EChartsOption {
  const seriesData = extractSeriesData(mapping, data);
  const lineOptions =
    options.typeSpecific.type === 'line'
      ? options.typeSpecific.options
      : { smooth: true, showPoints: true, areaFill: false, stepped: false };

  const series: SeriesOption[] = seriesData.map((s, idx) => ({
    name: s.name,
    type: 'line',
    data: s.data,
    smooth: lineOptions.smooth,
    showSymbol: lineOptions.showPoints,
    step: lineOptions.stepped ? 'middle' : false,
    areaStyle: lineOptions.areaFill ? {} : undefined,
    itemStyle: mapping.valueFields[idx]?.color
      ? { color: mapping.valueFields[idx].color! }
      : undefined,
  }));

  return {
    ...commonOptions(options),
    ...gridOptions(options),
    ...axisOptions(options, mapping, data),
    tooltip: {
      ...((commonOptions(options).tooltip as object) || {}),
      trigger: 'axis',
    },
    series,
  };
}

/**
 * Bar chart options
 */
function barChartOptions(
  mapping: DataMapping,
  options: ChartOptions,
  data: QueryResultData,
  horizontal: boolean
): EChartsOption {
  const seriesData = extractSeriesData(mapping, data);
  const barOptions =
    options.typeSpecific.type === 'bar'
      ? options.typeSpecific.options
      : { stacked: false, barWidth: 50, barGap: 30 };

  const series: SeriesOption[] = seriesData.map((s, idx) => ({
    name: s.name,
    type: 'bar',
    data: s.data,
    stack: barOptions.stacked ? 'stack' : undefined,
    barWidth: `${barOptions.barWidth}%`,
    barGap: `${barOptions.barGap}%`,
    itemStyle: mapping.valueFields[idx]?.color
      ? { color: mapping.valueFields[idx].color! }
      : undefined,
  }));

  return {
    ...commonOptions(options),
    ...gridOptions(options),
    ...axisOptions(options, mapping, data, horizontal),
    tooltip: {
      ...((commonOptions(options).tooltip as object) || {}),
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
    },
    series,
  };
}

/**
 * Area chart options
 */
function areaChartOptions(
  mapping: DataMapping,
  options: ChartOptions,
  data: QueryResultData,
  stacked: boolean
): EChartsOption {
  const seriesData = extractSeriesData(mapping, data);
  const lineOptions =
    options.typeSpecific.type === 'line'
      ? options.typeSpecific.options
      : { smooth: true, showPoints: false, areaFill: true, stepped: false };

  const series: SeriesOption[] = seriesData.map((s, idx) => ({
    name: s.name,
    type: 'line',
    data: s.data,
    smooth: lineOptions.smooth,
    showSymbol: lineOptions.showPoints,
    stack: stacked ? 'total' : undefined,
    areaStyle: {
      opacity: stacked ? 0.8 : 0.4,
    },
    itemStyle: mapping.valueFields[idx]?.color
      ? { color: mapping.valueFields[idx].color! }
      : undefined,
  }));

  return {
    ...commonOptions(options),
    ...gridOptions(options),
    ...axisOptions(options, mapping, data),
    tooltip: {
      ...((commonOptions(options).tooltip as object) || {}),
      trigger: 'axis',
    },
    series,
  };
}

/**
 * Pie/Donut chart options
 */
function pieChartOptions(
  mapping: DataMapping,
  options: ChartOptions,
  data: QueryResultData,
  innerRadius: number
): EChartsOption {
  const valueField = mapping.valueFields[0];
  if (!valueField || !mapping.categoryField) {
    return { ...commonOptions(options), series: [] };
  }

  const pieOptions =
    options.typeSpecific.type === 'pie'
      ? options.typeSpecific.options
      : { innerRadius, showLabels: true, showPercentages: false };

  const pieData = data.rows.map((row) => ({
    name: String(row[mapping.categoryField!] ?? ''),
    value: Number(row[valueField.field] ?? 0),
  }));

  return {
    ...commonOptions(options),
    tooltip: {
      ...((commonOptions(options).tooltip as object) || {}),
      trigger: 'item',
      formatter: pieOptions.showPercentages ? '{b}: {c} ({d}%)' : '{b}: {c}',
    },
    series: [
      {
        type: 'pie',
        radius: pieOptions.innerRadius > 0 ? [`${pieOptions.innerRadius}%`, '70%'] : '70%',
        center: ['50%', '50%'],
        data: pieData,
        label: {
          show: pieOptions.showLabels,
          formatter: pieOptions.showPercentages ? '{b}: {d}%' : '{b}',
        },
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)',
          },
        },
      },
    ],
  };
}

/**
 * Scatter chart options
 */
function scatterChartOptions(
  mapping: DataMapping,
  options: ChartOptions,
  data: QueryResultData
): EChartsOption {
  const scatterOptions =
    options.typeSpecific.type === 'scatter'
      ? options.typeSpecific.options
      : { pointSizeMin: 5, pointSizeMax: 20 };

  // For scatter, valueFields[0] is X, valueFields[1] is Y
  const xField = mapping.valueFields[0]?.field;
  const yField = mapping.valueFields[1]?.field;

  if (!xField || !yField) {
    return { ...commonOptions(options), series: [] };
  }

  const scatterData = data.rows.map((row) => {
    const point = [Number(row[xField] ?? 0), Number(row[yField] ?? 0)];

    // Add size if sizeField is set
    if (mapping.sizeField) {
      const sizeVal = Number(row[mapping.sizeField] ?? scatterOptions.pointSizeMin);
      point.push(sizeVal);
    }

    return point;
  });

  // Group by series if seriesField is set
  let series: SeriesOption[];
  if (mapping.seriesField) {
    const groups = new Map<string, number[][]>();
    data.rows.forEach((row, idx) => {
      const group = String(row[mapping.seriesField!] ?? 'Other');
      if (!groups.has(group)) {
        groups.set(group, []);
      }
      groups.get(group)!.push(scatterData[idx]);
    });

    series = Array.from(groups.entries()).map(([name, points]) => ({
      name,
      type: 'scatter' as const,
      data: points,
      symbolSize: mapping.sizeField
        ? (val: number[]) =>
            Math.max(scatterOptions.pointSizeMin, Math.min(scatterOptions.pointSizeMax, val[2]))
        : scatterOptions.pointSizeMin,
    }));
  } else {
    series = [
      {
        type: 'scatter',
        data: scatterData,
        symbolSize: mapping.sizeField
          ? (val: number[]) =>
              Math.max(scatterOptions.pointSizeMin, Math.min(scatterOptions.pointSizeMax, val[2]))
          : scatterOptions.pointSizeMin,
      },
    ];
  }

  return {
    ...commonOptions(options),
    ...gridOptions(options),
    xAxis: {
      type: 'value',
      name: mapping.valueFields[0]?.label ?? undefined,
      splitLine: { show: options.axis.xAxis.gridLines },
    },
    yAxis: {
      type: 'value',
      name: mapping.valueFields[1]?.label ?? undefined,
      splitLine: { show: options.axis.yAxis.gridLines },
    },
    tooltip: {
      ...((commonOptions(options).tooltip as object) || {}),
      trigger: 'item',
      formatter: ((params: unknown) => {
        const p = params as { value: number[] };
        return `X: ${p.value[0]}<br/>Y: ${p.value[1]}${
          mapping.sizeField ? `<br/>Size: ${p.value[2]}` : ''
        }`;
      }) as unknown as string,
    },
    series,
  };
}

/**
 * Radar chart options
 */
function radarChartOptions(
  mapping: DataMapping,
  options: ChartOptions,
  data: QueryResultData
): EChartsOption {
  const radarOptions =
    options.typeSpecific.type === 'radar'
      ? options.typeSpecific.options
      : { shape: 'polygon' as const };

  // Get unique categories for radar dimensions
  const categories = mapping.categoryField
    ? [...new Set(data.rows.map((row) => String(row[mapping.categoryField!] ?? '')))]
    : [];

  // Find max value for each indicator
  const indicators = categories.map((cat) => {
    const values = data.rows
      .filter((row) => String(row[mapping.categoryField!]) === cat)
      .flatMap((row) => mapping.valueFields.map((vf) => Number(row[vf.field] ?? 0)));
    const max = Math.max(...values, 0);
    return { name: cat, max: max * 1.2 || 100 };
  });

  // Group by series
  const seriesData = mapping.valueFields.map((vf) => ({
    name: vf.label,
    value: categories.map((cat) => {
      const row = data.rows.find((r) => String(r[mapping.categoryField!]) === cat);
      return row ? Number(row[vf.field] ?? 0) : 0;
    }),
  }));

  return {
    ...commonOptions(options),
    radar: {
      indicator: indicators,
      shape: radarOptions.shape,
    },
    series: [
      {
        type: 'radar',
        data: seriesData,
      },
    ],
  };
}

/**
 * Treemap chart options
 */
function treemapChartOptions(
  mapping: DataMapping,
  options: ChartOptions,
  data: QueryResultData
): EChartsOption {
  const valueField = mapping.valueFields[0];
  if (!valueField || !mapping.categoryField) {
    return { ...commonOptions(options), series: [] };
  }

  const treemapData = data.rows.map((row) => ({
    name: String(row[mapping.categoryField!] ?? ''),
    value: Number(row[valueField.field] ?? 0),
  }));

  return {
    ...commonOptions(options),
    tooltip: {
      ...((commonOptions(options).tooltip as object) || {}),
      trigger: 'item',
      formatter: '{b}: {c}',
    },
    series: [
      {
        type: 'treemap',
        data: treemapData,
        label: {
          show: true,
          formatter: '{b}',
        },
        breadcrumb: {
          show: false,
        },
      },
    ],
  };
}

/**
 * Heatmap chart options
 */
function heatmapChartOptions(
  mapping: DataMapping,
  options: ChartOptions,
  data: QueryResultData
): EChartsOption {
  const valueField = mapping.valueFields[0];
  if (!valueField || !mapping.categoryField || !mapping.seriesField) {
    return { ...commonOptions(options), series: [] };
  }

  // Get unique X and Y categories
  const xCategories = [
    ...new Set(data.rows.map((row) => String(row[mapping.categoryField!] ?? ''))),
  ];
  const yCategories = [...new Set(data.rows.map((row) => String(row[mapping.seriesField!] ?? '')))];

  // Build heatmap data [xIndex, yIndex, value]
  const heatmapData = data.rows.map((row) => {
    const xIdx = xCategories.indexOf(String(row[mapping.categoryField!]));
    const yIdx = yCategories.indexOf(String(row[mapping.seriesField!]));
    const val = Number(row[valueField.field] ?? 0);
    return [xIdx, yIdx, val];
  });

  // Find min/max for color scale
  const values = heatmapData.map((d) => d[2]);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);

  return {
    ...commonOptions(options),
    ...gridOptions(options),
    xAxis: {
      type: 'category',
      data: xCategories,
      splitArea: { show: true },
    },
    yAxis: {
      type: 'category',
      data: yCategories,
      splitArea: { show: true },
    },
    visualMap: {
      min: minVal,
      max: maxVal,
      calculable: true,
      orient: 'horizontal',
      left: 'center',
      bottom: 10,
    },
    series: [
      {
        type: 'heatmap',
        data: heatmapData,
        label: {
          show: true,
        },
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowColor: 'rgba(0, 0, 0, 0.5)',
          },
        },
      },
    ],
  };
}

/**
 * Get responsive chart dimensions
 */
export function getResponsiveDimensions(
  containerWidth: number,
  containerHeight: number
): { width: number; height: number } {
  return {
    width: Math.max(300, containerWidth),
    height: Math.max(200, containerHeight),
  };
}

/**
 * Check if chart type uses cartesian axes
 */
export function usesCartesianAxes(chartType: ChartType): boolean {
  return chartTypeIsCartesian(chartType);
}
