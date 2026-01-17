# Task 4.3: Parquet Export

## Summary

Implement export of the entire database to a single Parquet file, preserving all tables and metadata.

## Type

`feature`

## Priority

**High** - Primary data portability feature

## Description

Users need to be able to export their entire database for backup, sharing, or use in other tools. Parquet is the ideal format because it's columnar, compressed, self-describing, and natively supported by DuckDB.

### Export Contents

The Parquet export should include:
1. All user-created tables with their data
2. Table metadata (names, descriptions)
3. Column metadata (types, descriptions, display names)
4. Relationships/foreign keys (Phase 5)

### Parquet Structure

Use DuckDB's native Parquet export capability. For multiple tables:
- Option A: Single Parquet file with metadata distinguishing tables
- Option B: Multiple Parquet files in a ZIP archive
- Option C: Use Parquet row groups to separate tables

**Recommended**: Option B (ZIP) for clarity and reliability.

## Acceptance Criteria

- [ ] `ExportService` interface in `src/application/ports/`:
  - `exportToParquet(options?: ExportOptions): Promise<Blob>`
  - `getExportSize(): Promise<number>` - estimate export size
- [ ] `ExportOptions` type:
  - `tables?: TableId[]` (specific tables, default: all)
  - `includeMetadata?: boolean` (default: true)
  - `compression?: 'snappy' | 'gzip' | 'zstd'` (default: snappy)
  - `onProgress?: (progress: ExportProgress) => void`
- [ ] `ExportProgress` type:
  - `phase: 'preparing' | 'exporting' | 'packaging'`
  - `tablesProcessed: number`
  - `totalTables: number`
  - `bytesWritten: number`
- [ ] `DuckDBExportService` implementation:
  - Uses DuckDB's COPY TO PARQUET
  - Creates manifest.json with metadata
  - Packages into ZIP archive
- [ ] Export format (ZIP contents):
  ```
  export.zip
  ├── manifest.json
  ├── tables/
  │   ├── customers.parquet
  │   ├── orders.parquet
  │   └── ...
  └── metadata/
      └── schemas.json
  ```
- [ ] Manifest format:
  ```json
  {
    "version": "1.0",
    "exportedAt": "2024-01-15T10:30:00Z",
    "application": "data-lens",
    "tables": [
      {
        "id": "...",
        "name": "customers",
        "file": "tables/customers.parquet",
        "rowCount": 10423
      }
    ]
  }
  ```
- [ ] Metadata preserved:
  - Table IDs for relationship preservation
  - Column descriptions
  - Display names
  - Foreign key definitions (Phase 5)
- [ ] Download triggered:
  - Blob created from export
  - Browser download dialog
  - Suggested filename: `data-lens-export-{date}.zip`
- [ ] Progress reporting:
  - Shows current table being exported
  - Overall progress percentage
- [ ] Error handling:
  - Graceful handling of large tables
  - Clear error messages
  - Partial export prevention (all or nothing)

## Export Flow

```
User clicks "Export"
        │
        ▼
   Show options dialog
   (tables, compression)
        │
        ▼
   Create export job
        │
        ▼
   For each table:
   ├── Export to Parquet
   └── Report progress
        │
        ▼
   Generate manifest
        │
        ▼
   Create ZIP archive
        │
        ▼
   Trigger download
```

## DuckDB Export Example

```sql
-- Conceptual SQL for exporting a table
COPY customers TO 'customers.parquet' (FORMAT PARQUET, COMPRESSION 'snappy');
```

### DuckDB-WASM Specific Export

**Important**: In WASM, file writes don't go to filesystem directly. Must export to buffer:

```typescript
// Export to Uint8Array buffer
const buffer = await db.copyTableToBuffer(conn, 'customers', {
  format: 'PARQUET',
  compression: 'ZSTD'
});

// Alternative: use SQL with buffer output
const result = await conn.query(`
  COPY (SELECT * FROM customers) TO 'buffer.parquet' (FORMAT PARQUET)
`);
// Then retrieve buffer from DuckDB's virtual filesystem
```

### Compression Recommendations

| Compression | Ratio | Speed | Recommendation |
|-------------|-------|-------|----------------|
| None | 1x | Fastest | Not recommended (large files) |
| Snappy | ~2x | Fast | Good for speed |
| Gzip | ~3x | Medium | For smaller downloads |
| **ZSTD** | ~3.5x | Fast | **Default - best balance** |

### Row Group Configuration

```sql
-- Optimize row groups for analytical workloads
COPY table TO 'file.parquet' (
  FORMAT PARQUET,
  COMPRESSION 'ZSTD',
  ROW_GROUP_SIZE 100000
);
```

## Out of Scope

- Incremental export
- Encrypted export
- Export to cloud storage
- Export scheduling

## Dependencies

- Task 2.4 (DuckDB Integration)
- Task 4.1 (Persistence - for accessing data)

## Labels

`phase-4`, `feature`, `export`, `high-priority`
