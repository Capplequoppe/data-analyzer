# Phase 3: Data Import & Schema Inference

## Overview

This phase implements the CSV import functionality with intelligent schema inference. Users will be able to upload CSV files, have the system automatically detect column types, preview the data, and create tables in the database.

## Goals

- Build a CSV file upload interface
- Implement schema inference that detects data types from CSV content
- Create a preview experience where users can review and adjust inferred schemas
- Enable table creation from imported CSV files
- Support appending data to existing tables

## Context

Data import is the entry point for all user data. The quality of this experience significantly impacts user satisfaction. Schema inference should be intelligent enough to minimize manual adjustments while giving users full control when needed.

### Import Flow

```
Select File → Parse Sample → Infer Schema → Preview & Adjust → Import
```

## Prerequisites

- Phase 2 completed (domain entities and DuckDB integration)
- Understanding of CSV parsing edge cases

## Tasks

| Task | Title | Priority |
|------|-------|----------|
| [3.1](./task-3.1-csv-parser-service.md) | CSV Parser Service | Critical |
| [3.2](./task-3.2-schema-inference-engine.md) | Schema Inference Engine | Critical |
| [3.3](./task-3.3-import-application-service.md) | Import Application Service | High |
| [3.4](./task-3.4-file-upload-component.md) | File Upload Component | High |
| [3.5](./task-3.5-schema-preview-component.md) | Schema Preview & Editor Component | High |
| [3.6](./task-3.6-import-wizard.md) | Import Wizard Integration | High |
| [3.7](./task-3.7-append-to-table.md) | Append Data to Existing Table | Medium |

## Completion Criteria

Phase 3 is complete when:

- [ ] User can select a CSV file from their computer
- [ ] System parses CSV and displays preview of first N rows
- [ ] System infers appropriate data types for each column
- [ ] User can review and modify column types before import
- [ ] User can specify a table name (with validation)
- [ ] Import creates a new table with the data
- [ ] User can append data from additional CSV to existing tables
- [ ] Progress indicator shows during large file imports
- [ ] Errors are displayed clearly (invalid CSV, parse errors, etc.)
- [ ] Table management page lists all imported tables

## Schema Inference Strategy

### Type Detection Priority

When analyzing column values, types should be detected in this order:
1. **Empty/Null**: Doesn't affect type inference
2. **Boolean**: "true", "false", "yes", "no", "1", "0"
3. **Integer**: Whole numbers without decimal points
4. **Decimal**: Numbers with decimal points
5. **Date**: ISO dates (YYYY-MM-DD)
6. **Timestamp**: ISO timestamps (YYYY-MM-DDTHH:mm:ss)
7. **Text**: Fallback for anything else

### Inference Algorithm

```
For each column:
  1. Sample N rows (configurable, default 1000)
  2. For each value, determine possible types
  3. Find the most specific type that fits ALL non-null values
  4. If conflict, fall back to TEXT
```

### Edge Cases

- Empty columns → TEXT (with warning)
- Mixed numeric formats → DECIMAL (wider type)
- Date vs Timestamp ambiguity → Timestamp (more information)
- All nulls → TEXT (user can change)

## Architecture Decisions

### Why Not Use DuckDB's CSV Reader Directly?

DuckDB has excellent CSV parsing capabilities, but:
1. We need a preview step before committing to a table
2. We want domain-level control over type inference
3. User needs to see and adjust schema before import
4. We need to handle the "new table vs append" decision

We may use DuckDB's CSV reader for the actual import after the user confirms the schema.

### Chunked Processing

Large files should be processed in chunks to:
- Avoid memory issues
- Show progress to user
- Allow cancellation

## Notes for Implementers

- CSV parsing has many edge cases (quoted values, newlines in fields, different delimiters)
- Consider using a battle-tested CSV library (e.g., Papa Parse)
- Schema inference should be fast—sample, don't scan entire file
- Remember that the user might import many files to the same table over time
