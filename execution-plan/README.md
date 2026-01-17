# Data Lens - Execution Plan

## Project Overview

**Data Lens** is a browser-based analytics and visualization application that enables users to import, analyze, and visualize data without requiring any backend infrastructure.

### Vision

Empower users to transform raw CSV data into actionable insights through an intuitive interface that combines the power of SQL analytics with modern visualization capabilities—all running entirely in the browser.

### Core Capabilities

1. **Data Import**: Import CSV files with automatic schema inference, including detection of numerical, date, and categorical fields
2. **Multi-Table Management**: Create and manage multiple tables (datasets) within a single workspace
3. **Relationship Modeling**: Define foreign key relationships between tables to enable cross-table analysis
4. **Query Building**: Visual query builder supporting filtering, aggregation, grouping, and joins
5. **Visualization**: Create charts and graphs using various visualization types (line, bar, pie, radar, treemap, etc.)
6. **Dashboard Composition**: Combine multiple visualizations into cohesive dashboards
7. **Data Portability**: Export/import entire database as Parquet or CSV for persistence and sharing

---

## Technology Stack

| Layer | Technology | Rationale |
|-------|------------|-----------|
| **Framework** | React 18+ with TypeScript | Type safety, component model, ecosystem |
| **Build Tool** | Vite | Fast development, optimized builds |
| **Database** | DuckDB WASM | In-browser OLAP, SQL support, Parquet native |
| **State Management** | Zustand + TanStack Query | UI state (Zustand), async/server state (TanStack Query) |
| **Forms** | React Hook Form + Zod | Performant form state, runtime schema validation |
| **Data Tables** | TanStack Table | Headless table with sorting, filtering, virtual scrolling |
| **UI Components** | shadcn/ui + Tailwind CSS | Modern, accessible, highly customizable |
| **Charting** | Apache ECharts | Comprehensive chart types, high performance |
| **Persistence** | IndexedDB (via OPFS) | Browser-native, large data support |

---

## Architectural Principles

This project strictly adheres to:

### Domain-Driven Design (DDD)

- **Bounded Contexts**: Clear separation between Data Management, Query Building, Visualization, and Dashboard contexts
- **Entities & Value Objects**: Rich domain models that encapsulate business logic
- **Repositories**: Abstraction over data access for testability and flexibility
- **Application Services**: Orchestration of domain operations

### SOLID Principles

- **Single Responsibility**: Each module/class has one reason to change
- **Open/Closed**: Extensible for new chart types, aggregations, etc. without modification
- **Liskov Substitution**: Interchangeable implementations where interfaces are used
- **Interface Segregation**: Focused interfaces tailored to client needs
- **Dependency Inversion**: High-level modules depend on abstractions

### Clean Code Practices

- Meaningful naming conventions
- Small, focused functions
- Comprehensive error handling
- Self-documenting code with minimal comments
- Testability as a first-class concern

---

## Project Structure (Target)

```
src/
├── domain/                    # Core business logic (no external dependencies)
│   ├── data-management/       # Tables, schemas, columns
│   ├── query/                 # Query building, filters, aggregations
│   ├── visualization/         # Charts, chart configurations
│   └── dashboard/             # Dashboards, layouts
├── application/               # Use cases, orchestration
│   ├── services/              # Application services
│   └── ports/                 # Interfaces for infrastructure
├── infrastructure/            # External concerns
│   ├── persistence/           # DuckDB, IndexedDB adapters
│   ├── export/                # Parquet/CSV export
│   └── import/                # CSV/Parquet import
├── presentation/              # React UI layer
│   ├── components/            # Reusable UI components
│   ├── features/              # Feature-specific components
│   ├── hooks/                 # Custom React hooks
│   └── stores/                # Zustand stores
└── shared/                    # Cross-cutting concerns
    ├── types/                 # Shared TypeScript types
    └── utils/                 # Pure utility functions
```

---

## Phases Overview

| Phase | Name | Description |
|-------|------|-------------|
| 1 | [Project Foundation](./phase-1-foundation/README.md) | Project scaffolding, tooling, architecture setup |
| 2 | [Core Domain & DuckDB](./phase-2-core-domain/README.md) | Domain models and DuckDB WASM integration |
| 3 | [Data Import & Schema](./phase-3-data-import/README.md) | CSV import, schema inference, table management |
| 4 | [Persistence & Export](./phase-4-persistence/README.md) | Data persistence, Parquet/CSV export and import |
| 5 | [Schema & Relationships](./phase-5-relationships/README.md) | Foreign keys, relationship management |
| 6 | [Query Builder](./phase-6-query-builder/README.md) | Query engine and visual query builder |
| 7 | [Visualization](./phase-7-visualization/README.md) | ECharts integration, chart components |
| 8 | [Dashboard System](./phase-8-dashboards/README.md) | Dashboard creation and management |
| 9 | [UX Polish](./phase-9-polish/README.md) | Error handling, loading states, final polish |

---

## Success Criteria

The project is considered complete when a user can:

1. Import multiple CSV files into named tables
2. View and edit inferred schemas
3. Define relationships between tables via foreign keys
4. Build queries visually with filters, aggregations, and joins
5. Visualize query results using various chart types
6. Compose multiple charts into dashboards
7. Export the entire database as Parquet and re-import it later
8. All data persists across browser sessions

---

## Success Metrics

Beyond feature completion, track user-centric metrics:

### Activation Metrics
- **Time to first chart**: Target < 5 minutes for new user
- **Import success rate**: Target > 95% of valid CSVs import without error
- **Schema inference accuracy**: Target > 90% correct type detection

### Performance Metrics
- **App load time**: < 3 seconds on 4G connection
- **Import speed**: > 10,000 rows/second
- **Query execution**: < 2 seconds for typical queries
- **Chart render**: < 500ms for standard datasets (1000 points)

### Quality Metrics
- **Error encounter rate**: < 5% of sessions
- **Task completion rate**: > 90% for core flows (import → query → chart)

---

## Dependencies Between Phases

```
Phase 1 (Foundation)
    │
    ▼
Phase 2 (Core Domain & DuckDB)
    │
    ├──────────────────┐
    ▼                  ▼
Phase 3 (Import)    Phase 4 (Persistence)
    │                  │
    └────────┬─────────┘
             ▼
      Phase 5 (Relationships)
             │
             ▼
      Phase 6 (Query Builder)
             │
             ▼
      Phase 7 (Visualization)
             │
             ▼
      Phase 8 (Dashboards)
             │
             ▼
      Phase 9 (Polish)
```

---

## Getting Started

Once Phase 1 is complete, the project can be run with:

```bash
npm install
npm run dev
```

---

## Contributing

Each task in this execution plan is structured as a GitHub issue. When implementing:

1. Create a branch from the corresponding issue
2. Implement according to acceptance criteria
3. Ensure all architectural principles are followed
4. Submit PR referencing the issue
