# Task 9.7: Performance Optimization

## Summary

Optimize application performance for fast loading, smooth interactions, and efficient memory usage.

## Type

`infrastructure`

## Priority

**Medium** - Important for user experience

## Description

Profile and optimize the application to ensure responsive performance. Focus on initial load time, interaction latency, and memory efficiency when handling larger datasets.

## Acceptance Criteria

- [ ] Initial load optimization:
  - Code splitting for routes
  - Lazy load non-critical components
  - Tree shaking for unused code
  - Compress assets (gzip/brotli)
  - Target: Initial load < 3 seconds
- [ ] DuckDB optimization:
  - Load WASM asynchronously
  - Show loading indicator during init
  - Optimize query patterns
  - Use appropriate indexes (if needed)
- [ ] ECharts optimization:
  - Lazy load chart components
  - Load only needed chart types
  - Dispose chart instances on unmount
- [ ] React optimization:
  - Memoize expensive computations
  - Use React.memo for pure components
  - Optimize re-renders with useMemo/useCallback
  - Virtual scrolling for long lists (if needed)
- [ ] Data handling:
  - Limit preview rows (don't load full tables)
  - Paginate large result sets
  - Stream large imports
  - Efficient data transformations
- [ ] Memory management:
  - Clean up unused data
  - Release large objects
  - Monitor memory usage
  - Handle large file imports gracefully
- [ ] Bundle size:
  - Analyze bundle with webpack-bundle-analyzer (or Vite equivalent)
  - Remove unnecessary dependencies
  - Split vendor chunks
  - Target: Main bundle < 500KB (gzipped)
- [ ] Performance metrics:
  - Measure First Contentful Paint (FCP)
  - Measure Time to Interactive (TTI)
  - Measure query execution time
  - Log slow operations
- [ ] Caching:
  - Cache parsed schemas
  - Cache query results (optional, with invalidation)
  - Use browser caching for static assets

## Performance Targets

| Metric | Target |
|--------|--------|
| First Contentful Paint | < 1.5s |
| Time to Interactive | < 3s |
| Query execution (1000 rows) | < 500ms |
| Query execution (100K rows) | < 3s |
| Chart render | < 200ms |
| Dashboard load (5 charts) | < 2s |
| Import (10K rows) | < 5s |

## Code Splitting

```typescript
// Route-based code splitting
const QueryBuilderPage = lazy(() => import('./pages/QueryBuilderPage'))
const ChartBuilderPage = lazy(() => import('./pages/ChartBuilderPage'))
const DashboardViewerPage = lazy(() => import('./pages/DashboardViewerPage'))

// Component-based splitting
const EChartsComponent = lazy(() => import('echarts-for-react'))
```

## Virtual Scrolling

For lists with 100+ items:

```typescript
// Consider using @tanstack/react-virtual or react-window
import { useVirtualizer } from '@tanstack/react-virtual'

function LargeTable({ rows }) {
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => containerRef.current,
    estimateSize: () => 35,
  })
  // ...
}
```

## Bundle Analysis

Run and review:
- `npx vite-bundle-visualizer`
- Identify large dependencies
- Consider alternatives or lazy loading

## Profiling Workflow

1. Use React DevTools Profiler
2. Identify slow components
3. Check for unnecessary re-renders
4. Optimize with memoization
5. Re-profile to verify improvement

## Memory Monitoring

```typescript
// Development helper to monitor memory
if (process.env.NODE_ENV === 'development') {
  setInterval(() => {
    if (performance.memory) {
      console.log('Memory:', Math.round(performance.memory.usedJSHeapSize / 1024 / 1024), 'MB')
    }
  }, 10000)
}
```

## Out of Scope

- Service worker / offline support
- Server-side rendering
- CDN deployment
- Advanced caching strategies

## Dependencies

- All previous phases completed

## Labels

`phase-9`, `performance`, `optimization`, `medium-priority`
