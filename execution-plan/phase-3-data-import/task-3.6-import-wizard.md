# Task 3.6: Import Wizard Integration

## Summary

Create a multi-step wizard that guides users through the complete CSV import process from file selection to confirmation.

## Type

`ui`

## Priority

**High** - Main user flow for data import

## Description

The import wizard combines the file upload, schema preview, and import execution components into a cohesive multi-step flow. It guides users through each step, maintains state across steps, and provides clear progress indication.

### Wizard Steps

1. **Select File**: Upload CSV file
2. **Configure Schema**: Review and modify inferred schema
3. **Import**: Execute import with progress
4. **Complete**: Show results and next actions

## Acceptance Criteria

- [ ] `ImportWizard` component exists in `src/presentation/features/data-management/`
- [ ] Step indicator shows current step and overall progress
- [ ] Step 1 - File Selection:
  - FileUpload component for CSV selection
  - "Next" button enabled only when file selected
  - Shows file info (name, size) after selection
- [ ] Step 2 - Schema Configuration:
  - SchemaPreview component with inferred schema
  - Table name input
  - "Back" to return to file selection
  - "Import" button to proceed
  - Validation prevents proceeding with errors
- [ ] Step 3 - Import Progress:
  - Progress bar showing import status
  - Rows processed / total rows
  - Elapsed time
  - Cancel button (if feasible)
  - No navigation during import
- [ ] Step 4 - Completion:
  - Success message with summary
  - Rows imported count
  - Any warnings or errors
  - Action buttons:
    - "View Table" - navigate to table view
    - "Import Another" - reset wizard
    - "Done" - close/navigate away
- [ ] State management:
  - Wizard state persists across steps
  - Can go back without losing configuration
  - State cleared on completion or cancel
- [ ] Error handling:
  - Network/parsing errors shown inline
  - Option to retry or go back
  - Errors don't crash the wizard
- [ ] Dialog or page:
  - Can be used as a modal dialog
  - Can be used as a full page
  - Responsive layout
- [ ] Keyboard navigation:
  - Tab through interactive elements
  - Enter to proceed (when valid)
  - Escape to cancel (with confirmation)
- [ ] Power user shortcuts:
  - "Quick Import" option to skip schema review (accept defaults)
  - Remember user's preference for auto-accepting defaults
- [ ] Import configuration:
  - Option to save import settings as template
  - Reuse saved templates for similar files
  - Template stores: column mappings, types, table name pattern
- [ ] Rollback on failure:
  - If import fails mid-way, rollback partial changes
  - Database state should not be corrupted by failed import
  - Clear error message explaining what happened
- [ ] Time estimation:
  - For files >1MB, show estimated import time
  - Update estimate as import progresses
  - Based on rows processed per second

## Wizard Flow

```
┌─────────────────────────────────────────────────────────────────┐
│ Import Data                                              [✕]    │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   ● Select File   ○ Configure   ○ Import   ○ Complete          │
│   ─────────────────────────────────────────────────────         │
│                                                                 │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │                                                         │   │
│   │                  [Step Content Area]                    │   │
│   │                                                         │   │
│   │                                                         │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                              [Cancel]  [Back]  [Next/Import]    │
└─────────────────────────────────────────────────────────────────┘
```

## Step States

| Step | State | Actions |
|------|-------|---------|
| 1. Select File | Not started | Select file |
| 1. Select File | File selected | Next |
| 2. Configure | Schema loaded | Back, Import |
| 2. Configure | Has errors | Back (Import disabled) |
| 3. Import | In progress | Cancel (if supported) |
| 3. Import | Failed | Back, Retry |
| 4. Complete | Success | View Table, Import Another, Done |
| 4. Complete | Partial (with errors) | View Table, Import Another |

## Completion Summary

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│                        ✓ Import Complete                        │
│                                                                 │
│     Table "customers" created successfully                      │
│                                                                 │
│     ├── 10,423 rows imported                                    │
│     ├── 12 rows skipped (errors)                                │
│     └── Duration: 3.2 seconds                                   │
│                                                                 │
│     ⚠️ 12 rows had parsing errors (view details)                │
│                                                                 │
│     [View Table]    [Import Another]    [Done]                  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## State Shape

```typescript
// Conceptual state structure
interface ImportWizardState {
  currentStep: 1 | 2 | 3 | 4
  file: File | null
  preview: ImportPreview | null
  editedSchema: EditedSchema | null
  tableName: string
  importProgress: ImportProgress | null
  importResult: ImportResult | null
  error: string | null
}
```

## Out of Scope

- Batch import (multiple files)
- Import templates/presets
- Scheduled imports

## Dependencies

- Task 3.3 (Import Application Service)
- Task 3.4 (File Upload Component)
- Task 3.5 (Schema Preview Component)

## Labels

`phase-3`, `ui`, `wizard`, `high-priority`
