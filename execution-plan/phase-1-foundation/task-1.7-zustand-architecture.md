# Task 1.7: Zustand Store Architecture

## Summary

Define the Zustand store architecture, establishing patterns for state management that integrate with TanStack Query for async operations.

## Type

`architecture`

## Priority

**High** - Foundational for all state management in the application

## Description

Zustand is a lightweight state management library, but it requires intentional architecture to scale effectively. This task defines the store structure, patterns for async operations, and integration with TanStack Query.

### Key Principles

1. **Zustand for UI state only** - Use Zustand for transient UI state (selections, UI mode toggles)
2. **TanStack Query for server/async state** - All DuckDB interactions go through TanStack Query
3. **Slice pattern** - Organize stores by bounded context
4. **Selectors** - Use shallow equality selectors to prevent unnecessary re-renders

## Acceptance Criteria

- [ ] Store architecture document created explaining the patterns
- [ ] Store slice pattern established with example implementation
- [ ] TanStack Query integration pattern documented
- [ ] DevTools middleware configured for debugging
- [ ] Persist middleware configured for UI preferences
- [ ] Selector optimization patterns documented
- [ ] At least one working store (e.g., uiStore) implemented as reference

## Store Architecture

### Store Organization

```
src/presentation/stores/
├── uiStore.ts           # Cross-cutting UI state
├── tableStore.ts        # Table selection, UI state (not data)
├── queryBuilderStore.ts # Query builder UI state
├── chartBuilderStore.ts # Chart builder UI state
├── dashboardStore.ts    # Dashboard UI state
└── index.ts             # Re-export all stores
```

### TanStack Query for Data, Zustand for UI

```typescript
// CORRECT: Use TanStack Query for async data
const { data: tables, isLoading } = useQuery({
  queryKey: ['tables'],
  queryFn: () => tableRepository.findAll()
});

// CORRECT: Use Zustand for UI state
const selectedTableId = useTableStore(state => state.selectedTableId);
const selectTable = useTableStore(state => state.selectTable);

// WRONG: Don't fetch data in Zustand
// const tables = useTableStore(state => state.tables); // Avoid this
```

### Store Slice Pattern

```typescript
// src/presentation/stores/tableStore.ts
import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

interface TableUIState {
  selectedTableId: string | null;
  expandedTableIds: Set<string>;
  viewMode: 'grid' | 'list';
}

interface TableUIActions {
  selectTable: (id: string | null) => void;
  toggleTableExpanded: (id: string) => void;
  setViewMode: (mode: 'grid' | 'list') => void;
}

type TableStore = TableUIState & TableUIActions;

export const useTableStore = create<TableStore>()(
  devtools(
    persist(
      immer((set) => ({
        // State
        selectedTableId: null,
        expandedTableIds: new Set(),
        viewMode: 'grid',

        // Actions
        selectTable: (id) => set((state) => {
          state.selectedTableId = id;
        }),

        toggleTableExpanded: (id) => set((state) => {
          if (state.expandedTableIds.has(id)) {
            state.expandedTableIds.delete(id);
          } else {
            state.expandedTableIds.add(id);
          }
        }),

        setViewMode: (mode) => set((state) => {
          state.viewMode = mode;
        }),
      })),
      {
        name: 'table-ui-storage',
        partialize: (state) => ({ viewMode: state.viewMode }), // Only persist preferences
      }
    ),
    { name: 'TableStore' }
  )
);
```

### Selector Optimization

```typescript
import { shallow } from 'zustand/shallow';

// BAD: Creates new object on every render
const { selectedTableId, viewMode } = useTableStore((state) => ({
  selectedTableId: state.selectedTableId,
  viewMode: state.viewMode,
}));

// GOOD: Use shallow equality comparison
const { selectedTableId, viewMode } = useTableStore(
  (state) => ({
    selectedTableId: state.selectedTableId,
    viewMode: state.viewMode,
  }),
  shallow
);

// BEST: Select primitives directly (no shallow needed)
const selectedTableId = useTableStore((state) => state.selectedTableId);
const viewMode = useTableStore((state) => state.viewMode);
```

### Computed Selectors

```typescript
// src/presentation/stores/selectors/tableSelectors.ts
import { useTableStore } from '../tableStore';
import { useQuery } from '@tanstack/react-query';

// Combine Zustand state with TanStack Query data
export function useSelectedTable() {
  const selectedTableId = useTableStore((state) => state.selectedTableId);

  const { data: tables } = useQuery({
    queryKey: ['tables'],
    queryFn: () => tableRepository.findAll(),
  });

  return tables?.find((t) => t.id === selectedTableId) ?? null;
}
```

## TanStack Query Configuration

```typescript
// src/presentation/providers/QueryProvider.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60, // 1 minute
      gcTime: 1000 * 60 * 5, // 5 minutes (formerly cacheTime)
      refetchOnWindowFocus: false, // Disable for browser-only app
      retry: 1,
    },
  },
});

export function QueryProvider({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
```

## Store Index

```typescript
// src/presentation/stores/index.ts
export { useTableStore } from './tableStore';
export { useQueryBuilderStore } from './queryBuilderStore';
export { useChartBuilderStore } from './chartBuilderStore';
export { useDashboardStore } from './dashboardStore';
export { useUIStore } from './uiStore';
```

## UI Store (Cross-Cutting State)

```typescript
// src/presentation/stores/uiStore.ts
interface UIState {
  sidebarCollapsed: boolean;
  commandPaletteOpen: boolean;
  theme: 'light' | 'dark' | 'system';
  recentItems: Array<{ type: string; id: string; name: string }>;
}

interface UIActions {
  toggleSidebar: () => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  addRecentItem: (item: { type: string; id: string; name: string }) => void;
}
```

## Out of Scope

- Actual data fetching logic (Phase 2+)
- Store implementations for all features (created in respective phases)
- Server-side state (N/A for browser-only app)

## Dependencies

- Task 1.1 (Project Scaffolding - Zustand and TanStack Query installed)

## Labels

`phase-1`, `architecture`, `state-management`, `high-priority`
