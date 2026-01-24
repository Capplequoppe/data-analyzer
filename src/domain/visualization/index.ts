// Visualization Bounded Context
// Contains entities and value objects for charts and configurations

// Entities
export { Chart, ChartValidationError, InvalidChartError } from './entities';
export type { CreateChartProps, ReconstitutChartProps } from './entities';

// Value Objects
export {
  // Chart Types
  ChartType,
  CHART_TYPE_INFO,
  getChartTypeInfo,
  chartTypeRequiresCategory,
  chartTypeSupportsSeries,
  chartTypeIsCartesian,
  getAllChartTypes,
  MVP_CHART_TYPES,
  POST_MVP_CHART_TYPES,
  FUTURE_CHART_TYPES,
  isValidChartType,
  // Data Mapping
  DataMapping,
  DataMappingValidationError,
  ValueFieldMapping,
  // Chart Options
  ChartOptions,
  TitleOptions,
  LegendOptions,
  TooltipOptions,
  SingleAxisOptions,
  AxisOptions,
  COLOR_PALETTES,
} from './value-objects';

export type {
  ChartTypeInfo,
  DataMappingProps,
  ValueFieldMappingProps,
  ChartOptionsProps,
  TitleOptionsProps,
  LegendOptionsProps,
  TooltipOptionsProps,
  SingleAxisOptionsProps,
  AxisOptionsProps,
  TitlePosition,
  LegendPosition,
  LegendOrientation,
  LineChartOptions,
  BarChartOptions,
  PieChartOptions,
  ScatterChartOptions,
  RadarChartOptions,
  TypeSpecificOptions,
} from './value-objects';
