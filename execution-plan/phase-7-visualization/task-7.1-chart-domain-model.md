# Task 7.1: Chart Domain Model

## Summary

Define the domain model for charts, including the Chart entity, chart types, data mapping, and configuration options.

## Type

`domain`

## Priority

**Critical** - Foundation for all visualization features

## Description

Create the domain entities and value objects that represent charts and their configurations. The model should be independent of the charting library (ECharts) to maintain clean architecture.

## Acceptance Criteria

- [ ] `Chart` entity in `src/domain/visualization/entities/`:
  - `id: ChartId`
  - `name: string`
  - `description: string | null`
  - `type: ChartType`
  - `queryId: QueryId` (data source)
  - `mapping: DataMapping`
  - `options: ChartOptions`
  - `createdAt: Date`
  - `updatedAt: Date`
- [ ] `ChartId` extends base Identifier
- [ ] `ChartType` enum:
  - `LINE`
  - `BAR`
  - `HORIZONTAL_BAR`
  - `PIE`
  - `DONUT`
  - `AREA`
  - `STACKED_AREA`
  - `SCATTER`
  - `RADAR`
  - `TREEMAP`
  - `HEATMAP`
- [ ] `DataMapping` value object:
  - `categoryField: string | null` (x-axis/labels)
  - `valueFields: ValueFieldMapping[]` (y-axis/values)
  - `seriesField: string | null` (for multi-series)
  - `sizeField: string | null` (for scatter/treemap)
  - `colorField: string | null` (for heatmap)
- [ ] `ValueFieldMapping` value object:
  - `field: string` (column name from query)
  - `label: string` (display label)
  - `color: string | null` (override color)
- [ ] `ChartOptions` value object:
  - `title: TitleOptions`
  - `legend: LegendOptions`
  - `colors: string[]` (color palette)
  - `tooltip: TooltipOptions`
  - `axis: AxisOptions` (for cartesian charts)
- [ ] `TitleOptions`:
  - `text: string | null`
  - `show: boolean`
  - `position: 'top' | 'bottom'`
- [ ] `LegendOptions`:
  - `show: boolean`
  - `position: 'top' | 'bottom' | 'left' | 'right'`
- [ ] `TooltipOptions`:
  - `show: boolean`
  - `format: string | null` (number format)
- [ ] `AxisOptions`:
  - `xAxis: SingleAxisOptions`
  - `yAxis: SingleAxisOptions`
- [ ] `SingleAxisOptions`:
  - `label: string | null`
  - `show: boolean`
  - `gridLines: boolean`
- [ ] Factory methods:
  - `Chart.create(props)` - create new chart
  - `Chart.reconstitute(props)` - hydrate from storage
- [ ] Default options factory:
  - `ChartOptions.defaultFor(chartType)` - sensible defaults per type
- [ ] Validation:
  - Chart type is valid
  - QueryId is present
  - Required mappings for chart type are present
- [ ] Unit tests for all entities and value objects

## Domain Model Diagram

```
Chart (Entity)
├── id: ChartId
├── name: string
├── description: string | null
├── type: ChartType
├── queryId: QueryId
├── mapping: DataMapping
│   ├── categoryField: string | null
│   ├── valueFields[]: ValueFieldMapping
│   │   ├── field
│   │   ├── label
│   │   └── color
│   ├── seriesField: string | null
│   ├── sizeField: string | null
│   └── colorField: string | null
├── options: ChartOptions
│   ├── title: TitleOptions
│   ├── legend: LegendOptions
│   ├── colors: string[]
│   ├── tooltip: TooltipOptions
│   └── axis: AxisOptions
├── createdAt: Date
└── updatedAt: Date
```

## Chart Type Requirements

| Type | Category Field | Value Fields | Series Field | Size Field |
|------|----------------|--------------|--------------|------------|
| LINE | Required | 1+ | Optional | No |
| BAR | Required | 1+ | Optional | No |
| HORIZONTAL_BAR | Required | 1 | No | No |
| PIE/DONUT | Required | 1 | No | No |
| AREA | Required | 1+ | Optional | No |
| SCATTER | Optional | 2 (x, y) | Optional | Optional |
| RADAR | Required | 2+ | Optional | No |
| TREEMAP | Required | 1 | Optional | Optional |
| HEATMAP | Required (x) | 1 | Required (y) | No |

## Out of Scope

- ECharts-specific configuration
- Animation settings
- Export options

## Dependencies

- Task 2.1 (Base Domain Primitives)
- Task 6.1 (QueryId for reference)

## Labels

`phase-7`, `domain`, `entity`, `critical`
