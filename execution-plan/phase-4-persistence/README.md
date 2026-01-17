# Phase 4: Data Persistence & Export

## Overview

This phase implements data persistence across browser sessions and the ability to export/import the entire database as Parquet or CSV files. This enables users to save their work and restore it later without re-importing all their CSV files.

## Goals

- Persist DuckDB data to browser storage (IndexedDB/OPFS)
- Implement full database export to Parquet format
- Implement full database export to CSV (multiple files)
- Implement database restore from exported files
- Auto-save functionality for seamless persistence

## Context

Browser-based applications lose all in-memory data on page refresh. For a data analysis tool, this would be a terrible user experience. This phase ensures that all imported data, table definitions, and metadata survive browser restarts.

### Persistence Options

| Option | Pros | Cons |
|--------|------|------|
| **IndexedDB** | Widely supported, no special APIs | Complex API, blob storage |
| **OPFS (Origin Private File System)** | File-like, DuckDB native support | Newer API, not all browsers |
| **LocalStorage** | Simple | 5MB limit, strings only |

**Recommended**: OPFS for DuckDB data (native support), IndexedDB as fallback.

## Prerequisites

- Phase 2 completed (DuckDB integration)
- Phase 3 completed (data import working)

## Tasks

| Task | Title | Priority |
|------|-------|----------|
| [4.1](./task-4.1-opfs-persistence.md) | OPFS Persistence Setup | Critical |
| [4.2](./task-4.2-auto-save.md) | Auto-Save Functionality | High |
| [4.3](./task-4.3-parquet-export.md) | Parquet Export | High |
| [4.4](./task-4.4-csv-export.md) | CSV Export | Medium |
| [4.5](./task-4.5-database-import.md) | Database Import (Restore) | High |
| [4.6](./task-4.6-export-import-ui.md) | Export/Import UI | High |

## Completion Criteria

Phase 4 is complete when:

- [ ] Data persists across browser sessions automatically
- [ ] User can export entire database as single Parquet file
- [ ] User can export entire database as ZIP of CSV files
- [ ] User can import previously exported Parquet to restore data
- [ ] User can import previously exported CSV ZIP to restore data
- [ ] Export includes table metadata (schemas, names)
- [ ] Import restores tables with correct schemas
- [ ] Progress indication for export/import operations
- [ ] Error handling for storage quota exceeded

## Architecture

### Persistence Flow

```
User Action (import, modify)
         │
         ▼
    DuckDB WASM
         │
         ▼
    OPFS Storage ◄──── Browser persists across sessions
         │
         ▼
    On page load: Restore from OPFS
```

### Export/Import Flow

```
Export:
┌─────────┐    ┌─────────┐    ┌─────────┐
│ DuckDB  │───▶│ Parquet │───▶│Download │
│  Data   │    │  File   │    │  File   │
└─────────┘    └─────────┘    └─────────┘

Import:
┌─────────┐    ┌─────────┐    ┌─────────┐
│ Upload  │───▶│  Parse  │───▶│ DuckDB  │
│  File   │    │ Parquet │    │  Data   │
└─────────┘    └─────────┘    └─────────┘
```

## Parquet Format Benefits

Parquet is ideal for this use case:
- **Columnar**: Efficient for analytical data
- **Compressed**: Smaller file sizes
- **Schema-preserving**: Types are embedded
- **DuckDB native**: Direct read/write support
- **Portable**: Can be used in other tools (Python, Spark)

## File Format Specification

### Parquet Export

Single Parquet file containing:
- One row group per table
- Metadata in file footer:
  - Table names
  - Column configurations
  - Foreign key relationships (Phase 5)

### CSV Export (ZIP)

ZIP file containing:
- `manifest.json` - metadata file with schemas
- `{tableName}.csv` - one CSV per table
- Preserves all table/column metadata

## Notes for Implementers

- OPFS requires secure context (HTTPS or localhost)
- Check browser support before using OPFS
- Implement IndexedDB fallback for older browsers
- Handle storage quota errors gracefully
- Large exports should show progress
- Consider chunked exports for very large databases
