# Task 7.4: Chart Configuration UI

## Summary

Create UI components for configuring chart appearance, including title, legend, colors, axis settings, and type-specific options.

## Type

`ui`

## Priority

**High** - Required for chart customization

## Description

Build the configuration panel that allows users to customize chart appearance. The panel should show relevant options based on the selected chart type and provide live preview as settings change.

## Acceptance Criteria

- [ ] `ChartConfigPanel` component:
  - Tabbed/accordion sections for organization
  - Live preview of changes
  - Reset to defaults option
- [ ] General settings section:
  - Chart title (text, show/hide, position)
  - Chart description
- [ ] Legend settings section:
  - Show/hide legend
  - Position (top, bottom, left, right)
  - Orientation (horizontal, vertical)
- [ ] Color settings section:
  - Color palette selector
  - Individual series color override
  - Predefined palettes (default, colorblind-safe, monochrome)
- [ ] Tooltip settings section:
  - Show/hide tooltip
  - Number format (decimal places, thousands separator)
- [ ] Axis settings (cartesian charts only):
  - X-axis label, show/hide, grid lines
  - Y-axis label, show/hide, grid lines
  - Axis type (category, value, time)
- [ ] Type-specific settings:
  - Line: smooth, show points, area fill
  - Bar: stacked, bar width
  - Pie: inner radius (donut), show labels
  - Scatter: point size range
  - Radar: shape (polygon, circle)
  - Treemap: levels to show
- [ ] Preset configurations:
  - Quick apply buttons for common styles
  - "Minimal", "Detailed", "Presentation"
  - One-click apply with instant preview
- [ ] Copy styling features:
  - "Copy styling from" dropdown to duplicate another chart's appearance
  - "Apply to similar charts" option for batch styling
- [ ] Color palette preview:
  - Show all palette colors on hover before selection
  - Live preview of palette on chart when hovering
- [ ] Undo for settings:
  - Undo button for individual setting changes
  - "Reset section" to restore section defaults
  - "Reset all" to restore complete defaults
- [ ] Responsive behavior:
  - Panel collapses on smaller screens
  - Accordion on mobile
- [ ] Settings persistence:
  - Changes update chart domain object
  - onConfigChange callback

## ChartConfigPanel UI

```
┌─────────────────────────────────────────────────────────────────┐
│ Chart Settings                                                   │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│ ▼ General                                                        │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │ Title:  [Average MRR by Country_______________]         │   │
│   │         ☑ Show title                                    │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│ ▶ Legend                                                         │
│                                                                 │
│ ▼ Colors                                                         │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │ Palette: [Default           ▼]                          │   │
│   │                                                         │   │
│   │ ■ ■ ■ ■ ■ ■ ■ ■  (preview)                             │   │
│   │                                                         │   │
│   │ Series Colors:                                          │   │
│   │ ● MRR         [🎨]                                      │   │
│   │ ● Revenue     [🎨]                                      │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│ ▶ Tooltip                                                        │
│                                                                 │
│ ▼ Axes                                                           │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │ X-Axis                                                  │   │
│   │ Label: [Country_______________]                         │   │
│   │ ☑ Show axis  ☑ Show grid lines                         │   │
│   │                                                         │   │
│   │ Y-Axis                                                  │   │
│   │ Label: [Average MRR ($)_______]                         │   │
│   │ ☑ Show axis  ☐ Show grid lines                         │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│ ▼ Line Options                                                   │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │ ☑ Smooth lines                                          │   │
│   │ ☑ Show data points                                      │   │
│   │ ☐ Fill area below                                       │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│ [Reset to Defaults]                                              │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Color Palette Options

```
Default:     ■ ■ ■ ■ ■ ■ ■ ■
Colorblind:  ■ ■ ■ ■ ■ ■ ■ ■  (deuteranopia-safe)
Ocean:       ■ ■ ■ ■ ■ ■ ■ ■  (blues)
Earth:       ■ ■ ■ ■ ■ ■ ■ ■  (browns/greens)
Monochrome:  ■ ■ ■ ■ ■ ■ ■ ■  (grays)
```

## Type-Specific Settings

### Line Chart Options
```
☑ Smooth lines (curves vs straight)
☑ Show data points
☐ Fill area below line
○ Solid  ● Dashed  ○ Dotted (line style)
```

### Bar Chart Options
```
☐ Stack series
Bar width: [──────●────] 50%
Bar gap:   [────●──────] 30%
```

### Pie/Donut Options
```
Inner radius: [──────●────] 50% (donut)
☑ Show labels
☐ Show percentages
```

### Scatter Options
```
Point size range: [5] to [20]
☑ Use color field
```

## Settings Shape

```typescript
interface ChartSettings {
  title: {
    text: string
    show: boolean
    position: 'top' | 'bottom'
  }
  legend: {
    show: boolean
    position: 'top' | 'bottom' | 'left' | 'right'
  }
  colors: {
    palette: string
    overrides: Record<string, string>
  }
  tooltip: {
    show: boolean
    format: string
  }
  axis: {
    xAxis: { label: string; show: boolean; gridLines: boolean }
    yAxis: { label: string; show: boolean; gridLines: boolean }
  }
  typeSpecific: Record<string, unknown>
}
```

## Out of Scope

- Custom CSS injection
- Animation settings
- Advanced axis formatting (log scale, etc.)

## Dependencies

- Task 7.1 (Chart Domain Model - ChartOptions)
- Task 7.3 (Chart Type Components - for type-specific options)

## Labels

`phase-7`, `ui`, `component`, `high-priority`
