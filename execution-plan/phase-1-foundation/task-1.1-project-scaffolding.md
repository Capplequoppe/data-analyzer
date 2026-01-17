# Task 1.1: Project Scaffolding

## Summary

Initialize a new Vite project with React and TypeScript, and install all core dependencies required for the Data Lens application.

## Type

`setup`

## Priority

**Critical** - All other tasks depend on this

## Description

Create the foundational project structure using Vite as the build tool. This task establishes the base upon which all other development will occur. The project must be configured with TypeScript in strict mode to ensure type safety throughout the codebase.

### Core Dependencies to Install

**Runtime Dependencies:**
- React 18+
- React DOM
- React Router DOM (for navigation)
- Zustand (state management)
- @tanstack/react-query (async state management for DuckDB queries)
- @tanstack/react-table (data table component)
- React Hook Form (form state management)
- Zod (runtime schema validation)
- @duckdb/duckdb-wasm (database engine)
- Apache ECharts and echarts-for-react (visualization)
- UUID (entity identification)

**Development Dependencies:**
- TypeScript 5+
- Vite
- ESLint with TypeScript support
- Prettier
- Vitest (testing)
- Testing Library (React testing utilities)
- @testing-library/user-event (user interaction testing)

### Dependency Rationale

| Package | Purpose |
|---------|---------|
| @tanstack/react-query | Manages async state for DuckDB queries with caching, loading states, and error handling |
| @tanstack/react-table | Headless data table with sorting, filtering, pagination, and virtual scrolling |
| react-hook-form | Performant form state management with minimal re-renders |
| zod | Runtime type validation for database results and form inputs |

## Acceptance Criteria

- [ ] Project is initialized with `npm create vite@latest` using React + TypeScript template
- [ ] All runtime dependencies are installed and listed in `package.json`
- [ ] All development dependencies are installed and listed in `package.json`
- [ ] TypeScript is configured with `strict: true` in `tsconfig.json`
- [ ] `npm run dev` starts the development server on `localhost:5173`
- [ ] `npm run build` completes without errors
- [ ] `npm run preview` serves the production build locally
- [ ] The default Vite welcome page renders correctly in the browser

## Out of Scope

- Custom folder structure (see Task 1.2)
- Linting/formatting rules (see Task 1.3)
- UI component library setup (see Task 1.4)

## Dependencies

None - this is the first task

## Labels

`phase-1`, `setup`, `critical`
