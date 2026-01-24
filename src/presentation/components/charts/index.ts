// Base Chart Renderer
export {
  ChartRenderer,
  ChartRendererWithOptions,
  default as ChartRendererDefault,
} from './ChartRenderer';
export type { ChartRendererProps, ChartRendererWithOptionsProps } from './ChartRenderer';

// Lazy-loaded Chart Renderer (for code splitting)
export {
  LazyChartRenderer,
  LazyChartRendererWithOptions,
  default as LazyChartRendererDefault,
} from './LazyChartRenderer';

// Error Boundary
export { ChartErrorBoundary, default as ChartErrorBoundaryDefault } from './ChartErrorBoundary';

// MVP Chart Types
export { LineChart, default as LineChartDefault } from './LineChart';
export type { LineChartProps } from './LineChart';

export { BarChart, default as BarChartDefault } from './BarChart';
export type { BarChartProps } from './BarChart';

export { HorizontalBarChart, default as HorizontalBarChartDefault } from './HorizontalBarChart';
export type { HorizontalBarChartProps } from './HorizontalBarChart';

export { PieChart, default as PieChartDefault } from './PieChart';
export type { PieChartProps } from './PieChart';

export { DonutChart, default as DonutChartDefault } from './DonutChart';
export type { DonutChartProps } from './DonutChart';

// Post-MVP Chart Types
export { AreaChart, default as AreaChartDefault } from './AreaChart';
export type { AreaChartProps } from './AreaChart';

export { ScatterChart, default as ScatterChartDefault } from './ScatterChart';
export type { ScatterChartProps } from './ScatterChart';
