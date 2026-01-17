# Phase 5: Schema Management & Relationships

## Overview

This phase implements schema management features and the ability to define relationships (foreign keys) between tables. Relationships enable cross-table queries and are essential for meaningful data analysis.

## Goals

- Create UI for viewing and editing table schemas
- Implement foreign key relationship definitions
- Build relationship visualization (schema diagram)
- Enable relationship-aware operations throughout the application

## Context

In real-world data analysis, data is rarely contained in a single table. Sales data might reference customer IDs, order data might reference product IDs, etc. Defining these relationships allows users to:

1. Build queries that span multiple tables (JOINs)
2. Understand data structure visually
3. Maintain data integrity awareness
4. Create more powerful visualizations

### Relationship Example

```
┌─────────────┐         ┌─────────────────────┐
│  customers  │         │  customerActivities │
├─────────────┤         ├─────────────────────┤
│ customerId  │◄───────┐│ activityId          │
│ name        │        ││ customerId          │────┘
│ mrr         │        ││ activityType        │
│ country     │        ││ score               │
└─────────────┘        │└─────────────────────┘
                       │
                       └── One-to-Many Relationship
```

## Prerequisites

- Phase 2 completed (domain entities)
- Phase 3 completed (data import)

## Tasks

| Task | Title | Priority |
|------|-------|----------|
| [5.1](./task-5.1-relationship-domain.md) | Relationship Domain Model | Critical |
| [5.2](./task-5.2-relationship-repository.md) | Relationship Repository | High |
| [5.3](./task-5.3-table-detail-view.md) | Table Detail View | High |
| [5.4](./task-5.4-schema-editor.md) | Schema Editor Component | High |
| [5.5](./task-5.5-relationship-editor.md) | Relationship Editor | High |
| [5.6](./task-5.6-schema-diagram.md) | Schema Diagram Visualization | Medium |

## Completion Criteria

Phase 5 is complete when:

- [ ] Users can view table details (columns, types, row count)
- [ ] Users can edit column properties (display name, description)
- [ ] Users can change column types (with data conversion)
- [ ] Users can define foreign key relationships between tables
- [ ] Relationships are validated (referenced columns must exist)
- [ ] Relationships are persisted and restored
- [ ] Schema diagram visualizes tables and relationships
- [ ] Relationships are available for query builder (Phase 6)

## Domain Model

### Relationship Entity

```
Relationship (Entity)
├── id: RelationshipId
├── name: string (optional, descriptive name)
├── sourceTableId: TableId
├── sourceColumnName: string
├── targetTableId: TableId
├── targetColumnName: string
├── type: RelationshipType (ONE_TO_ONE, ONE_TO_MANY, MANY_TO_MANY)
└── createdAt: Date
```

### Relationship Types

| Type | Description | Example |
|------|-------------|---------|
| ONE_TO_ONE | Each source row matches at most one target row | user → userProfile |
| ONE_TO_MANY | Each source row can match many target rows | customer → orders |
| MANY_TO_MANY | Complex relationship (usually via junction table) | students ↔ courses |

For MVP, focus on ONE_TO_ONE and ONE_TO_MANY.

## Architecture Decisions

### Why Not Use Database Foreign Keys?

DuckDB supports foreign keys, but we define relationships at the application level because:
1. User imports CSVs that may have inconsistent data
2. Enforcing FK constraints could block imports
3. We want flexibility (soft relationships)
4. Relationships are for query assistance, not data integrity

### Relationship Discovery

Future enhancement: Automatic relationship suggestion based on:
- Column name matching (customerId ↔ customerId)
- Data type compatibility
- Value overlap analysis

## Notes for Implementers

- Relationships are metadata, not database constraints
- Validate referenced tables/columns exist
- Handle gracefully if referenced table is deleted
- Relationship info should be available in query builder
- Consider bidirectional navigation (customer → orders, order → customer)
