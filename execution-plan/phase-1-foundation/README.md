# Phase 1: Project Foundation

## Overview

This phase establishes the foundational structure for the Data Lens application. It focuses on setting up the development environment, tooling, and architectural scaffolding that all subsequent phases will build upon.

## Goals

- Create a fully configured Vite + React + TypeScript project
- Establish the DDD-aligned folder structure
- Configure all necessary development tooling (linting, formatting, testing)
- Set up the UI foundation with shadcn/ui and Tailwind CSS
- Create the basic application shell and routing structure

## Context

This phase contains no business logic. It is purely about establishing a solid, maintainable foundation that enforces architectural boundaries and enables productive development.

## Prerequisites

- Node.js 18+ installed
- npm or pnpm package manager
- Basic understanding of React and TypeScript

## Tasks

| Task | Title | Priority |
|------|-------|----------|
| [1.1](./task-1.1-project-scaffolding.md) | Project Scaffolding | Critical |
| [1.2](./task-1.2-folder-structure.md) | DDD Folder Structure | Critical |
| [1.3](./task-1.3-tooling-configuration.md) | Development Tooling Configuration | High |
| [1.4](./task-1.4-ui-foundation.md) | UI Foundation Setup | High |
| [1.5](./task-1.5-application-shell.md) | Application Shell & Routing | High |
| [1.6](./task-1.6-theme-configuration.md) | Theme and Design System Configuration | Medium |
| [1.7](./task-1.7-zustand-architecture.md) | Zustand Store Architecture | High |

## Completion Criteria

Phase 1 is complete when:

- [ ] `npm run dev` starts the development server without errors
- [ ] `npm run build` produces a production build without errors
- [ ] `npm run lint` passes without warnings
- [ ] `npm run test` executes (even with no tests yet)
- [ ] The application renders a basic shell with navigation structure
- [ ] All DDD folders exist with placeholder index files
- [ ] shadcn/ui components can be imported and rendered
- [ ] Tailwind CSS classes are applied correctly

## Architecture Decisions

### Why This Structure?

The folder structure established in this phase enforces the dependency rule of Clean Architecture:

```
Presentation → Application → Domain ← Infrastructure
```

- **Domain** has no external dependencies
- **Application** depends only on Domain
- **Infrastructure** implements interfaces defined in Application
- **Presentation** orchestrates everything through Application services

### Why Zustand + TanStack Query?

- **Zustand** for UI state: Minimal boilerplate, store slices map to bounded contexts
- **TanStack Query** for async state: Handles loading/error states, caching, and invalidation automatically
- Clean separation: Zustand stores don't fetch data; TanStack Query does
- See Task 1.7 for detailed architecture

## Performance Guidelines

**Performance must be built-in, not bolted-on.** The following patterns should be established in this phase and followed throughout development.

### Code Splitting (Required from Phase 1)

```typescript
// Route-based code splitting
const QueryBuilderPage = lazy(() => import('../pages/QueryBuilderPage'));
const ChartBuilderPage = lazy(() => import('../pages/ChartBuilderPage'));
```

### Memoization Strategy

- All list item components should use `React.memo`
- All chart components should use `React.memo`
- Use `useMemo` for expensive computed data transformations
- Use `useCallback` for event handlers passed to memoized children

### Bundle Size Budgets

```javascript
// vite.config.ts - Configure chunk splitting from day one
build: {
  rollupOptions: {
    output: {
      manualChunks: {
        vendor: ['react', 'react-dom', 'react-router-dom'],
        duckdb: ['@duckdb/duckdb-wasm'],
        echarts: ['echarts', 'echarts-for-react'],
        ui: ['@radix-ui/*'],
      }
    }
  }
}
```

### Component Size Guideline

Components should be under 200 lines. The Query Builder and Dashboard Builder pages risk becoming monolithic—split them into smaller sub-components early.

## Notes for Implementers

- Do not add any business logic in this phase
- Focus on getting the structure right—it's harder to change later
- Ensure TypeScript strict mode is enabled
- All paths should use absolute imports (configured in this phase)
- Establish performance patterns early—they're harder to add later
