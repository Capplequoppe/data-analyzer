# Task 3.1: CSV Parser Service

## Summary

Implement a CSV parsing service that handles file reading, parsing, and provides structured data for schema inference and import.

## Type

`infrastructure`

## Priority

**Critical** - Foundation for all data import functionality

## Description

Create a service that parses CSV files and returns structured data. The service should handle common CSV variations (different delimiters, quoted fields, escaped characters) and provide streaming/chunked access for large files.

### Requirements

1. Parse CSV content from File objects or strings
2. Detect/configure delimiter (comma, semicolon, tab)
3. Handle quoted fields and escaped characters
4. Support header row detection
5. Provide streaming/chunked parsing for large files
6. Report parsing errors with line numbers

### Library Recommendation

Consider using **Papa Parse** - a battle-tested CSV parsing library that handles edge cases and supports streaming. It works well in browsers and handles most CSV variations.

### Web Worker for Non-Blocking Parsing

**Critical for UX**: Large file parsing must not block the main thread. Parsing should run in a Web Worker to keep the UI responsive.

```typescript
// src/infrastructure/workers/csvParserWorker.ts
// Use Vite's Web Worker import:
// const worker = new Worker(new URL('./csvParserWorker.ts', import.meta.url), { type: 'module' });
```

Papa Parse has built-in Web Worker support when you pass `worker: true` in options.

### Alternative: DuckDB's Native CSV Reader

For schema inference validation, consider using DuckDB's `read_csv_auto` as a secondary option:

```sql
-- DuckDB can infer schema without loading all data
SELECT * FROM read_csv_auto('data.csv', sample_size=1000, auto_detect=true)
LIMIT 0;

-- Get inferred schema directly
DESCRIBE SELECT * FROM read_csv_auto('data.csv');
```

This ensures DuckDB-compatible type inference and can be faster for large files already registered in DuckDB. Use Papa Parse for preview/editing, DuckDB for final import.

### Memory Management for Large Files

```typescript
const IMPORT_CHUNK_SIZE = 10000; // rows per INSERT batch
const MEMORY_CHECK_INTERVAL = 50000; // Check memory every N rows

async function importWithMemoryCheck(rows: AsyncIterable<Row>) {
  let buffer = [];
  let totalRows = 0;

  for await (const row of rows) {
    buffer.push(row);
    totalRows++;

    if (buffer.length >= IMPORT_CHUNK_SIZE) {
      await insertBatch(buffer);
      buffer = [];

      if (totalRows % MEMORY_CHECK_INTERVAL === 0) {
        await checkAndManageMemory();
      }
    }
  }

  if (buffer.length > 0) {
    await insertBatch(buffer);
  }
}
```

## Acceptance Criteria

- [ ] File size limits and validation:
  - **Hard limit: 50MB** - files exceeding this are rejected
  - Clear error message: "File too large. Maximum size is 50MB."
  - Progress indicator for files > 5MB
  - For files > 10MB, show estimated processing time
  - Sampling strategy for 1M+ row files (use first 1000 rows for preview)
- [ ] `CsvParserService` interface exists in `src/application/ports/`
  - `parse(file: File, options?: ParseOptions): Promise<ParseResult>`
  - `parseString(content: string, options?: ParseOptions): ParseResult`
  - `parseStream(file: File, options?: StreamParseOptions): AsyncIterable<ParsedRow>`
  - `detectDelimiter(sample: string): string`
- [ ] `ParseOptions` type defined:
  - `delimiter?: string` (default: auto-detect)
  - `hasHeader?: boolean` (default: true)
  - `skipEmptyLines?: boolean` (default: true)
  - `maxRows?: number` (for sampling/preview)
  - `encoding?: string` (default: UTF-8)
- [ ] `ParseResult` type defined:
  - `headers: string[]`
  - `rows: Record<string, string>[]` (string values, type inference is separate)
  - `totalRows: number`
  - `errors: ParseError[]`
- [ ] `ParseError` type defined:
  - `row: number`
  - `message: string`
  - `type: 'delimiter' | 'quote' | 'encoding' | 'other'`
- [ ] `PapaParseCsvParser` implementation in `src/infrastructure/import/`
  - Wraps Papa Parse library
  - Implements the interface
  - Handles File reading via FileReader API
- [ ] Delimiter auto-detection works for: comma, semicolon, tab, pipe
- [ ] Header detection:
  - First row is treated as header by default
  - Generated headers (Column1, Column2...) if no header
- [ ] Large file handling:
  - `parseStream` yields rows in chunks
  - Memory usage stays bounded
  - Progress can be tracked (bytes processed)
- [ ] Web Worker implementation:
  - Parsing runs in Web Worker to not block main thread
  - Use Papa Parse's `worker: true` option
  - Main thread receives progress updates via messages
  - Cancellation support for long-running parses
- [ ] Unit tests cover:
  - Basic CSV parsing
  - Different delimiters
  - Quoted fields with embedded delimiters
  - Escaped quotes
  - Empty fields
  - Files with errors
  - Large file streaming
- [ ] Files exported from Excel/Google Sheets parse correctly

## Interface Design

```typescript
// Conceptual interfaces
interface CsvParserService {
  parse(file: File, options?: ParseOptions): Promise<ParseResult>
  parseString(content: string, options?: ParseOptions): ParseResult
  parseStream(file: File, options?: StreamParseOptions): AsyncIterable<ParsedRow>
  detectDelimiter(sample: string): string
}

interface StreamParseOptions extends ParseOptions {
  chunkSize?: number
  onProgress?: (progress: { bytes: number; totalBytes: number }) => void
}
```

## Edge Cases to Handle

| Scenario | Expected Behavior |
|----------|-------------------|
| Empty file | Return empty result with warning |
| Header only | Return headers, empty rows |
| Inconsistent columns | Use max column count, fill missing with empty |
| BOM character | Strip UTF-8 BOM if present |
| Windows line endings | Handle CRLF correctly |
| Embedded newlines | Keep within quoted field |
| Double quotes in field | Handle escaped quotes ("") |

## Out of Scope

- Type inference (Task 3.2)
- Import to database (Task 3.3)
- Multiple file formats (Excel, JSON) - future enhancement

## Dependencies

- Task 1.2 (Folder Structure)

## Labels

`phase-3`, `infrastructure`, `import`, `critical`
