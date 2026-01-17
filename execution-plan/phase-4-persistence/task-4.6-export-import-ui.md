# Task 4.6: Export/Import UI

## Summary

Create the user interface for database export and import operations, including option dialogs, progress indicators, and result displays.

## Type

`ui`

## Priority

**High** - Required for users to access export/import features

## Description

Build the UI components that allow users to export their database and import from exported files. This includes the export options dialog, import wizard, progress indicators, and integration into the application header/settings.

### Access Points

1. **Header**: Quick export button for common operations
2. **Settings Page**: Full export/import management
3. **Tables Page**: Export individual tables (future)

## Acceptance Criteria

- [ ] Export button in application header
  - Dropdown with "Export as Parquet" and "Export as CSV"
  - Triggers export dialog
- [ ] `ExportDialog` component:
  - Format selection (Parquet/CSV)
  - Table selection (all or specific)
  - Compression options (Parquet only)
  - Size estimate display
  - "Export" and "Cancel" buttons
- [ ] `ImportDialog` component:
  - File drop zone / file browser
  - Auto-detect format
  - Show analysis results (tables, row counts)
  - Conflict resolution UI
  - Table selection (import all or specific)
  - "Import" and "Cancel" buttons
- [ ] `ExportProgress` component:
  - Shows during export
  - Progress bar with percentage
  - Current operation text
  - "Cancel" button (if cancellation supported)
- [ ] `ImportProgress` component:
  - Shows during import
  - Progress bar with percentage
  - Current table being imported
  - Rows processed counter
- [ ] `ExportComplete` dialog:
  - Success message
  - File size
  - Tables exported count
  - "Download" button (if not auto-triggered)
  - "Done" button to close
- [ ] `ImportComplete` dialog:
  - Success/partial success message
  - Tables imported count
  - Rows imported count
  - Warnings/errors list (if any)
  - "View Tables" and "Done" buttons
- [ ] Settings page integration:
  - "Data Management" section
  - Export button
  - Import button
  - Storage usage display
  - "Clear All Data" button (with confirmation)
- [ ] Error handling:
  - Clear error messages in dialogs
  - Retry options where applicable
  - Don't lose user's place on error

## Export Dialog Design

```
┌─────────────────────────────────────────────────────────────────┐
│ Export Database                                          [✕]    │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Format:                                                        │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │ ● Parquet (Recommended)                                 │    │
│  │   Compressed, preserves types, best for large data      │    │
│  │ ○ CSV                                                   │    │
│  │   Universal compatibility, editable in spreadsheets     │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                 │
│  Tables to Export:                                              │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │ ☑ customers (10,423 rows)                               │    │
│  │ ☑ orders (52,891 rows)                                  │    │
│  │ ☑ products (1,247 rows)                                 │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                 │
│  Estimated size: ~15.2 MB                                       │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                                      [Cancel]    [Export]       │
└─────────────────────────────────────────────────────────────────┘
```

## Import Dialog Design

```
┌─────────────────────────────────────────────────────────────────┐
│ Import Database                                          [✕]    │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                                                         │    │
│  │       Drop your export file here or click to browse     │    │
│  │                                                         │    │
│  │              Supports: .zip (Parquet or CSV export)     │    │
│  │                                                         │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                 │
│  ── After file selected ──                                      │
│                                                                 │
│  File: data-lens-export-2024-01-15.zip                          │
│  Format: Parquet                                                │
│  Exported: Jan 15, 2024 10:30 AM                                │
│                                                                 │
│  Tables to Import:                                              │
│  ☑ customers (10,423 rows)                                      │
│  ☑ orders (52,891 rows) ⚠️ Exists - will replace                │
│  ☑ products (1,247 rows)                                        │
│                                                                 │
│  ⚠️ 1 table will be replaced                                    │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                                      [Cancel]    [Import]       │
└─────────────────────────────────────────────────────────────────┘
```

## Progress Dialog

```
┌─────────────────────────────────────────────────────────────────┐
│ Exporting Database...                                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ████████████████████░░░░░░░░░░░░  65%                          │
│                                                                 │
│  Exporting: orders                                              │
│  Tables: 2 of 3                                                 │
│  Rows written: 45,231                                           │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                                               [Cancel]          │
└─────────────────────────────────────────────────────────────────┘
```

## Header Integration

```
┌─────────────────────────────────────────────────────────────────┐
│ Data Lens              [↓ Export ▼]  [↑ Import]  [🌙]  [⚙️]     │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
                         ┌────────────────┐
                         │ As Parquet     │
                         │ As CSV         │
                         └────────────────┘
```

## Out of Scope

- Export scheduling
- Cloud storage integration
- Export history

## Dependencies

- Task 4.3 (Parquet Export)
- Task 4.4 (CSV Export)
- Task 4.5 (Database Import)
- Task 1.4 (UI Foundation)

## Labels

`phase-4`, `ui`, `export-import`, `high-priority`
