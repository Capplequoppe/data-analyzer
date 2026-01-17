# Task 4.5: Database Import (Restore)

## Summary

Implement import of previously exported database files (Parquet ZIP or CSV ZIP) to restore the complete database state.

## Type

`feature`

## Priority

**High** - Essential companion to export functionality

## Description

Users need to restore their database from exported files. This is the inverse of the export operations - reading the exported format and recreating all tables with their data and metadata.

### Import Scenarios

1. **Fresh restore**: Empty database, import creates everything
2. **Merge**: Existing data, import adds/replaces tables
3. **Selective**: Choose which tables to import

### Conflict Handling

When importing to a non-empty database:
- Tables with same name: Ask user (replace/skip/rename)
- Relationships: Recreate if referenced tables exist

## Acceptance Criteria

- [ ] `ImportDatabaseService` in `src/application/services/`:
  - `analyzeImport(file: File): Promise<ImportAnalysis>`
  - `executeImport(file: File, options: RestoreOptions): Promise<RestoreResult>`
- [ ] `ImportAnalysis` type:
  - `format: 'parquet-zip' | 'csv-zip' | 'unknown'`
  - `tables: ImportTableInfo[]`
  - `exportedAt: Date`
  - `version: string`
  - `conflicts: TableConflict[]`
- [ ] `ImportTableInfo` type:
  - `name: string`
  - `columns: Column[]`
  - `rowCount: number`
  - `existsInDatabase: boolean`
- [ ] `TableConflict` type:
  - `tableName: string`
  - `existingRowCount: number`
  - `importRowCount: number`
  - `resolution: 'replace' | 'skip' | 'rename' | null`
- [ ] `RestoreOptions` type:
  - `tables?: string[]` (specific tables, default: all)
  - `conflictResolution: 'ask' | 'replace' | 'skip'`
  - `onProgress?: (progress: RestoreProgress) => void`
  - `onConflict?: (conflict: TableConflict) => Promise<ConflictResolution>`
- [ ] `RestoreResult` type:
  - `success: boolean`
  - `tablesRestored: number`
  - `tablesSkipped: number`
  - `rowsImported: number`
  - `errors: string[]`
  - `duration: number`
- [ ] Parquet import:
  - Read manifest.json from ZIP
  - Load each .parquet file
  - Create tables with correct schemas
  - Restore metadata (descriptions, display names)
- [ ] CSV import:
  - Read manifest.json and schemas.json from ZIP
  - Parse each .csv file
  - Create tables with schemas from schemas.json
  - Handle type conversion from text
- [ ] Conflict handling:
  - Detect existing tables with same names
  - Present options to user
  - Implement replace (drop + create)
  - Implement skip (don't import)
  - Implement rename (import as table_imported)
- [ ] Progress reporting:
  - Current phase (analyzing, importing)
  - Current table
  - Rows processed
  - Overall percentage
- [ ] Error handling:
  - Invalid file format detection
  - Corrupted data handling
  - Partial import rollback (if possible)
- [ ] Unit/integration tests verify:
  - Round-trip: export → import preserves data
  - Conflict detection works
  - Progress callbacks fire correctly

## Import Flow

```
User selects file
        │
        ▼
   analyzeImport()
        │
        ├── Read manifest
        ├── List tables
        └── Detect conflicts
        │
        ▼
   Show analysis UI
   (tables, conflicts, options)
        │
        ▼
   User confirms
        │
        ▼
   executeImport()
        │
        ├── For each table:
        │   ├── Handle conflict (if any)
        │   ├── Create table
        │   ├── Load data
        │   └── Report progress
        │
        └── Restore relationships (Phase 5)
        │
        ▼
   Show results
```

## Conflict Resolution UI

```
┌─────────────────────────────────────────────────────────────────┐
│ Table Conflict: "customers"                                     │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  A table named "customers" already exists.                      │
│                                                                 │
│  Current: 5,423 rows, modified 2 hours ago                      │
│  Import:  8,124 rows, exported Jan 15, 2024                     │
│                                                                 │
│  What would you like to do?                                     │
│                                                                 │
│  ○ Replace existing table with imported data                    │
│  ○ Skip this table (keep existing)                              │
│  ○ Import as "customers_imported"                               │
│                                                                 │
│  ☐ Apply to all conflicts                                       │
│                                                                 │
│                              [Cancel]  [Continue]               │
└─────────────────────────────────────────────────────────────────┘
```

## Out of Scope

- Selective column import
- Data transformation during import
- Merge rows (append to existing)
- Import from URL

## Dependencies

- Task 4.3 (Parquet Export - format compatibility)
- Task 4.4 (CSV Export - format compatibility)

## Labels

`phase-4`, `feature`, `import`, `high-priority`
