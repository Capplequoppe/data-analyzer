/**
 * ChartType Enum
 *
 * Represents the available chart types for visualization.
 */
export enum ChartType {
  LINE = 'LINE',
  BAR = 'BAR',
  HORIZONTAL_BAR = 'HORIZONTAL_BAR',
  PIE = 'PIE',
  DONUT = 'DONUT',
  AREA = 'AREA',
  STACKED_AREA = 'STACKED_AREA',
  SCATTER = 'SCATTER',
  RADAR = 'RADAR',
  TREEMAP = 'TREEMAP',
  HEATMAP = 'HEATMAP',
}

/**
 * Chart type metadata
 */
export interface ChartTypeInfo {
  type: ChartType;
  label: string;
  description: string;
  icon: string;
  requiresCategory: boolean;
  minValueFields: number;
  maxValueFields: number | null;
  supportsSeries: boolean;
  supportsSize: boolean;
  supportsColor: boolean;
  isCartesian: boolean;
}

/**
 * Chart type definitions with metadata
 */
export const CHART_TYPE_INFO: Record<ChartType, ChartTypeInfo> = {
  [ChartType.LINE]: {
    type: ChartType.LINE,
    label: 'Line Chart',
    description: 'Show trends over time or ordered categories',
    icon: '📈',
    requiresCategory: true,
    minValueFields: 1,
    maxValueFields: null,
    supportsSeries: true,
    supportsSize: false,
    supportsColor: false,
    isCartesian: true,
  },
  [ChartType.BAR]: {
    type: ChartType.BAR,
    label: 'Bar Chart',
    description: 'Compare values across categories',
    icon: '📊',
    requiresCategory: true,
    minValueFields: 1,
    maxValueFields: null,
    supportsSeries: true,
    supportsSize: false,
    supportsColor: false,
    isCartesian: true,
  },
  [ChartType.HORIZONTAL_BAR]: {
    type: ChartType.HORIZONTAL_BAR,
    label: 'Horizontal Bar',
    description: 'Rankings and category comparisons',
    icon: '◀▀▀',
    requiresCategory: true,
    minValueFields: 1,
    maxValueFields: 1,
    supportsSeries: false,
    supportsSize: false,
    supportsColor: false,
    isCartesian: true,
  },
  [ChartType.PIE]: {
    type: ChartType.PIE,
    label: 'Pie Chart',
    description: 'Show proportions of a whole',
    icon: '🥧',
    requiresCategory: true,
    minValueFields: 1,
    maxValueFields: 1,
    supportsSeries: false,
    supportsSize: false,
    supportsColor: false,
    isCartesian: false,
  },
  [ChartType.DONUT]: {
    type: ChartType.DONUT,
    label: 'Donut Chart',
    description: 'Proportions with center metric',
    icon: '🍩',
    requiresCategory: true,
    minValueFields: 1,
    maxValueFields: 1,
    supportsSeries: false,
    supportsSize: false,
    supportsColor: false,
    isCartesian: false,
  },
  [ChartType.AREA]: {
    type: ChartType.AREA,
    label: 'Area Chart',
    description: 'Cumulative trends and volume',
    icon: '📉',
    requiresCategory: true,
    minValueFields: 1,
    maxValueFields: null,
    supportsSeries: true,
    supportsSize: false,
    supportsColor: false,
    isCartesian: true,
  },
  [ChartType.STACKED_AREA]: {
    type: ChartType.STACKED_AREA,
    label: 'Stacked Area',
    description: 'Part-to-whole trends over time',
    icon: '📉',
    requiresCategory: true,
    minValueFields: 2,
    maxValueFields: null,
    supportsSeries: true,
    supportsSize: false,
    supportsColor: false,
    isCartesian: true,
  },
  [ChartType.SCATTER]: {
    type: ChartType.SCATTER,
    label: 'Scatter Chart',
    description: 'Correlation between two variables',
    icon: '⚫',
    requiresCategory: false,
    minValueFields: 2,
    maxValueFields: 2,
    supportsSeries: true,
    supportsSize: true,
    supportsColor: true,
    isCartesian: true,
  },
  [ChartType.RADAR]: {
    type: ChartType.RADAR,
    label: 'Radar Chart',
    description: 'Multi-dimensional comparison',
    icon: '🕸️',
    requiresCategory: true,
    minValueFields: 2,
    maxValueFields: null,
    supportsSeries: true,
    supportsSize: false,
    supportsColor: false,
    isCartesian: false,
  },
  [ChartType.TREEMAP]: {
    type: ChartType.TREEMAP,
    label: 'Treemap',
    description: 'Hierarchical proportions',
    icon: '📦',
    requiresCategory: true,
    minValueFields: 1,
    maxValueFields: 1,
    supportsSeries: true,
    supportsSize: true,
    supportsColor: false,
    isCartesian: false,
  },
  [ChartType.HEATMAP]: {
    type: ChartType.HEATMAP,
    label: 'Heatmap',
    description: 'Value intensity across two dimensions',
    icon: '🌡️',
    requiresCategory: true,
    minValueFields: 1,
    maxValueFields: 1,
    supportsSeries: true,
    supportsSize: false,
    supportsColor: true,
    isCartesian: true,
  },
};

/**
 * Get chart type info
 */
export function getChartTypeInfo(type: ChartType): ChartTypeInfo {
  return CHART_TYPE_INFO[type];
}

/**
 * Check if a chart type requires a category field
 */
export function chartTypeRequiresCategory(type: ChartType): boolean {
  return CHART_TYPE_INFO[type].requiresCategory;
}

/**
 * Check if a chart type supports multiple series
 */
export function chartTypeSupportsSeries(type: ChartType): boolean {
  return CHART_TYPE_INFO[type].supportsSeries;
}

/**
 * Check if a chart type is cartesian (has x/y axes)
 */
export function chartTypeIsCartesian(type: ChartType): boolean {
  return CHART_TYPE_INFO[type].isCartesian;
}

/**
 * Get all available chart types
 */
export function getAllChartTypes(): ChartType[] {
  return Object.values(ChartType);
}

/**
 * MVP chart types (implement first)
 */
export const MVP_CHART_TYPES: ChartType[] = [
  ChartType.LINE,
  ChartType.BAR,
  ChartType.HORIZONTAL_BAR,
  ChartType.PIE,
  ChartType.DONUT,
];

/**
 * Post-MVP chart types
 */
export const POST_MVP_CHART_TYPES: ChartType[] = [ChartType.AREA, ChartType.SCATTER];

/**
 * Future chart types
 */
export const FUTURE_CHART_TYPES: ChartType[] = [
  ChartType.STACKED_AREA,
  ChartType.RADAR,
  ChartType.TREEMAP,
  ChartType.HEATMAP,
];

/**
 * Check if a string is a valid ChartType
 */
export function isValidChartType(value: string): value is ChartType {
  return Object.values(ChartType).includes(value as ChartType);
}
