# Task 9.2: Error Handling & Boundaries

## Summary

Implement comprehensive error handling with error boundaries, user-friendly error messages, and recovery options.

## Type

`infrastructure`

## Priority

**High** - Prevents crashes and user frustration

## Description

Create a robust error handling system that catches errors at appropriate levels, displays helpful messages, and provides recovery paths. Errors should never crash the entire application or leave users stranded.

## Acceptance Criteria

- [ ] Error boundary components:
  - `AppErrorBoundary` - top-level, catches everything
  - `PageErrorBoundary` - per-page, allows other pages to work
  - `ComponentErrorBoundary` - per-component (charts, etc.)
- [ ] Error boundary features:
  - Catches render errors
  - Logs error details (console, future: analytics)
  - Displays fallback UI
  - Provides retry/reload option
  - Reports what went wrong (high-level)
- [ ] Error types:
  - `ApplicationError` - base class
  - `NetworkError` - API/fetch failures
  - `DatabaseError` - DuckDB errors
  - `ValidationError` - input validation
  - `NotFoundError` - resource not found
- [ ] Error display patterns:
  - Full-page error: Catastrophic failures
  - Inline error: Component-level failures
  - Toast error: Operation failures
  - Field error: Validation failures
- [ ] Recovery options:
  - "Try Again" - retry failed operation
  - "Go Back" - return to previous state
  - "Go Home" - return to dashboards
  - "Reload" - refresh page
- [ ] User-friendly messages:
  - No technical jargon
  - Explain what happened
  - Suggest what to do
  - Provide contact/help option
- [ ] Error logging service:
  - Log all errors with context
  - Include stack trace (dev only)
  - Include user action context
- [ ] 404 page:
  - Friendly "not found" message
  - Suggestions for navigation
  - Search or browse option
- [ ] Specific error handling:
  - Query execution errors: Show in results area
  - Import errors: Show row-level errors
  - Chart render errors: Show per-chart, don't break dashboard
  - Save errors: Show toast with retry

## Error Boundary Hierarchy

```
<AppErrorBoundary>                    ← Catches catastrophic errors
  <App>
    <Layout>
      <PageErrorBoundary>             ← Catches page-level errors
        <DashboardsPage>
          <DashboardGrid>
            <ComponentErrorBoundary>  ← Catches component errors
              <Chart />
            </ComponentErrorBoundary>
            <ComponentErrorBoundary>
              <Chart />
            </ComponentErrorBoundary>
          </DashboardGrid>
        </DashboardsPage>
      </PageErrorBoundary>
    </Layout>
  </App>
</AppErrorBoundary>
```

## Error UI Examples

### Full Page Error

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│                          ⚠️                                      │
│                                                                 │
│              Something went wrong                               │
│                                                                 │
│   We encountered an unexpected error. This has been             │
│   logged and we'll look into it.                                │
│                                                                 │
│   In the meantime, you can try:                                 │
│                                                                 │
│   [Reload Page]     [Go to Dashboards]                          │
│                                                                 │
│   Error ID: err_7x8k2m (for support)                            │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Component Error (Chart)

```
┌─────────────────────────────────────────────────────────────────┐
│ MRR by Country                                                  │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│                          ⚠️                                      │
│                                                                 │
│              Failed to load chart                               │
│                                                                 │
│   The underlying query may have an error.                       │
│                                                                 │
│              [Retry]  [Edit Query]                              │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Inline Error (Query Results)

```
┌─────────────────────────────────────────────────────────────────┐
│ Query Results                                                   │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   ❌ Query execution failed                                     │
│                                                                 │
│   Syntax error near 'SELEC' at line 1                          │
│                                                                 │
│   Check your query and try again.                               │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 404 Page

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│                         🔍                                       │
│                                                                 │
│                   Page not found                                │
│                                                                 │
│   The page you're looking for doesn't exist or has been         │
│   moved.                                                        │
│                                                                 │
│   [Go to Dashboards]    [View All Tables]                       │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Error Message Guidelines

| Bad | Good |
|-----|------|
| "Error: SQLITE_CONSTRAINT" | "This name is already taken" |
| "TypeError: undefined" | "Something went wrong loading your data" |
| "Network error" | "Unable to connect. Check your connection." |
| "Invalid input" | "Please enter a valid table name (letters and numbers only)" |

## Out of Scope

- Error analytics/tracking service
- Automatic error reporting to server
- Error trend analysis

## Dependencies

- Task 1.4 (UI Foundation - components)
- Task 1.6 (Theme - error colors)

## Labels

`phase-9`, `infrastructure`, `error-handling`, `high-priority`
