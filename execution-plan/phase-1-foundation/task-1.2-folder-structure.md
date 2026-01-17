# Task 1.2: DDD Folder Structure

## Summary

Establish the Domain-Driven Design folder structure that enforces architectural boundaries and supports Clean Architecture principles.

## Type

`architecture`

## Priority

**Critical** - Defines the code organization for the entire project

## Description

Create the folder hierarchy that separates concerns according to DDD and Clean Architecture. Each layer should have clear responsibilities and dependencies should flow inward (Presentation → Application → Domain ← Infrastructure).

### Required Folder Structure

```
src/
├── domain/                      # Pure business logic, no external dependencies
│   ├── data-management/         # Bounded context: tables, schemas, columns
│   │   ├── entities/
│   │   ├── value-objects/
│   │   └── index.ts
│   ├── query/                   # Bounded context: queries, filters, aggregations
│   │   ├── entities/
│   │   ├── value-objects/
│   │   └── index.ts
│   ├── visualization/           # Bounded context: charts, configurations
│   │   ├── entities/
│   │   ├── value-objects/
│   │   └── index.ts
│   ├── dashboard/               # Bounded context: dashboards, layouts
│   │   ├── entities/
│   │   ├── value-objects/
│   │   └── index.ts
│   └── shared/                  # Shared domain primitives
│       ├── Entity.ts
│       ├── ValueObject.ts
│       └── index.ts
├── application/                 # Use cases and orchestration
│   ├── services/                # Application services
│   ├── ports/                   # Interfaces for infrastructure (repositories, etc.)
│   └── index.ts
├── infrastructure/              # External world implementations
│   ├── persistence/             # DuckDB adapters, IndexedDB
│   ├── export/                  # File export implementations
│   ├── import/                  # File import implementations
│   └── index.ts
├── presentation/                # React UI layer
│   ├── components/              # Reusable, generic UI components
│   │   └── ui/                  # shadcn/ui components go here
│   ├── features/                # Feature-specific components
│   │   ├── data-management/
│   │   ├── query-builder/
│   │   ├── visualization/
│   │   └── dashboard/
│   ├── hooks/                   # Custom React hooks
│   ├── stores/                  # Zustand stores
│   ├── layouts/                 # Page layouts
│   └── pages/                   # Route-level page components
├── shared/                      # Cross-cutting utilities
│   ├── types/                   # Shared TypeScript types/interfaces
│   ├── utils/                   # Pure utility functions
│   └── constants/               # Application constants
├── App.tsx
├── main.tsx
└── index.css
```

### Index Files

Each folder should have an `index.ts` file that serves as the public API for that module. This enforces encapsulation and makes imports cleaner.

## Acceptance Criteria

- [ ] All folders listed above exist in the `src/` directory
- [ ] Each folder contains an `index.ts` file (can be empty or with placeholder exports)
- [ ] Base `Entity` class is created in `domain/shared/` with `id` property and equality method
- [ ] Base `ValueObject` class is created in `domain/shared/` with equality method
- [ ] TypeScript path aliases are configured in `tsconfig.json` for clean imports:
  - `@domain/*` → `src/domain/*`
  - `@application/*` → `src/application/*`
  - `@infrastructure/*` → `src/infrastructure/*`
  - `@presentation/*` → `src/presentation/*`
  - `@shared/*` → `src/shared/*`
- [ ] Vite is configured to resolve these path aliases
- [ ] Imports using path aliases work correctly (verified by importing in `App.tsx`)

## Architecture Notes

### Dependency Rules

The following dependency rules MUST be enforced:

1. **Domain** imports nothing from other layers
2. **Application** imports only from Domain
3. **Infrastructure** imports from Domain and Application (implements ports)
4. **Presentation** imports from Application and Shared
5. **Shared** imports nothing from other layers

### Dependency Enforcement

Install `eslint-plugin-boundaries` to enforce layer dependencies at lint time:

```javascript
// eslint.config.js
import boundaries from 'eslint-plugin-boundaries';

export default [
  {
    plugins: { boundaries },
    rules: {
      'boundaries/element-types': [2, {
        default: 'disallow',
        rules: [
          { from: 'domain', allow: ['domain'] },
          { from: 'application', allow: ['domain', 'application'] },
          { from: 'infrastructure', allow: ['domain', 'application', 'infrastructure'] },
          { from: 'presentation', allow: ['application', 'presentation', 'shared'] },
          { from: 'shared', allow: ['shared'] }
        ]
      }]
    }
  }
];
```

This prevents accidental architecture violations during development.

### Why This Structure?

- **Testability**: Domain and Application can be tested without UI or database
- **Flexibility**: Infrastructure can be swapped (e.g., DuckDB → PostgreSQL) without changing business logic
- **Maintainability**: Clear boundaries prevent spaghetti dependencies
- **Onboarding**: New developers can understand the system structure quickly

## Out of Scope

- Implementing actual domain entities (later phases)
- Implementing application services (later phases)
- Creating React components (Task 1.5)

## Dependencies

- Task 1.1 (Project Scaffolding)

## Labels

`phase-1`, `architecture`, `critical`
