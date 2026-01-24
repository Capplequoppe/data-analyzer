/**
 * ChartConfigPanel Component
 *
 * Configuration panel for customizing chart appearance.
 * Includes title, legend, colors, tooltip, and type-specific options.
 */

import { RotateCcw, Sparkles } from 'lucide-react';
import * as React from 'react';
import { useCallback, useMemo } from 'react';

import {
  ChartOptions,
  ChartType,
  TitlePosition,
  LegendPosition,
  LegendOrientation,
  COLOR_PALETTES,
  chartTypeIsCartesian,
} from '@domain/visualization';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Slider,
} from '@presentation/components/ui';

export interface ChartConfigPanelProps {
  chartType: ChartType;
  options: ChartOptions;
  onOptionsChange: (options: ChartOptions) => void;
  className?: string;
}

/**
 * Preset configuration type
 */
export type ChartPreset = 'minimal' | 'detailed' | 'presentation';

/**
 * Preset descriptions
 */
const PRESET_INFO: Record<ChartPreset, { label: string; description: string }> = {
  minimal: {
    label: 'Minimal',
    description: 'Clean and simple - focus on the data',
  },
  detailed: {
    label: 'Detailed',
    description: 'Full context with labels and grid',
  },
  presentation: {
    label: 'Presentation',
    description: 'Optimized for slides and reports',
  },
};

/**
 * Apply preset to chart options
 */
function applyPreset(chartType: ChartType, preset: ChartPreset): ChartOptions {
  const base = ChartOptions.defaultFor(chartType);

  switch (preset) {
    case 'minimal':
      return base
        .withTitle({ show: false })
        .withLegend({ show: false })
        .withTooltip({ show: true })
        .withXAxis({ show: true, gridLines: false })
        .withYAxis({ show: true, gridLines: false });

    case 'detailed':
      return base
        .withTitle({ show: true })
        .withLegend({ show: true, position: 'bottom' })
        .withTooltip({ show: true })
        .withXAxis({ show: true, gridLines: true })
        .withYAxis({ show: true, gridLines: true });

    case 'presentation':
      return base
        .withTitle({ show: true, position: 'top' })
        .withLegend({ show: true, position: 'right', orientation: 'vertical' })
        .withTooltip({ show: true })
        .withXAxis({ show: true, gridLines: false })
        .withYAxis({ show: true, gridLines: true });

    default:
      return base;
  }
}

/**
 * Color palette preview component
 */
function ColorPalettePreview({
  colors,
  size = 'sm',
}: {
  colors: string[];
  size?: 'sm' | 'md';
}): React.ReactElement {
  const boxSize = size === 'sm' ? 'h-4 w-4' : 'h-6 w-6';
  return (
    <div className="flex gap-0.5">
      {colors.slice(0, 8).map((color, idx) => (
        <div
          key={idx}
          className={`${boxSize} rounded-sm`}
          style={{ backgroundColor: color }}
          title={color}
        />
      ))}
    </div>
  );
}

/**
 * ChartConfigPanel Component
 */
export function ChartConfigPanel({
  chartType,
  options,
  onOptionsChange,
  className = '',
}: ChartConfigPanelProps): React.ReactElement {
  const isCartesian = chartTypeIsCartesian(chartType);

  // Title handlers
  const handleTitleTextChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onOptionsChange(options.withTitle({ text: e.target.value || null }));
    },
    [options, onOptionsChange]
  );

  const handleTitleShowChange = useCallback(
    (show: boolean) => {
      onOptionsChange(options.withTitle({ show }));
    },
    [options, onOptionsChange]
  );

  const handleTitlePositionChange = useCallback(
    (position: TitlePosition) => {
      onOptionsChange(options.withTitle({ position }));
    },
    [options, onOptionsChange]
  );

  // Legend handlers
  const handleLegendShowChange = useCallback(
    (show: boolean) => {
      onOptionsChange(options.withLegend({ show }));
    },
    [options, onOptionsChange]
  );

  const handleLegendPositionChange = useCallback(
    (position: LegendPosition) => {
      onOptionsChange(options.withLegend({ position }));
    },
    [options, onOptionsChange]
  );

  const handleLegendOrientationChange = useCallback(
    (orientation: LegendOrientation) => {
      onOptionsChange(options.withLegend({ orientation }));
    },
    [options, onOptionsChange]
  );

  // Color handlers
  const handleColorPaletteChange = useCallback(
    (paletteName: string) => {
      onOptionsChange(options.withColorPalette(paletteName));
    },
    [options, onOptionsChange]
  );

  // Tooltip handlers
  const handleTooltipShowChange = useCallback(
    (show: boolean) => {
      onOptionsChange(options.withTooltip({ show }));
    },
    [options, onOptionsChange]
  );

  // Axis handlers
  const handleXAxisLabelChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onOptionsChange(options.withXAxis({ label: e.target.value || null }));
    },
    [options, onOptionsChange]
  );

  const handleYAxisLabelChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onOptionsChange(options.withYAxis({ label: e.target.value || null }));
    },
    [options, onOptionsChange]
  );

  const handleXAxisShowChange = useCallback(
    (show: boolean) => {
      onOptionsChange(options.withXAxis({ show }));
    },
    [options, onOptionsChange]
  );

  const handleYAxisShowChange = useCallback(
    (show: boolean) => {
      onOptionsChange(options.withYAxis({ show }));
    },
    [options, onOptionsChange]
  );

  const handleXAxisGridChange = useCallback(
    (gridLines: boolean) => {
      onOptionsChange(options.withXAxis({ gridLines }));
    },
    [options, onOptionsChange]
  );

  const handleYAxisGridChange = useCallback(
    (gridLines: boolean) => {
      onOptionsChange(options.withYAxis({ gridLines }));
    },
    [options, onOptionsChange]
  );

  // Type-specific handlers
  const handleLineOptionsChange = useCallback(
    (key: 'smooth' | 'showPoints' | 'areaFill' | 'stepped', value: boolean) => {
      if (options.typeSpecific.type === 'line') {
        onOptionsChange(
          options.withTypeSpecific({
            type: 'line',
            options: { ...options.typeSpecific.options, [key]: value },
          })
        );
      }
    },
    [options, onOptionsChange]
  );

  const handleBarOptionsChange = useCallback(
    (key: 'stacked' | 'barWidth' | 'barGap', value: boolean | number) => {
      if (options.typeSpecific.type === 'bar') {
        onOptionsChange(
          options.withTypeSpecific({
            type: 'bar',
            options: { ...options.typeSpecific.options, [key]: value },
          })
        );
      }
    },
    [options, onOptionsChange]
  );

  const handlePieOptionsChange = useCallback(
    (key: 'innerRadius' | 'showLabels' | 'showPercentages', value: boolean | number) => {
      if (options.typeSpecific.type === 'pie') {
        onOptionsChange(
          options.withTypeSpecific({
            type: 'pie',
            options: { ...options.typeSpecific.options, [key]: value },
          })
        );
      }
    },
    [options, onOptionsChange]
  );

  // Reset to defaults
  const handleResetToDefaults = useCallback(() => {
    onOptionsChange(ChartOptions.defaultFor(chartType));
  }, [chartType, onOptionsChange]);

  // Handle preset selection
  const handlePresetSelect = useCallback(
    (preset: ChartPreset) => {
      onOptionsChange(applyPreset(chartType, preset));
    },
    [chartType, onOptionsChange]
  );

  // Detect current preset (if options match a preset)
  const currentPreset = useMemo((): ChartPreset | null => {
    // Compare current options with presets (simplified check)
    const presets: ChartPreset[] = ['minimal', 'detailed', 'presentation'];
    for (const preset of presets) {
      const presetOptions = applyPreset(chartType, preset);
      // Check key properties
      if (
        options.title.show === presetOptions.title.show &&
        options.legend.show === presetOptions.legend.show &&
        options.legend.position === presetOptions.legend.position &&
        options.axis.xAxis.gridLines === presetOptions.axis.xAxis.gridLines &&
        options.axis.yAxis.gridLines === presetOptions.axis.yAxis.gridLines
      ) {
        return preset;
      }
    }
    return null;
  }, [chartType, options]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">Chart Settings</h3>
        <Button variant="ghost" size="sm" onClick={handleResetToDefaults}>
          <RotateCcw className="mr-2 h-3 w-3" />
          Reset
        </Button>
      </div>

      {/* Presets */}
      <div className="space-y-2">
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Sparkles className="h-3 w-3" />
          <span>Quick Presets</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(PRESET_INFO) as ChartPreset[]).map((preset) => (
            <Button
              key={preset}
              variant={currentPreset === preset ? 'secondary' : 'outline'}
              size="sm"
              className="h-auto flex-col py-2"
              onClick={() => handlePresetSelect(preset)}
              title={PRESET_INFO[preset].description}
            >
              <span className="text-xs font-medium">{PRESET_INFO[preset].label}</span>
            </Button>
          ))}
        </div>
      </div>

      <Accordion type="multiple" defaultValue={['general', 'colors']} className="w-full">
        {/* General Settings */}
        <AccordionItem value="general">
          <AccordionTrigger className="text-sm">General</AccordionTrigger>
          <AccordionContent className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label htmlFor="chart-title">Title</Label>
              <Input
                id="chart-title"
                placeholder="Chart title..."
                value={options.title.text ?? ''}
                onChange={handleTitleTextChange}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="show-title">Show Title</Label>
              <Switch
                id="show-title"
                checked={options.title.show}
                onCheckedChange={handleTitleShowChange}
              />
            </div>
            <div className="space-y-2">
              <Label>Title Position</Label>
              <Select
                value={options.title.position}
                onValueChange={(v) => handleTitlePositionChange(v as TitlePosition)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="top">Top</SelectItem>
                  <SelectItem value="bottom">Bottom</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Legend Settings */}
        <AccordionItem value="legend">
          <AccordionTrigger className="text-sm">Legend</AccordionTrigger>
          <AccordionContent className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="show-legend">Show Legend</Label>
              <Switch
                id="show-legend"
                checked={options.legend.show}
                onCheckedChange={handleLegendShowChange}
              />
            </div>
            <div className="space-y-2">
              <Label>Position</Label>
              <Select
                value={options.legend.position}
                onValueChange={(v) => handleLegendPositionChange(v as LegendPosition)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="top">Top</SelectItem>
                  <SelectItem value="bottom">Bottom</SelectItem>
                  <SelectItem value="left">Left</SelectItem>
                  <SelectItem value="right">Right</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Orientation</Label>
              <Select
                value={options.legend.orientation}
                onValueChange={(v) => handleLegendOrientationChange(v as LegendOrientation)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="horizontal">Horizontal</SelectItem>
                  <SelectItem value="vertical">Vertical</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Colors Settings */}
        <AccordionItem value="colors">
          <AccordionTrigger className="text-sm">Colors</AccordionTrigger>
          <AccordionContent className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label>Color Palette</Label>
              <Select value="default" onValueChange={handleColorPaletteChange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(COLOR_PALETTES).map(([name, colors]) => (
                    <SelectItem key={name} value={name}>
                      <div className="flex items-center gap-2">
                        <span className="capitalize">{name}</span>
                        <ColorPalettePreview colors={colors} />
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Current Palette</Label>
              <ColorPalettePreview colors={options.colors as string[]} size="md" />
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Tooltip Settings */}
        <AccordionItem value="tooltip">
          <AccordionTrigger className="text-sm">Tooltip</AccordionTrigger>
          <AccordionContent className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="show-tooltip">Show Tooltip</Label>
              <Switch
                id="show-tooltip"
                checked={options.tooltip.show}
                onCheckedChange={handleTooltipShowChange}
              />
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Axis Settings (for cartesian charts) */}
        {isCartesian && (
          <AccordionItem value="axes">
            <AccordionTrigger className="text-sm">Axes</AccordionTrigger>
            <AccordionContent className="space-y-6 pt-2">
              <div className="space-y-4">
                <Label className="font-medium">X-Axis</Label>
                <div className="space-y-2 pl-2">
                  <div className="space-y-2">
                    <Label htmlFor="x-axis-label" className="text-xs">
                      Label
                    </Label>
                    <Input
                      id="x-axis-label"
                      placeholder="X-axis label..."
                      value={options.axis.xAxis.label ?? ''}
                      onChange={handleXAxisLabelChange}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="show-x-axis" className="text-xs">
                      Show Axis
                    </Label>
                    <Switch
                      id="show-x-axis"
                      checked={options.axis.xAxis.show}
                      onCheckedChange={handleXAxisShowChange}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="x-axis-grid" className="text-xs">
                      Grid Lines
                    </Label>
                    <Switch
                      id="x-axis-grid"
                      checked={options.axis.xAxis.gridLines}
                      onCheckedChange={handleXAxisGridChange}
                    />
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <Label className="font-medium">Y-Axis</Label>
                <div className="space-y-2 pl-2">
                  <div className="space-y-2">
                    <Label htmlFor="y-axis-label" className="text-xs">
                      Label
                    </Label>
                    <Input
                      id="y-axis-label"
                      placeholder="Y-axis label..."
                      value={options.axis.yAxis.label ?? ''}
                      onChange={handleYAxisLabelChange}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="show-y-axis" className="text-xs">
                      Show Axis
                    </Label>
                    <Switch
                      id="show-y-axis"
                      checked={options.axis.yAxis.show}
                      onCheckedChange={handleYAxisShowChange}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="y-axis-grid" className="text-xs">
                      Grid Lines
                    </Label>
                    <Switch
                      id="y-axis-grid"
                      checked={options.axis.yAxis.gridLines}
                      onCheckedChange={handleYAxisGridChange}
                    />
                  </div>
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>
        )}

        {/* Line Chart Options */}
        {options.typeSpecific.type === 'line' && (
          <AccordionItem value="line-options">
            <AccordionTrigger className="text-sm">Line Options</AccordionTrigger>
            <AccordionContent className="space-y-4 pt-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="smooth-lines">Smooth Lines</Label>
                <Switch
                  id="smooth-lines"
                  checked={options.typeSpecific.options.smooth}
                  onCheckedChange={(v) => handleLineOptionsChange('smooth', v)}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="show-points">Show Data Points</Label>
                <Switch
                  id="show-points"
                  checked={options.typeSpecific.options.showPoints}
                  onCheckedChange={(v) => handleLineOptionsChange('showPoints', v)}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="area-fill">Fill Area Below</Label>
                <Switch
                  id="area-fill"
                  checked={options.typeSpecific.options.areaFill}
                  onCheckedChange={(v) => handleLineOptionsChange('areaFill', v)}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="stepped">Stepped Line</Label>
                <Switch
                  id="stepped"
                  checked={options.typeSpecific.options.stepped}
                  onCheckedChange={(v) => handleLineOptionsChange('stepped', v)}
                />
              </div>
            </AccordionContent>
          </AccordionItem>
        )}

        {/* Bar Chart Options */}
        {options.typeSpecific.type === 'bar' && (
          <AccordionItem value="bar-options">
            <AccordionTrigger className="text-sm">Bar Options</AccordionTrigger>
            <AccordionContent className="space-y-4 pt-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="stacked-bars">Stacked Bars</Label>
                <Switch
                  id="stacked-bars"
                  checked={options.typeSpecific.options.stacked}
                  onCheckedChange={(v) => handleBarOptionsChange('stacked', v)}
                />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <Label htmlFor="bar-width">Bar Width</Label>
                  <span className="text-xs text-muted-foreground">
                    {options.typeSpecific.options.barWidth}%
                  </span>
                </div>
                <Slider
                  id="bar-width"
                  min={10}
                  max={100}
                  step={5}
                  value={[options.typeSpecific.options.barWidth]}
                  onValueChange={([v]) => handleBarOptionsChange('barWidth', v)}
                />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <Label htmlFor="bar-gap">Bar Gap</Label>
                  <span className="text-xs text-muted-foreground">
                    {options.typeSpecific.options.barGap}%
                  </span>
                </div>
                <Slider
                  id="bar-gap"
                  min={0}
                  max={100}
                  step={5}
                  value={[options.typeSpecific.options.barGap]}
                  onValueChange={([v]) => handleBarOptionsChange('barGap', v)}
                />
              </div>
            </AccordionContent>
          </AccordionItem>
        )}

        {/* Pie/Donut Chart Options */}
        {options.typeSpecific.type === 'pie' && (
          <AccordionItem value="pie-options">
            <AccordionTrigger className="text-sm">Pie Options</AccordionTrigger>
            <AccordionContent className="space-y-4 pt-2">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <Label htmlFor="inner-radius">Inner Radius (Donut)</Label>
                  <span className="text-xs text-muted-foreground">
                    {options.typeSpecific.options.innerRadius}%
                  </span>
                </div>
                <Slider
                  id="inner-radius"
                  min={0}
                  max={80}
                  step={5}
                  value={[options.typeSpecific.options.innerRadius]}
                  onValueChange={([v]) => handlePieOptionsChange('innerRadius', v)}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="show-labels">Show Labels</Label>
                <Switch
                  id="show-labels"
                  checked={options.typeSpecific.options.showLabels}
                  onCheckedChange={(v) => handlePieOptionsChange('showLabels', v)}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="show-percentages">Show Percentages</Label>
                <Switch
                  id="show-percentages"
                  checked={options.typeSpecific.options.showPercentages}
                  onCheckedChange={(v) => handlePieOptionsChange('showPercentages', v)}
                />
              </div>
            </AccordionContent>
          </AccordionItem>
        )}
      </Accordion>
    </div>
  );
}

export default ChartConfigPanel;
