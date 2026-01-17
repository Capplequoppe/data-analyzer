# Task 7.3: Chart Type Components

## Summary

Create specialized components for each chart type with appropriate default configurations and type-specific features.

## Type

`ui`

## Priority

**High** - Required for chart rendering

## Description

Build components for each supported chart type. Each component wraps the ChartRenderer with type-specific defaults and handles type-specific data requirements and interactions.

### MVP vs Post-MVP Chart Types

Based on Product Owner review, chart types are prioritized:

**MVP Chart Types** (implement first):
- Line Chart - time series, trends
- Bar Chart - comparisons
- Horizontal Bar Chart - rankings, categories
- Pie/Donut Chart - proportions

**Post-MVP Chart Types** (V1.1):
- Area Chart
- Scatter Chart

**Future Chart Types** (V1.2+):
- Radar Chart - niche use case
- Treemap Chart - advanced visualization
- Heatmap Chart - advanced visualization

This prioritization allows faster time-to-value while covering 80% of user needs.

## Acceptance Criteria

- [ ] `LineChart` component:
  - Smooth/stepped line options
  - Multiple series support
  - Area fill option
  - Point markers toggle
- [ ] `BarChart` component:
  - Vertical orientation
  - Stacked option
  - Multiple series support
  - Bar gap/width configuration
- [ ] `HorizontalBarChart` component:
  - Horizontal orientation
  - Good for rankings
  - Label positioning
- [ ] `PieChart` component:
  - Standard pie
  - Inner labels option
  - Selected slice highlight
- [ ] `DonutChart` component:
  - Pie with hole
  - Center label option
  - Ring width configuration
- [ ] `AreaChart` component:
  - Filled area below line
  - Stacked area support
  - Gradient fill option
- [ ] `ScatterChart` component:
  - X/Y coordinate mapping
  - Size mapping (bubble)
  - Color mapping (optional)
  - Tooltip with coordinates
- [ ] `RadarChart` component:
  - Multiple dimensions
  - Multiple series comparison
  - Scale configuration
- [ ] `TreemapChart` component:
  - Hierarchical data
  - Size based on value
  - Drill-down capability
- [ ] `HeatmapChart` component:
  - X/Y category axes
  - Color intensity for values
  - Color scale legend
- [ ] Common features for all:
  - Responsive sizing
  - Loading state
  - Empty data state
  - Error boundary
  - Theme integration
- [ ] Props interface for each type:
  - Type-specific configuration
  - Extend base ChartRendererProps
- [ ] Storybook or demo page showing all chart types

## Component Structure

```
src/presentation/components/charts/
├── ChartRenderer.tsx       # Base renderer
├── LineChart.tsx
├── BarChart.tsx
├── HorizontalBarChart.tsx
├── PieChart.tsx
├── DonutChart.tsx
├── AreaChart.tsx
├── ScatterChart.tsx
├── RadarChart.tsx
├── TreemapChart.tsx
├── HeatmapChart.tsx
└── index.ts               # Export all
```

## LineChart Example

```typescript
interface LineChartProps extends BaseChartProps {
  smooth?: boolean      // Curved vs straight lines
  showPoints?: boolean  // Show data points
  areaFill?: boolean    // Fill area below line
  stepped?: boolean     // Step line style
}
```

## Chart Type Previews

### Line Chart
```
    │    ╭──●
    │   ╱    ╲
    │  ●      ╲
    │ ╱        ●──●
    │╱
    └────────────────
```

### Bar Chart
```
    │  ██
    │  ██  ██
    │  ██  ██  ██
    │  ██  ██  ██  ██
    └────────────────
```

### Pie Chart
```
       ╱╲
      ╱  ╲
     ╱ A  ╲
    │      │
    │  B   │
     ╲    ╱
      ╲──╱
```

### Radar Chart
```
         ╱╲
        ╱  ╲
       ╱    ╲
    ──●──────●──
       ╲    ╱
        ╲  ╱
         ╲╱
```

### Treemap
```
    ┌───────┬─────┐
    │       │     │
    │   A   │  B  │
    │       ├──┬──┤
    ├───────┤C │D │
    │   E   │  │  │
    └───────┴──┴──┘
```

## Empty States

Each chart type should have an appropriate empty state:
- Message explaining what data is needed
- Placeholder visualization (grayed out chart)
- Suggestion to check query

## Error Handling

Wrap each chart in an error boundary:
- Catch rendering errors
- Show friendly error message
- Provide retry option
- Log error for debugging

### ChartErrorBoundary Component

```typescript
// src/presentation/components/charts/ChartErrorBoundary.tsx
interface ChartErrorBoundaryProps {
  chartType: string;
  fallback?: ReactNode;
  children: ReactNode;
}

class ChartErrorBoundary extends Component<ChartErrorBoundaryProps, { hasError: boolean; error?: Error }> {
  state = { hasError: false, error: undefined };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`Chart rendering error (${this.props.chartType}):`, error, info);
  }

  handleRetry = () => this.setState({ hasError: false, error: undefined });

  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <ChartErrorFallback
          chartType={this.props.chartType}
          error={this.state.error}
          onRetry={this.handleRetry}
        />
      );
    }
    return this.props.children;
  }
}
```

## Performance: Memoization

All chart components must be wrapped with `React.memo` to prevent unnecessary re-renders:

```typescript
// Pattern for all chart components
export const LineChart = React.memo(function LineChart({
  chart,
  data,
  ...props
}: LineChartProps) {
  // useMemo for expensive options generation
  const options = useMemo(
    () => lineChartOptions(chart, data),
    [chart, data]
  );

  return (
    <ChartErrorBoundary chartType="line">
      <ChartRenderer options={options} {...props} />
    </ChartErrorBoundary>
  );
});

// Custom comparison for memo (optional, for complex props)
LineChart.displayName = 'LineChart';
```

### Memoization Checklist

- [ ] All chart components wrapped with `React.memo`
- [ ] Options generation wrapped with `useMemo`
- [ ] Event handlers wrapped with `useCallback`
- [ ] Each chart has explicit `displayName` for DevTools

## Out of Scope

- Chart animations configuration
- Export to image
- Interactive editing within chart

## Dependencies

- Task 7.2 (ECharts Integration - ChartRenderer)

## Labels

`phase-7`, `ui`, `component`, `high-priority`
