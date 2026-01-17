# Task 9.1: Loading States & Skeletons

## Summary

Implement consistent loading states and skeleton loaders throughout the application.

## Type

`ui`

## Priority

**High** - Critical for perceived performance

## Description

Add loading indicators that inform users when data is being fetched or operations are in progress. Use skeleton loaders to prevent layout shift and maintain visual structure during loading.

## Acceptance Criteria

- [ ] Create reusable skeleton components:
  - `Skeleton` (base component from shadcn/ui)
  - `TableSkeleton` (rows of skeletons for table lists)
  - `CardSkeleton` (for card grids)
  - `ChartSkeleton` (placeholder for charts)
  - `FormSkeleton` (for forms/inputs)
- [ ] Loading states for list pages:
  - Tables list: Skeleton cards/rows
  - Queries list: Skeleton cards
  - Charts list: Skeleton cards
  - Dashboards list: Skeleton cards
- [ ] Loading states for detail pages:
  - Table detail: Skeleton for schema table, data preview
  - Query builder: Skeleton for results table
  - Chart builder: Skeleton for preview area
  - Dashboard viewer: Skeleton for each chart position
- [ ] Loading states for operations:
  - Import: Progress bar with percentage
  - Export: Progress indicator
  - Query execution: Spinner or progress
  - Save operations: Button loading state
- [ ] Spinner component:
  - Consistent spinner design
  - Multiple sizes (sm, md, lg)
  - Use in buttons, overlays
- [ ] Button loading states:
  - Disabled during loading
  - Spinner replaces or accompanies text
  - "Saving...", "Loading..." text
- [ ] Full-page loading:
  - Initial app load
  - DuckDB initialization
  - Route transitions (subtle)
- [ ] Skeleton design:
  - Matches actual content layout
  - Animated shimmer effect
  - Uses theme colors
- [ ] Prevent layout shift:
  - Skeletons match content dimensions
  - Consistent heights during loading

## Skeleton Examples

### Table List Skeleton

```
┌─────────────────────────────────────────────────────────────────┐
│ Tables                                      [████████████████] │
├─────────────────────────────────────────────────────────────────┤
│ ┌─────────────────────────────────────────────────────────────┐ │
│ │ ████████████████████                                        │ │
│ │ ██████████████████████████████                              │ │
│ │ ████████ • ████████                                         │ │
│ └─────────────────────────────────────────────────────────────┘ │
│ ┌─────────────────────────────────────────────────────────────┐ │
│ │ ████████████████                                            │ │
│ │ ██████████████████████████████████████                      │ │
│ │ ████████ • ████████                                         │ │
│ └─────────────────────────────────────────────────────────────┘ │
│ ┌─────────────────────────────────────────────────────────────┐ │
│ │ ████████████████████████                                    │ │
│ │ ██████████████████████████                                  │ │
│ │ ████████ • ████████                                         │ │
│ └─────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

### Data Table Skeleton

```
┌───────────────────┬────────────────┬────────────────┬──────────┐
│ █████████████     │ ██████████     │ ████████████   │ ████████ │
├───────────────────┼────────────────┼────────────────┼──────────┤
│ ██████████████    │ ████████       │ ██████████     │ ██████   │
│ ████████████      │ ██████████     │ ████████       │ ████     │
│ ██████████████████│ ████           │ ████████████   │ ██████   │
│ ████████          │ ████████       │ ██████         │ ████████ │
└───────────────────┴────────────────┴────────────────┴──────────┘
```

### Chart Skeleton

```
┌─────────────────────────────────────────────────────────────────┐
│ ████████████████████                                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│                        ┌────────┐                               │
│                        │        │                               │
│                        │   ⟳    │                               │
│                        │        │                               │
│                        └────────┘                               │
│                        Loading chart...                         │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Button Loading States

```
Normal:   [Save Dashboard]
Loading:  [⟳ Saving...]  (disabled, spinner)
Success:  [✓ Saved!]     (brief, then back to normal)
```

## Component API

```typescript
// TableSkeleton
interface TableSkeletonProps {
  rows?: number        // default: 5
  columns?: number     // default: 4
  showHeader?: boolean // default: true
}

// CardSkeleton
interface CardSkeletonProps {
  showImage?: boolean  // thumbnail area
  lines?: number       // text lines
}

// ChartSkeleton
interface ChartSkeletonProps {
  showTitle?: boolean
  height?: number | string
}
```

## Out of Scope

- Optimistic updates
- Offline indicator
- Real-time progress for streaming

## Dependencies

- Task 1.4 (UI Foundation - Skeleton component)

## Labels

`phase-9`, `ui`, `polish`, `high-priority`
