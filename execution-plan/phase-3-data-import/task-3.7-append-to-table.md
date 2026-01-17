# Task 3.7: Append Data to Existing Table

## Summary

Extend the import functionality to support appending data from new CSV files to existing tables.

## Type

`feature`

## Priority

**Medium** - Important for ongoing data management

## Description

Users will frequently want to add more data to existing tables (e.g., monthly reports added to a historical table). This task extends the import system to support appending data while validating schema compatibility.

### Use Cases

1. Monthly sales data added to annual table
2. Additional customer records imported
3. Supplemental data files merged into existing dataset

### Challenges

- Schema compatibility checking
- Type coercion when schemas differ slightly
- Handling new columns in source data
- Handling missing columns in source data

## Acceptance Criteria

- [ ] Import wizard supports "append to existing table" option
- [ ] Table selection:
  - Dropdown to select existing table
  - Shows table name, column count, row count
  - Search/filter for tables by name
- [ ] Schema compatibility check:
  - Compare source columns with target table
  - Identify matching columns (by name, case-insensitive)
  - Identify source columns not in target (extra)
  - Identify target columns not in source (missing)
- [ ] Compatibility report UI:
  - Show matched columns with type comparison
  - Highlight type mismatches
  - Show extra columns (will be ignored)
  - Show missing columns (will be null)
- [ ] Type compatibility rules:
  - Exact match: Always OK
  - TEXT target accepts any source type
  - DECIMAL target accepts INTEGER source
  - TIMESTAMP target accepts DATE source
  - Other mismatches: Warning, attempt coercion
- [ ] Append options:
  - Strict mode: Fail if any mismatch
  - Lenient mode: Coerce where possible, null for missing
- [ ] Column mapping (optional):
  - Manual mapping when names differ
  - Source column → Target column
  - Preview mapped data
- [ ] Import execution:
  - Same progress reporting as new table import
  - Errors don't affect existing data
  - Row count updated after append
- [ ] Application service updates:
  - `appendToTable(request: AppendRequest): Promise<ImportResult>`
  - Validates schema compatibility
  - Performs type coercion
  - Inserts mapped data
- [ ] Unit tests cover:
  - Schema compatibility detection
  - Type coercion cases
  - Missing/extra column handling

## Schema Compatibility Display

```
┌─────────────────────────────────────────────────────────────────┐
│ Appending to: customers (8,234 rows)                            │
├─────────────────────────────────────────────────────────────────┤
│ Column Mapping                                                  │
├─────────────────────────────────────────────────────────────────┤
│ Source Column    │ Target Column    │ Status                    │
├──────────────────┼──────────────────┼───────────────────────────┤
│ customer_id      │ customerId       │ ✓ Matched (TEXT → TEXT)   │
│ monthly_revenue  │ mrr              │ ⚠️ Name differs (mapped)   │
│ country          │ country          │ ✓ Matched                 │
│ signup_date      │ createdAt        │ ⚠️ Type: DATE → TIMESTAMP │
│ internal_code    │ (none)           │ ⓘ Will be ignored         │
│ (none)           │ accountManager   │ ⓘ Will be NULL            │
└──────────────────┴──────────────────┴───────────────────────────┘
```

## Append Request Type

```typescript
// Conceptual type
interface AppendRequest {
  file: File
  targetTableId: TableId
  columnMapping: Map<string, string>  // sourceCol → targetCol
  options: AppendOptions
}

interface AppendOptions {
  mode: 'strict' | 'lenient'
  onProgress?: (progress: ImportProgress) => void
}
```

## Workflow

```
Select "Append to Table"
    │
    ▼
Choose Target Table
    │
    ▼
Upload CSV File
    │
    ▼
View Compatibility Report
    │
    ├─► If incompatible: Show errors, block proceed
    │
    ├─► If warnings: Show warnings, allow proceed
    │
    └─► If compatible: Proceed
    │
    ▼
(Optional) Adjust Column Mapping
    │
    ▼
Execute Append
    │
    ▼
Show Results
```

## Out of Scope

- Deduplication during append
- Upsert (update existing + insert new)
- Schema migration (adding columns to target)

## Dependencies

- Task 3.3 (Import Application Service)
- Task 3.6 (Import Wizard)

## Labels

`phase-3`, `feature`, `import`, `medium-priority`
