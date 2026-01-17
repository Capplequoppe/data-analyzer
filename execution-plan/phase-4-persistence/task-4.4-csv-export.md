# Task 4.4: CSV Export

## Summary

Implement export of the database to CSV format as a ZIP file containing individual CSV files per table.

## Type

`feature`

## Priority

**Medium** - Alternative export format for compatibility

## Description

While Parquet is the preferred format, CSV export provides maximum compatibility with other tools (Excel, Google Sheets, legacy systems). Each table is exported as a separate CSV file, packaged in a ZIP archive with metadata.

### Why CSV Export?

- Universal compatibility
- Human-readable
- Easy to inspect and edit
- Works with any spreadsheet software
- Useful for sharing with non-technical users

### Trade-offs vs Parquet

| Aspect | CSV | Parquet |
|--------|-----|---------|
| Compatibility | Universal | Analytics tools |
| File size | Larger | Smaller (compressed) |
| Type preservation | Lost (all text) | Preserved |
| Schema | External (manifest) | Embedded |
| Read performance | Slower | Faster |

## Acceptance Criteria

- [ ] `ExportService` extended with CSV support:
  - `exportToCsv(options?: CsvExportOptions): Promise<Blob>`
- [ ] `CsvExportOptions` type:
  - `tables?: TableId[]` (specific tables, default: all)
  - `includeMetadata?: boolean` (default: true)
  - `delimiter?: string` (default: ',')
  - `includeHeader?: boolean` (default: true)
  - `dateFormat?: string` (default: ISO 8601)
  - `onProgress?: (progress: ExportProgress) => void`
- [ ] Export format (ZIP contents):
  ```
  export.zip
  ├── manifest.json
  ├── schemas.json
  └── data/
      ├── customers.csv
      ├── orders.csv
      └── ...
  ```
- [ ] CSV formatting:
  - Header row with column names
  - Proper escaping of special characters
  - Consistent date/time formatting
  - Null values as empty strings
  - UTF-8 encoding with BOM (for Excel compatibility)
- [ ] Schema file (schemas.json):
  ```json
  {
    "tables": {
      "customers": {
        "columns": [
          { "name": "customerId", "type": "TEXT" },
          { "name": "mrr", "type": "DECIMAL" }
        ]
      }
    }
  }
  ```
- [ ] Progress reporting:
  - Current table being exported
  - Rows exported count
  - Overall percentage
- [ ] Large table handling:
  - Stream rows to avoid memory issues
  - Progress updates during export
- [ ] Download triggered with suggested filename

## Export Flow

```
User clicks "Export as CSV"
        │
        ▼
   Show options dialog
        │
        ▼
   For each table:
   ├── Query all rows
   ├── Format as CSV
   ├── Add to ZIP
   └── Report progress
        │
        ▼
   Generate manifest & schema
        │
        ▼
   Finalize ZIP
        │
        ▼
   Trigger download
```

## CSV Special Character Handling

| Character | Handling |
|-----------|----------|
| Comma | Wrap field in quotes |
| Quote | Escape as double quote ("") |
| Newline | Wrap field in quotes |
| Tab | Keep as-is (unless tab delimiter) |

## Type Formatting

| Type | Format |
|------|--------|
| TEXT | As-is |
| INTEGER | No decimal, no thousand separator |
| DECIMAL | Standard decimal notation |
| BOOLEAN | "true" / "false" |
| DATE | YYYY-MM-DD |
| TIMESTAMP | YYYY-MM-DDTHH:mm:ss.sssZ |

## Out of Scope

- Single table CSV download (can add later)
- Custom column selection
- Data transformation during export
- Excel native format (.xlsx)

## Dependencies

- Task 4.3 (Parquet Export - shared infrastructure)

## Labels

`phase-4`, `feature`, `export`, `medium-priority`
