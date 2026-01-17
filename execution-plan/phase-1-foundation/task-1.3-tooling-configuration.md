# Task 1.3: Development Tooling Configuration

## Summary

Configure ESLint, Prettier, and testing infrastructure to enforce code quality and consistency across the project.

## Type

`setup`

## Priority

**High** - Essential for maintaining code quality

## Description

Set up comprehensive development tooling that enforces Clean Code principles and catches issues early. The configuration should be strict enough to prevent common mistakes but not so restrictive that it hinders productivity.

### ESLint Configuration

Configure ESLint with:
- TypeScript-aware rules
- React-specific rules (hooks, JSX)
- Import ordering and organization
- No unused variables/imports
- Explicit return types for functions
- Consistent naming conventions

### Prettier Configuration

Configure Prettier with:
- Consistent formatting rules
- Integration with ESLint (no conflicts)
- Format on save (editor configuration)

### Testing Infrastructure

Configure Vitest with:
- React Testing Library integration
- Coverage reporting
- Path alias support (matching tsconfig)
- JSDOM environment for component tests
- @testing-library/user-event for user interactions
- MSW (Mock Service Worker) for mocking async operations

### Storybook

Configure Storybook for component development:
- Storybook 8+ with Vite builder
- Automatic story detection for `*.stories.tsx` files
- Dark mode addon matching application theme
- Accessibility addon for a11y testing
- Stories for all reusable components in `components/ui/`

### Component Testing Patterns

Establish testing patterns for React components:
- Wrapper utility for providers (TanStack Query, Zustand)
- Mock factories for domain entities
- Accessibility testing with axe-core

## Acceptance Criteria

- [ ] ESLint configuration file exists (`.eslintrc.cjs` or `eslint.config.js`)
- [ ] Prettier configuration file exists (`.prettierrc`)
- [ ] Vitest configuration exists in `vite.config.ts` or separate `vitest.config.ts`
- [ ] `npm run lint` executes ESLint on all TypeScript/TSX files
- [ ] `npm run lint:fix` auto-fixes fixable issues
- [ ] `npm run format` runs Prettier on all applicable files
- [ ] `npm run test` executes Vitest in watch mode
- [ ] `npm run test:run` executes tests once (for CI)
- [ ] `npm run test:coverage` generates coverage report
- [ ] ESLint rules enforce:
  - No unused variables (error)
  - No `any` type without explicit comment (warning)
  - Import order (external → internal → relative)
  - React hooks rules (exhaustive deps, rules of hooks)
- [ ] A sample test file exists and passes (e.g., `src/App.test.tsx`)
- [ ] EditorConfig file exists for cross-editor consistency (`.editorconfig`)
- [ ] Git hooks are configured via Husky + lint-staged to run linting on commit
- [ ] Storybook is configured and runs with `npm run storybook`
- [ ] At least one example story exists (e.g., Button.stories.tsx)
- [ ] Storybook a11y addon is installed and configured
- [ ] Test utilities file exists with `renderWithProviders()` helper:
  ```typescript
  // src/test/test-utils.tsx
  import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
  import { render } from '@testing-library/react';

  export function renderWithProviders(ui: React.ReactElement) {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } }
    });
    return render(
      <QueryClientProvider client={queryClient}>
        {ui}
      </QueryClientProvider>
    );
  }
  ```
- [ ] MSW is configured for mocking DuckDB responses in tests
- [ ] E2E testing setup with Playwright (basic configuration)

## ESLint Rules Rationale

| Rule | Setting | Reason |
|------|---------|--------|
| `@typescript-eslint/no-unused-vars` | error | Clean Code: remove dead code |
| `@typescript-eslint/explicit-function-return-type` | warn | Self-documenting code |
| `@typescript-eslint/no-explicit-any` | warn | Type safety |
| `import/order` | error | Consistent, readable imports |
| `react-hooks/exhaustive-deps` | warn | Prevent stale closure bugs |

## Architectural Fitness Functions

Add automated tests that verify architectural rules are not violated:

```typescript
// src/test/architecture.test.ts
describe('Architecture Fitness', () => {
  it('domain layer has no external imports', async () => {
    // Scan domain/ for imports not from domain/ or shared/
    const violations = await scanImports('src/domain/**/*.ts', {
      forbidden: ['infrastructure', 'presentation', 'application']
    });
    expect(violations).toHaveLength(0);
  });

  it('application layer does not import from infrastructure', async () => {
    const violations = await scanImports('src/application/**/*.ts', {
      forbidden: ['infrastructure']
    });
    expect(violations).toHaveLength(0);
  });

  it('presentation layer does not import from infrastructure', async () => {
    const violations = await scanImports('src/presentation/**/*.ts', {
      forbidden: ['infrastructure']
    });
    expect(violations).toHaveLength(0);
  });

  it('no circular dependencies exist', async () => {
    // Use madge or dependency-cruiser
    const circular = await findCircularDependencies('src/');
    expect(circular).toHaveLength(0);
  });
});
```

**Tools to consider:**
- `dependency-cruiser` for dependency validation
- `madge` for circular dependency detection

## Out of Scope

- CI/CD pipeline configuration
- Pre-push hooks

## Dependencies

- Task 1.1 (Project Scaffolding)

## Labels

`phase-1`, `tooling`, `high-priority`
