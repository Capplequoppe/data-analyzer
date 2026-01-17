# Task 3.3: Import Application Service

## Summary

Create an application service that orchestrates the data import workflow, coordinating between parsing, inference, and persistence.

## Type

`application`

## Priority

**High** - Orchestrates the import use case

## Description

The Import Application Service is the main entry point for the import use case. It coordinates the CSV parser, schema inference engine, and repositories to provide a clean API for the presentation layer.

### Responsibilities

1. Orchestrate the import workflow
2. Validate import requests
3. Coordinate domain services and repositories
4. Handle transactions and error recovery
5. Report progress for long-running imports

### Import Workflow

```
1. Parse CSV file (sample for preview)
2. Infer schema from sample
3. User reviews/modifies schema
4. Create table with final schema
5. Import all data rows
6. Report success/failure
```

## Acceptance Criteria

- [ ] `ImportService` exists in `src/application/services/`
- [ ] `previewImport(file: File, options?: PreviewOptions): Promise<ImportPreview>`
  - Parses sample of file
  - Runs schema inference
  - Returns preview data for UI
- [ ] `executeImport(request: ImportRequest): Promise<ImportResult>`
  - Creates table with specified schema
  - Imports all data from file
  - Reports progress via callback
  - Returns success/failure result
- [ ] `PreviewOptions` type:
  - `sampleSize?: number` (rows to sample)
  - `delimiter?: string` (override auto-detect)
- [ ] `ImportPreview` type:
  - `fileName: string`
  - `fileSize: number`
  - `estimatedRows: number`
  - `inferredSchema: InferredSchema`
  - `sampleData: Record<string, unknown>[]`
  - `warnings: string[]`
- [ ] `ImportRequest` type:
  - `file: File`
  - `tableName: string`
  - `columns: ColumnDefinition[]` (user-confirmed schema)
  - `options?: ImportOptions`
- [ ] `ImportOptions` type:
  - `delimiter?: string`
  - `onProgress?: (progress: ImportProgress) => void`
  - `batchSize?: number` (rows per insert batch)
- [ ] `ImportProgress` type:
  - `phase: 'parsing' | 'inserting'`
  - `rowsProcessed: number`
  - `totalRows: number`
  - `percentage: number`
- [ ] `ImportResult` type:
  - `success: boolean`
  - `tableId: TableId`
  - `rowsImported: number`
  - `errors: ImportError[]`
  - `warnings: string[]`
  - `duration: number` (milliseconds)
- [ ] Validation:
  - Table name uniqueness checked
  - Column names validated
  - At least one column required
- [ ] Error handling:
  - Parse errors collected and reported
  - Individual row errors don't fail entire import
  - Threshold for acceptable errors (configurable)
- [ ] Progress reporting:
  - Callback invoked periodically during import
  - Percentage calculated accurately
- [ ] Unit tests cover:
  - Successful import flow
  - Validation failures
  - Error threshold behavior
  - Progress callback invocation

## Service Design

```typescript
// Conceptual service design
class ImportService {
  constructor(
    private csvParser: CsvParserService,
    private schemaInference: SchemaInferenceEngine,
    private tableRepository: TableRepository,
    private tableDataRepository: TableDataRepository
  )

  async previewImport(file: File, options?: PreviewOptions): Promise<ImportPreview>

  async executeImport(request: ImportRequest): Promise<ImportResult>
}
```

## Import Execution Flow

```
executeImport(request)
    │
    ├─► Validate table name (unique)
    │
    ├─► Create Table entity
    │
    ├─► Save Table (creates DuckDB table)
    │
    ├─► Parse full CSV file (streaming)
    │   │
    │   └─► For each batch:
    │       ├─► Convert types
    │       ├─► Insert rows
    │       └─► Report progress
    │
    └─► Return result
```

## Error Handling Strategy

| Error Type | Behavior |
|------------|----------|
| Table name exists | Fail immediately |
| Invalid column config | Fail immediately |
| Parse error | Log, skip row, continue |
| Type conversion error | Log, insert null, continue |
| Database error | Fail, rollback if possible |

## Out of Scope

- UI components (Tasks 3.4-3.6)
- Append to existing table (Task 3.7)
- Multiple file import

## Dependencies

- Task 3.1 (CSV Parser Service)
- Task 3.2 (Schema Inference Engine)
- Task 2.5 (Repository Interfaces)
- Task 2.6 (DuckDB Repository)

## Labels

`phase-3`, `application`, `import`, `high-priority`
