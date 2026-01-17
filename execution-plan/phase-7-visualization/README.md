# Phase 7: Visualization & Charts

## Overview

This phase implements the visualization layer using Apache ECharts. Users will be able to create various chart types from query results, configure chart appearance, and save chart definitions for use in dashboards.

## Goals

- Integrate Apache ECharts for visualization
- Support multiple chart types (line, bar, pie, radar, treemap, etc.)
- Build a chart configuration interface
- Create chart domain model
- Enable chart persistence

## Context

Charts are the primary way users consume insights from their data. The visualization system must:
- Support diverse chart types for different use cases
- Provide sensible defaults while allowing customization
- Handle various data shapes (time series, categorical, hierarchical)
- Be responsive and performant

### Supported Chart Types

| Type | Use Case | Data Shape |
|------|----------|------------|
| Line | Trends over time | Time series |
| Bar | Category comparison | Categorical |
| Horizontal Bar | Ranked comparisons | Categorical |
| Pie/Donut | Part-to-whole | Single dimension |
| Area | Cumulative trends | Time series |
| Scatter | Correlation | Two numeric dimensions |
| Radar | Multi-dimensional comparison | Multiple metrics |
| Treemap | Hierarchical proportions | Nested categories |
| Heatmap | Density/intensity | Two dimensions + value |

## Prerequisites

- Phase 6 completed (queries provide data)

## Tasks

| Task | Title | Priority |
|------|-------|----------|
| [7.1](./task-7.1-chart-domain-model.md) | Chart Domain Model | Critical |
| [7.2](./task-7.2-echarts-integration.md) | ECharts Integration | Critical |
| [7.3](./task-7.3-chart-type-components.md) | Chart Type Components | High |
| [7.4](./task-7.4-chart-configuration-ui.md) | Chart Configuration UI | High |
| [7.5](./task-7.5-chart-data-mapping.md) | Chart Data Mapping | High |
| [7.6](./task-7.6-chart-persistence.md) | Chart Persistence | High |
| [7.7](./task-7.7-chart-builder-page.md) | Chart Builder Page | High |

## Completion Criteria

Phase 7 is complete when:

- [ ] User can create charts from query results
- [ ] All listed chart types are available
- [ ] User can configure chart appearance (title, colors, legend)
- [ ] User can map query columns to chart dimensions
- [ ] Charts are responsive and render smoothly
- [ ] Charts can be saved with name and configuration
- [ ] Charts list page shows all saved charts
- [ ] Charts render correctly with various data sizes

## Domain Model

### Chart Entity

```
Chart (Entity)
├── id: ChartId
├── name: string
├── description: string | null
├── type: ChartType
├── queryId: QueryId (reference to data source)
├── mapping: DataMapping (how query results map to chart)
├── options: ChartOptions (appearance configuration)
├── createdAt: Date
└── updatedAt: Date
```

### Chart Types

```
ChartType (Enum)
├── LINE
├── BAR
├── HORIZONTAL_BAR
├── PIE
├── DONUT
├── AREA
├── STACKED_AREA
├── SCATTER
├── RADAR
├── TREEMAP
└── HEATMAP
```

### Data Mapping

Maps query result columns to chart dimensions:

```
DataMapping
├── categoryField: string (x-axis for most charts)
├── valueFields: string[] (y-axis values, series)
├── seriesField: string | null (for multiple series)
└── sizeField: string | null (for scatter, treemap)
```

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     Chart Builder Page                           │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │ Query Selection │ Chart Type │ Data Mapping │ Styling       ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Chart Domain Model                           │
│                   (Chart entity + config)                        │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    ECharts Adapter                               │
│              (Domain config → ECharts options)                   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     ECharts React                                │
│                    (Actual rendering)                            │
└─────────────────────────────────────────────────────────────────┘
```

## ECharts Configuration Approach

We'll wrap ECharts with our own configuration layer:
1. **Domain Config**: Our ChartOptions (simplified, type-safe)
2. **ECharts Adapter**: Converts domain config to ECharts options
3. **ECharts React**: Renders using echarts-for-react

This provides:
- Type-safe configuration in our domain
- Consistent defaults
- Easier testing
- Future flexibility (could swap chart library)

## Chart Type Selection Guide

| Data Question | Recommended Chart |
|--------------|-------------------|
| How does X change over time? | Line, Area |
| How do categories compare? | Bar |
| What's the ranking? | Horizontal Bar |
| What's the composition? | Pie, Donut, Treemap |
| Is there correlation? | Scatter |
| How do items score on multiple dimensions? | Radar |
| What's the distribution? | Heatmap |

## Notes for Implementers

- ECharts is highly customizable; start with sensible defaults
- Test charts with various data volumes (10 rows to 10,000 rows)
- Consider responsive behavior carefully
- Handle empty/null data gracefully
- Chart colors should use theme palette
