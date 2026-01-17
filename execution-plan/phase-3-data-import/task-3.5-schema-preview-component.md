# Task 3.5: Schema Preview & Editor Component

## Summary

Create a component that displays inferred schema and allows users to review, modify column types, and configure import settings before importing.

## Type

`ui`

## Priority

**High** - Critical for user control over data import

## Description

After schema inference, users need to review and potentially modify the inferred schema before importing. This component provides a clear view of the inferred types, sample data, and controls to change types or exclude columns.

### UX Goals

1. **Transparency**: Show what the system inferred and why
2. **Control**: Let users override any inference
3. **Confidence**: Show sample values to validate inferences
4. **Prevention**: Help users catch issues before import

## Acceptance Criteria

- [ ] `SchemaPreview` component exists in `src/presentation/features/data-management/`
- [ ] Built using TanStack Table for performance and features:
  - Sorting by column name, type, or confidence
  - Virtual scrolling for schemas with many columns
  - Column resizing
  - Built-in accessibility support
- [ ] Displays all columns in a table format:
  - Column name (editable)
  - Inferred type (with dropdown to change)
  - Nullable indicator
  - Sample values (2-3 examples)
  - Confidence indicator (visual badge)
  - Include/exclude toggle
- [ ] Props interface:
  - `schema: InferredSchema`
  - `sampleData: Record<string, unknown>[]`
  - `onChange: (schema: EditedSchema) => void`
  - `tableName: string`
  - `onTableNameChange: (name: string) => void`
- [ ] Column type selection:
  - Dropdown with all available DataTypes
  - Shows current selection
  - Alternative types highlighted (if applicable)
  - Type change triggers visual update of sample values
- [ ] Column name editing:
  - Click to edit inline
  - Validates SQL-safe names
  - Shows error for duplicates
- [ ] Confidence visualization:
  - High (>0.8): Green indicator
  - Medium (0.5-0.8): Yellow indicator
  - Low (<0.5): Red indicator with attention
- [ ] Sample values display:
  - Show 2-3 representative values
  - Values formatted according to type
  - Null values indicated distinctly
- [ ] Table name input:
  - Text input with validation
  - Shows error if name exists
  - Auto-suggests name from filename
- [ ] Warnings display:
  - Low confidence columns highlighted
  - All-null columns flagged
  - Type mismatches indicated
- [ ] Actions:
  - "Reset to inferred" button to undo changes
  - Select/deselect all columns
- [ ] Responsive: Works on smaller screens (horizontal scroll for table)

## Component Structure

```
┌─────────────────────────────────────────────────────────────────┐
│ Table Name: [customers____________] ✓ Available                 │
├─────────────────────────────────────────────────────────────────┤
│ ☑ │ Column Name    │ Type      │ Confidence │ Sample Values     │
├───┼────────────────┼───────────┼────────────┼───────────────────┤
│ ☑ │ customerId     │ [TEXT ▼]  │ 🟢 High    │ "C001", "C002"    │
│ ☑ │ mrr            │ [DECIMAL▼]│ 🟢 High    │ 1500.00, 2300.50  │
│ ☑ │ country        │ [TEXT ▼]  │ 🟢 High    │ "USA", "Germany"  │
│ ☑ │ lastLoginAt    │ [TIMESTAMP│ 🟡 Medium  │ 2024-01-15, ...   │
│ ☐ │ internalNotes  │ [TEXT ▼]  │ 🔴 Low     │ null, null        │
└───┴────────────────┴───────────┴────────────┴───────────────────┘
│ [Reset to Inferred]                         [Select All] [None] │
└─────────────────────────────────────────────────────────────────┘
```

## Confidence Badge Legend

| Level | Color | Meaning |
|-------|-------|---------|
| High | Green | >80% of values match type perfectly |
| Medium | Yellow | Some ambiguity or many nulls |
| Low | Red | High uncertainty, review recommended |

## Type Selector Options

```
[TEXT        ]
[INTEGER     ]
[DECIMAL     ]
[BOOLEAN     ]
[DATE        ]
[TIMESTAMP   ]
```

## Validation Rules

| Field | Validation | Error Message |
|-------|------------|---------------|
| Table Name | Non-empty | "Table name is required" |
| Table Name | Unique | "A table with this name already exists" |
| Table Name | SQL-safe | "Name must start with letter, contain only letters, numbers, underscores" |
| Column Name | Non-empty | "Column name cannot be empty" |
| Column Name | Unique | "Duplicate column name" |
| Columns | At least one selected | "Select at least one column to import" |

## Out of Scope

- Data transformation rules
- Column value mapping
- Advanced type configuration (precision, scale)

## Dependencies

- Task 1.4 (UI Foundation)
- Task 3.2 (Schema Inference Engine - types)

## Labels

`phase-3`, `ui`, `component`, `high-priority`
