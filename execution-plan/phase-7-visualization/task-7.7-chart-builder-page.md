# Task 7.7: Chart Builder Page

## Summary

Create the main chart builder page that integrates query selection, chart type selection, data mapping, configuration, and preview.

## Type

`ui`

## Priority

**High** - Main interface for creating charts

## Description

Build the comprehensive chart builder page where users create and edit charts. The page combines selecting a data source (query), choosing a chart type, mapping data, configuring appearance, and previewing the result.

## Acceptance Criteria

- [ ] `ChartBuilderPage` at routes:
  - `/charts/new` - create new chart
  - `/charts/:id` - edit existing chart
- [ ] Page layout sections:
  - Left: Configuration panels
  - Right: Live chart preview
- [ ] Step 1 - Query Selection:
  - Dropdown of saved queries
  - Preview of query results (first few rows)
  - "Create new query" link
  - Or: Use query from URL parameter
- [ ] Step 2 - Chart Type Selection:
  - Visual grid of chart types
  - Icon + name for each type
  - Highlight recommended types based on data shape
  - Selection shows type-specific tips
- [ ] Step 3 - Data Mapping:
  - DataMappingPanel component
  - Auto-suggest based on query columns
  - Validation for required fields
- [ ] Step 4 - Configuration:
  - ChartConfigPanel component
  - Type-specific options
  - Title, legend, colors, etc.
- [ ] Live Preview Panel:
  - Updates on every change
  - Loading state during refresh
  - Placeholder when incomplete
  - Full-size preview toggle
- [ ] Actions:
  - "Save Chart" button
  - "Save & Add to Dashboard" (Phase 8)
  - "Cancel" / "Discard changes"
- [ ] Save flow:
  - Chart name input (required)
  - Description (optional)
  - Confirm save
- [ ] Edit mode:
  - Load existing chart
  - Show chart name in header
  - "Save" vs "Save as New"
- [ ] Validation:
  - Query must be selected
  - Chart type must be selected
  - Required mappings must be filled
  - Disable save until valid
- [ ] Charts list page at `/charts`:
  - List of all saved charts
  - Search/filter
  - Actions: Edit, Duplicate, Delete
  - Click to open in builder
- [ ] Breadcrumb navigation:
  - Charts > [Chart Name] for existing charts
  - Charts > New Chart for new charts
  - Click to navigate back to list
- [ ] Cross-feature navigation:
  - "View Source Query" link to open query in Query Builder
  - "Edit Query" button to modify data source
  - "Used in Dashboards" section showing linked dashboards
  - Quick navigation to dashboards containing this chart
- [ ] Contextual help for chart types:
  - "Best for" tips when hovering chart type icons
  - Inline documentation explaining when to use each chart
  - Example images showing ideal data shapes for each type
- [ ] Chart type recommendations:
  - Analyze query result shape
  - Highlight recommended chart types
  - "Why this chart?" tooltip explaining recommendation

## Page Layout

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ Create Chart                                        [Cancel] [Save Chart]   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                             │                               │
│  ┌─ Data Source ─────────────────────────┐  │  ┌─ Preview ───────────────┐  │
│  │                                       │  │  │                         │  │
│  │  Query: [MRR by Country         ▼]    │  │  │                         │  │
│  │                                       │  │  │     📊                   │  │
│  │  Preview: country | avg_mrr | count   │  │  │                         │  │
│  │           USA     | 15234  | 1234     │  │  │   ┌───┐                 │  │
│  │           UK      | 12891  | 892      │  │  │   │   │ ┌───┐           │  │
│  │                                       │  │  │   │   │ │   │ ┌───┐     │  │
│  └───────────────────────────────────────┘  │  │   │   │ │   │ │   │     │  │
│                                             │  │   └───┘ └───┘ └───┘     │  │
│  ┌─ Chart Type ──────────────────────────┐  │  │   USA   UK    DE        │  │
│  │                                       │  │  │                         │  │
│  │  ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐     │  │  │                         │  │
│  │  │📈   │ │📊   │ │🥧   │ │📉   │     │  │  │                         │  │
│  │  │Line │ │Bar ✓│ │Pie  │ │Area │     │  │  │                         │  │
│  │  └─────┘ └─────┘ └─────┘ └─────┘     │  │  │                         │  │
│  │  ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐     │  │  └─────────────────────────┘  │
│  │  │🎯   │ │🕸️   │ │📦   │ │🌡️   │     │  │                               │
│  │  │Scat │ │Radar│ │Tree │ │Heat │     │  │         [⛶ Fullscreen]        │
│  │  └─────┘ └─────┘ └─────┘ └─────┘     │  │                               │
│  └───────────────────────────────────────┘  │                               │
│                                             │                               │
│  ┌─ Data Mapping ────────────────────────┐  │                               │
│  │                                       │  │                               │
│  │  Category: [country          ▼]       │  │                               │
│  │  Values:   [avg_mrr] [count]          │  │                               │
│  │                                       │  │                               │
│  └───────────────────────────────────────┘  │                               │
│                                             │                               │
│  ┌─ Appearance ──────────────────────────┐  │                               │
│  │                                       │  │                               │
│  │  ▶ Title & Legend                     │  │                               │
│  │  ▶ Colors                             │  │                               │
│  │  ▶ Axes                               │  │                               │
│  │  ▶ Bar Options                        │  │                               │
│  │                                       │  │                               │
│  └───────────────────────────────────────┘  │                               │
│                                             │                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Chart Type Selection Grid

```
┌─────────────────────────────────────────────────────────────────┐
│ Select Chart Type                                                │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│ ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐             │
│ │  📈     │  │  📊     │  │  ◀▀▀   │  │  🥧     │             │
│ │  Line   │  │  Bar    │  │  H.Bar │  │  Pie    │             │
│ └─────────┘  └─────────┘  └─────────┘  └─────────┘             │
│                                                                 │
│ ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐             │
│ │  🍩     │  │  📉     │  │  ⚫     │  │  🕸️     │             │
│ │  Donut  │  │  Area   │  │ Scatter │  │  Radar  │             │
│ └─────────┘  └─────────┘  └─────────┘  └─────────┘             │
│                                                                 │
│ ┌─────────┐  ┌─────────┐                                       │
│ │  📦     │  │  🌡️     │  ★ Recommended for your data          │
│ │ Treemap │  │ Heatmap │                                       │
│ └─────────┘  └─────────┘                                       │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Save Dialog

```
┌─────────────────────────────────────────────────────────────────┐
│ Save Chart                                               [✕]    │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Chart Name *                                                   │
│  [MRR by Country - Bar Chart__________________]                 │
│                                                                 │
│  Description                                                    │
│  [Average monthly recurring revenue by country________________] │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                                      [Cancel]    [Save Chart]   │
└─────────────────────────────────────────────────────────────────┘
```

## Charts List Page

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ Charts                                                                      │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│ [🔍 Search charts...______________]                  [+ Create Chart]       │
│                                                                             │
│ ┌───────────────────────────────────────────────────────────────────────┐   │
│ │ 📊 MRR by Country                                              [⋯]   │   │
│ │ Bar chart • Query: MRR Analysis • Created: Jan 15, 2024               │   │
│ └───────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│ ┌───────────────────────────────────────────────────────────────────────┐   │
│ │ 📈 Revenue Trend                                               [⋯]   │   │
│ │ Line chart • Query: Monthly Revenue • Created: Jan 12, 2024           │   │
│ └───────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Out of Scope

- Chart templates
- Chart export to image
- Embedding charts externally

## Dependencies

- Task 7.1-7.6 (All chart domain and UI components)
- Task 6.10 (Saved Queries - for query selection)

## Labels

`phase-7`, `ui`, `page`, `high-priority`
