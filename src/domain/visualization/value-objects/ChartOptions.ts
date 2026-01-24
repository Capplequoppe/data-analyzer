import { ValueObject } from '@domain/shared';

import { ChartType, chartTypeIsCartesian } from './ChartType';

/**
 * Title position options
 */
export type TitlePosition = 'top' | 'bottom';

/**
 * Legend position options
 */
export type LegendPosition = 'top' | 'bottom' | 'left' | 'right';

/**
 * Legend orientation options
 */
export type LegendOrientation = 'horizontal' | 'vertical';

/**
 * TitleOptions value object
 */
export interface TitleOptionsProps {
  text: string | null;
  show: boolean;
  position: TitlePosition;
}

export class TitleOptions extends ValueObject<TitleOptionsProps> {
  private constructor(props: TitleOptionsProps) {
    super(props);
  }

  get text(): string | null {
    return this.props.text;
  }

  get show(): boolean {
    return this.props.show;
  }

  get position(): TitlePosition {
    return this.props.position;
  }

  static create(props?: Partial<TitleOptionsProps>): TitleOptions {
    return new TitleOptions({
      text: props?.text ?? null,
      show: props?.show ?? true,
      position: props?.position ?? 'top',
    });
  }

  static default(): TitleOptions {
    return TitleOptions.create();
  }

  withText(text: string | null): TitleOptions {
    return new TitleOptions({ ...this.props, text });
  }

  withShow(show: boolean): TitleOptions {
    return new TitleOptions({ ...this.props, show });
  }

  withPosition(position: TitlePosition): TitleOptions {
    return new TitleOptions({ ...this.props, position });
  }

  protected getEqualityComponents(): unknown[] {
    return [this.props.text, this.props.show, this.props.position];
  }

  toJSON(): TitleOptionsProps {
    return { ...this.props };
  }
}

/**
 * LegendOptions value object
 */
export interface LegendOptionsProps {
  show: boolean;
  position: LegendPosition;
  orientation: LegendOrientation;
}

export class LegendOptions extends ValueObject<LegendOptionsProps> {
  private constructor(props: LegendOptionsProps) {
    super(props);
  }

  get show(): boolean {
    return this.props.show;
  }

  get position(): LegendPosition {
    return this.props.position;
  }

  get orientation(): LegendOrientation {
    return this.props.orientation;
  }

  static create(props?: Partial<LegendOptionsProps>): LegendOptions {
    return new LegendOptions({
      show: props?.show ?? true,
      position: props?.position ?? 'top',
      orientation: props?.orientation ?? 'horizontal',
    });
  }

  static default(): LegendOptions {
    return LegendOptions.create();
  }

  withShow(show: boolean): LegendOptions {
    return new LegendOptions({ ...this.props, show });
  }

  withPosition(position: LegendPosition): LegendOptions {
    return new LegendOptions({ ...this.props, position });
  }

  withOrientation(orientation: LegendOrientation): LegendOptions {
    return new LegendOptions({ ...this.props, orientation });
  }

  protected getEqualityComponents(): unknown[] {
    return [this.props.show, this.props.position, this.props.orientation];
  }

  toJSON(): LegendOptionsProps {
    return { ...this.props };
  }
}

/**
 * TooltipOptions value object
 */
export interface TooltipOptionsProps {
  show: boolean;
  format: string | null;
}

export class TooltipOptions extends ValueObject<TooltipOptionsProps> {
  private constructor(props: TooltipOptionsProps) {
    super(props);
  }

  get show(): boolean {
    return this.props.show;
  }

  get format(): string | null {
    return this.props.format;
  }

  static create(props?: Partial<TooltipOptionsProps>): TooltipOptions {
    return new TooltipOptions({
      show: props?.show ?? true,
      format: props?.format ?? null,
    });
  }

  static default(): TooltipOptions {
    return TooltipOptions.create();
  }

  withShow(show: boolean): TooltipOptions {
    return new TooltipOptions({ ...this.props, show });
  }

  withFormat(format: string | null): TooltipOptions {
    return new TooltipOptions({ ...this.props, format });
  }

  protected getEqualityComponents(): unknown[] {
    return [this.props.show, this.props.format];
  }

  toJSON(): TooltipOptionsProps {
    return { ...this.props };
  }
}

/**
 * SingleAxisOptions value object
 */
export interface SingleAxisOptionsProps {
  label: string | null;
  show: boolean;
  gridLines: boolean;
}

export class SingleAxisOptions extends ValueObject<SingleAxisOptionsProps> {
  private constructor(props: SingleAxisOptionsProps) {
    super(props);
  }

  get label(): string | null {
    return this.props.label;
  }

  get show(): boolean {
    return this.props.show;
  }

  get gridLines(): boolean {
    return this.props.gridLines;
  }

  static create(props?: Partial<SingleAxisOptionsProps>): SingleAxisOptions {
    return new SingleAxisOptions({
      label: props?.label ?? null,
      show: props?.show ?? true,
      gridLines: props?.gridLines ?? true,
    });
  }

  static default(): SingleAxisOptions {
    return SingleAxisOptions.create();
  }

  withLabel(label: string | null): SingleAxisOptions {
    return new SingleAxisOptions({ ...this.props, label });
  }

  withShow(show: boolean): SingleAxisOptions {
    return new SingleAxisOptions({ ...this.props, show });
  }

  withGridLines(gridLines: boolean): SingleAxisOptions {
    return new SingleAxisOptions({ ...this.props, gridLines });
  }

  protected getEqualityComponents(): unknown[] {
    return [this.props.label, this.props.show, this.props.gridLines];
  }

  toJSON(): SingleAxisOptionsProps {
    return { ...this.props };
  }
}

/**
 * AxisOptions value object
 */
export interface AxisOptionsProps {
  xAxis: SingleAxisOptions;
  yAxis: SingleAxisOptions;
}

export class AxisOptions extends ValueObject<AxisOptionsProps> {
  private constructor(props: AxisOptionsProps) {
    super(props);
  }

  get xAxis(): SingleAxisOptions {
    return this.props.xAxis;
  }

  get yAxis(): SingleAxisOptions {
    return this.props.yAxis;
  }

  static create(props?: {
    xAxis?: Partial<SingleAxisOptionsProps>;
    yAxis?: Partial<SingleAxisOptionsProps>;
  }): AxisOptions {
    return new AxisOptions({
      xAxis: SingleAxisOptions.create(props?.xAxis),
      yAxis: SingleAxisOptions.create(props?.yAxis),
    });
  }

  static default(): AxisOptions {
    return AxisOptions.create();
  }

  withXAxis(options: Partial<SingleAxisOptionsProps>): AxisOptions {
    let xAxis = this.props.xAxis;
    if (options.label !== undefined) xAxis = xAxis.withLabel(options.label);
    if (options.show !== undefined) xAxis = xAxis.withShow(options.show);
    if (options.gridLines !== undefined) xAxis = xAxis.withGridLines(options.gridLines);
    return new AxisOptions({ ...this.props, xAxis });
  }

  withYAxis(options: Partial<SingleAxisOptionsProps>): AxisOptions {
    let yAxis = this.props.yAxis;
    if (options.label !== undefined) yAxis = yAxis.withLabel(options.label);
    if (options.show !== undefined) yAxis = yAxis.withShow(options.show);
    if (options.gridLines !== undefined) yAxis = yAxis.withGridLines(options.gridLines);
    return new AxisOptions({ ...this.props, yAxis });
  }

  protected getEqualityComponents(): unknown[] {
    return [this.props.xAxis, this.props.yAxis];
  }

  toJSON(): { xAxis: SingleAxisOptionsProps; yAxis: SingleAxisOptionsProps } {
    return {
      xAxis: this.props.xAxis.toJSON(),
      yAxis: this.props.yAxis.toJSON(),
    };
  }
}

/**
 * Color palettes available for charts
 */
export const COLOR_PALETTES: Record<string, string[]> = {
  default: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#f97316', '#84cc16'],
  colorblind: [
    '#0077BB',
    '#33BBEE',
    '#009988',
    '#EE7733',
    '#CC3311',
    '#EE3377',
    '#BBBBBB',
    '#AA3377',
  ],
  ocean: ['#0c4a6e', '#075985', '#0369a1', '#0284c7', '#0ea5e9', '#38bdf8', '#7dd3fc', '#bae6fd'],
  earth: ['#713f12', '#854d0e', '#a16207', '#ca8a04', '#eab308', '#84cc16', '#22c55e', '#10b981'],
  monochrome: [
    '#171717',
    '#404040',
    '#525252',
    '#737373',
    '#a3a3a3',
    '#d4d4d4',
    '#e5e5e5',
    '#f5f5f5',
  ],
  sunset: ['#ff6b6b', '#ffa36b', '#ffc56b', '#ffe66b', '#d9ff6b', '#6bff6b', '#6bffc5', '#6bd9ff'],
};

/**
 * Type-specific chart options
 */
export interface LineChartOptions {
  smooth: boolean;
  showPoints: boolean;
  areaFill: boolean;
  stepped: boolean;
}

export interface BarChartOptions {
  stacked: boolean;
  barWidth: number; // percentage, 0-100
  barGap: number; // percentage, 0-100
}

export interface PieChartOptions {
  innerRadius: number; // percentage, 0-100 (0 for pie, >0 for donut)
  showLabels: boolean;
  showPercentages: boolean;
}

export interface ScatterChartOptions {
  pointSizeMin: number;
  pointSizeMax: number;
}

export interface RadarChartOptions {
  shape: 'polygon' | 'circle';
}

export type TypeSpecificOptions =
  | { type: 'line'; options: LineChartOptions }
  | { type: 'bar'; options: BarChartOptions }
  | { type: 'pie'; options: PieChartOptions }
  | { type: 'scatter'; options: ScatterChartOptions }
  | { type: 'radar'; options: RadarChartOptions }
  | { type: 'none'; options: Record<string, never> };

/**
 * ChartOptions value object
 */
export interface ChartOptionsProps {
  title: TitleOptions;
  legend: LegendOptions;
  colors: string[];
  tooltip: TooltipOptions;
  axis: AxisOptions;
  typeSpecific: TypeSpecificOptions;
}

export class ChartOptions extends ValueObject<ChartOptionsProps> {
  private constructor(props: ChartOptionsProps) {
    super(props);
  }

  get title(): TitleOptions {
    return this.props.title;
  }

  get legend(): LegendOptions {
    return this.props.legend;
  }

  get colors(): readonly string[] {
    return [...this.props.colors];
  }

  get tooltip(): TooltipOptions {
    return this.props.tooltip;
  }

  get axis(): AxisOptions {
    return this.props.axis;
  }

  get typeSpecific(): TypeSpecificOptions {
    return this.props.typeSpecific;
  }

  /**
   * Create ChartOptions with defaults
   */
  static create(
    props?: Partial<{
      title: Partial<TitleOptionsProps>;
      legend: Partial<LegendOptionsProps>;
      colors: string[];
      tooltip: Partial<TooltipOptionsProps>;
      axis: { xAxis?: Partial<SingleAxisOptionsProps>; yAxis?: Partial<SingleAxisOptionsProps> };
      typeSpecific: TypeSpecificOptions;
    }>
  ): ChartOptions {
    return new ChartOptions({
      title: TitleOptions.create(props?.title),
      legend: LegendOptions.create(props?.legend),
      colors: props?.colors ?? COLOR_PALETTES.default,
      tooltip: TooltipOptions.create(props?.tooltip),
      axis: AxisOptions.create(props?.axis),
      typeSpecific: props?.typeSpecific ?? { type: 'none', options: {} },
    });
  }

  /**
   * Create default options for a specific chart type
   */
  static defaultFor(chartType: ChartType): ChartOptions {
    const base = ChartOptions.create();

    switch (chartType) {
      case ChartType.LINE:
        return base.withTypeSpecific({
          type: 'line',
          options: { smooth: true, showPoints: true, areaFill: false, stepped: false },
        });

      case ChartType.BAR:
      case ChartType.HORIZONTAL_BAR:
        return base.withTypeSpecific({
          type: 'bar',
          options: { stacked: false, barWidth: 50, barGap: 30 },
        });

      case ChartType.PIE:
        return base.withTypeSpecific({
          type: 'pie',
          options: { innerRadius: 0, showLabels: true, showPercentages: false },
        });

      case ChartType.DONUT:
        return base.withTypeSpecific({
          type: 'pie',
          options: { innerRadius: 50, showLabels: true, showPercentages: true },
        });

      case ChartType.AREA:
      case ChartType.STACKED_AREA:
        return base.withTypeSpecific({
          type: 'line',
          options: { smooth: true, showPoints: false, areaFill: true, stepped: false },
        });

      case ChartType.SCATTER:
        return base.withTypeSpecific({
          type: 'scatter',
          options: { pointSizeMin: 5, pointSizeMax: 20 },
        });

      case ChartType.RADAR:
        return base.withTypeSpecific({
          type: 'radar',
          options: { shape: 'polygon' },
        });

      default:
        return base;
    }
  }

  /**
   * Reconstitute from persistence
   */
  static reconstitute(data: {
    title: TitleOptionsProps;
    legend: LegendOptionsProps;
    colors: string[];
    tooltip: TooltipOptionsProps;
    axis: { xAxis: SingleAxisOptionsProps; yAxis: SingleAxisOptionsProps };
    typeSpecific: TypeSpecificOptions;
  }): ChartOptions {
    return new ChartOptions({
      title: TitleOptions.create(data.title),
      legend: LegendOptions.create(data.legend),
      colors: data.colors,
      tooltip: TooltipOptions.create(data.tooltip),
      axis: AxisOptions.create(data.axis),
      typeSpecific: data.typeSpecific,
    });
  }

  // Mutation methods (return new instances)

  withTitle(options: Partial<TitleOptionsProps>): ChartOptions {
    let title = this.props.title;
    if (options.text !== undefined) title = title.withText(options.text);
    if (options.show !== undefined) title = title.withShow(options.show);
    if (options.position !== undefined) title = title.withPosition(options.position);
    return new ChartOptions({ ...this.props, title });
  }

  withLegend(options: Partial<LegendOptionsProps>): ChartOptions {
    let legend = this.props.legend;
    if (options.show !== undefined) legend = legend.withShow(options.show);
    if (options.position !== undefined) legend = legend.withPosition(options.position);
    if (options.orientation !== undefined) legend = legend.withOrientation(options.orientation);
    return new ChartOptions({ ...this.props, legend });
  }

  withColors(colors: string[]): ChartOptions {
    return new ChartOptions({ ...this.props, colors });
  }

  withColorPalette(paletteName: string): ChartOptions {
    const palette = COLOR_PALETTES[paletteName] ?? COLOR_PALETTES.default;
    return new ChartOptions({ ...this.props, colors: palette });
  }

  withTooltip(options: Partial<TooltipOptionsProps>): ChartOptions {
    let tooltip = this.props.tooltip;
    if (options.show !== undefined) tooltip = tooltip.withShow(options.show);
    if (options.format !== undefined) tooltip = tooltip.withFormat(options.format);
    return new ChartOptions({ ...this.props, tooltip });
  }

  withXAxis(options: Partial<SingleAxisOptionsProps>): ChartOptions {
    return new ChartOptions({
      ...this.props,
      axis: this.props.axis.withXAxis(options),
    });
  }

  withYAxis(options: Partial<SingleAxisOptionsProps>): ChartOptions {
    return new ChartOptions({
      ...this.props,
      axis: this.props.axis.withYAxis(options),
    });
  }

  withTypeSpecific(typeSpecific: TypeSpecificOptions): ChartOptions {
    return new ChartOptions({ ...this.props, typeSpecific });
  }

  /**
   * Check if axis options are applicable for a given chart type
   */
  hasCartesianAxis(chartType: ChartType): boolean {
    return chartTypeIsCartesian(chartType);
  }

  protected getEqualityComponents(): unknown[] {
    return [
      this.props.title,
      this.props.legend,
      this.props.colors,
      this.props.tooltip,
      this.props.axis,
      this.props.typeSpecific,
    ];
  }

  toJSON(): {
    title: TitleOptionsProps;
    legend: LegendOptionsProps;
    colors: string[];
    tooltip: TooltipOptionsProps;
    axis: { xAxis: SingleAxisOptionsProps; yAxis: SingleAxisOptionsProps };
    typeSpecific: TypeSpecificOptions;
  } {
    return {
      title: this.props.title.toJSON(),
      legend: this.props.legend.toJSON(),
      colors: [...this.props.colors],
      tooltip: this.props.tooltip.toJSON(),
      axis: this.props.axis.toJSON(),
      typeSpecific: this.props.typeSpecific,
    };
  }
}
