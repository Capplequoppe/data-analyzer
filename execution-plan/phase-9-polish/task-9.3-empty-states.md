# Task 9.3: Empty States

## Summary

Design and implement meaningful empty states for all list views and data displays.

## Type

`ui`

## Priority

**High** - Guides users and prevents confusion

## Description

Empty states occur when there's no data to display. Rather than showing blank spaces, provide helpful context, explain what would normally appear, and offer actions to create content.

## Acceptance Criteria

- [ ] Create `EmptyState` reusable component:
  - Icon (customizable)
  - Title
  - Description
  - Primary action button
  - Secondary action (optional)
- [ ] Empty states for all list pages:
  - Tables list: No tables imported yet
  - Queries list: No saved queries
  - Charts list: No charts created
  - Dashboards list: No dashboards
- [ ] Empty states for data displays:
  - Table data: Table is empty (0 rows)
  - Query results: Query returned no rows
  - Relationships: No relationships defined
- [ ] Empty states for selections:
  - Query builder: No table selected
  - Chart builder: No query selected
  - Dashboard builder: No charts added
- [ ] Context-appropriate messaging:
  - First-time user: More explanatory
  - After deletion: Acknowledge action
  - Filter yields no results: Suggest clearing filter
- [ ] Illustrations/icons:
  - Consistent visual style
  - Not overly elaborate
  - Support dark/light mode
- [ ] Action buttons:
  - Clear primary action
  - Links to help/documentation (optional)
- [ ] Animation (subtle):
  - Fade-in on appearance
  - No distracting animation

## EmptyState Component API

```typescript
interface EmptyStateProps {
  icon?: React.ReactNode
  title: string
  description: string
  action?: {
    label: string
    onClick: () => void
  }
  secondaryAction?: {
    label: string
    onClick: () => void
  }
}
```

## Empty State Examples

### Tables List (First Time)

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│                         📋                                       │
│                                                                 │
│                No tables yet                                    │
│                                                                 │
│   Import your first CSV file to start analyzing your data.      │
│   Data Lens will automatically detect the schema and help       │
│   you explore your data.                                        │
│                                                                 │
│                    [Import CSV File]                            │
│                                                                 │
│              Learn more about importing data →                  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Queries List

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│                         🔍                                       │
│                                                                 │
│               No saved queries                                  │
│                                                                 │
│   Queries let you filter, aggregate, and analyze your data.     │
│   Create a query to start exploring!                            │
│                                                                 │
│                   [Create Your First Query]                     │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Query Results (No Rows)

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│                         📭                                       │
│                                                                 │
│               No results found                                  │
│                                                                 │
│   Your query executed successfully but returned 0 rows.         │
│   Try adjusting your filters to broaden the search.             │
│                                                                 │
│                    [Edit Filters]                               │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Search Results (No Match)

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│                         🔍                                       │
│                                                                 │
│         No results for "xyz123"                                 │
│                                                                 │
│   We couldn't find any tables matching your search.             │
│   Try a different search term or clear the filter.              │
│                                                                 │
│                    [Clear Search]                               │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Dashboard Builder (No Charts)

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│                         📊                                       │
│                                                                 │
│             Add charts to your dashboard                        │
│                                                                 │
│   ← Drag charts from the sidebar or click "+ Add" to            │
│      add visualizations to your dashboard.                      │
│                                                                 │
│              No charts yet? [Create a Chart]                    │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Relationships Tab (No Relationships)

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│                         🔗                                       │
│                                                                 │
│            No relationships defined                             │
│                                                                 │
│   Relationships connect this table to other tables,             │
│   enabling powerful cross-table queries.                        │
│                                                                 │
│                  [+ Add Relationship]                           │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Empty State Guidelines

| Scenario | Tone | Primary Action |
|----------|------|----------------|
| First time | Welcoming, explanatory | Create/Import |
| After deletion | Neutral | Create new |
| No search results | Helpful | Clear search |
| Filter yields nothing | Suggestive | Adjust filter |
| Data is empty | Factual | Import data |

## Out of Scope

- Custom illustrations per page
- Animated empty states
- Tutorial walkthroughs

## Dependencies

- Task 1.4 (UI Foundation - components)

## Labels

`phase-9`, `ui`, `polish`, `high-priority`
