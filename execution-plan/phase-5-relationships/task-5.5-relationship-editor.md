# Task 5.5: Relationship Editor

## Summary

Create a UI for defining, editing, and managing relationships between tables.

## Type

`ui`

## Priority

**High** - Core feature for multi-table analysis

## Description

Build an interface that allows users to define foreign key relationships between tables. Users select source and target tables, choose the linking columns, and specify the relationship type.

### User Flow

1. Click "Add Relationship" from table detail or schema diagram
2. Select source table and column (or pre-filled if launched from table)
3. Select target table and column
4. Choose relationship type
5. Optionally name the relationship
6. Save

## Acceptance Criteria

- [ ] `RelationshipEditor` component (modal dialog)
- [ ] Source selection:
  - Table dropdown (all tables)
  - Column dropdown (columns from selected table)
  - Pre-populated if launched from specific table
- [ ] Target selection:
  - Table dropdown (excludes source table)
  - Column dropdown (columns from selected table)
- [ ] Smart suggestions:
  - Highlight columns with matching names
  - Show type compatibility indicator
- [ ] Relationship type selection:
  - ONE_TO_ONE
  - ONE_TO_MANY
  - Radio or dropdown selector
  - Help text explaining each type
- [ ] Contextual help system:
  - "What's this?" tooltip icons next to complex fields
  - Inline explanations for relationship types with examples
  - Help panel explaining when to use each relationship type
  - Link to documentation for advanced concepts
- [ ] Relationship name (optional):
  - Text input
  - Auto-suggested based on tables/columns
- [ ] Validation:
  - Source and target tables must differ
  - Columns must be selected
  - Check for duplicate relationships
  - Warn if types are incompatible
- [ ] Preview:
  - Show relationship description in plain text
  - "orders.customerId → customers.customerId"
- [ ] Save button:
  - Creates relationship via application service
  - Shows success message
  - Closes dialog
- [ ] Error handling:
  - Clear error messages for validation failures
  - Handle save failures gracefully
- [ ] Edit mode:
  - Load existing relationship data
  - Allow modification of all fields
  - "Update" instead of "Create" button
- [ ] Delete functionality:
  - "Delete Relationship" button in edit mode
  - Confirmation dialog

## Relationship Editor UI

```
┌─────────────────────────────────────────────────────────────────┐
│ Create Relationship                                      [✕]    │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Source Table                                                   │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │ orders                                              ▼   │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                 │
│  Source Column                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │ customerId                                          ▼   │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                 │
│                           │                                     │
│                           ▼                                     │
│                                                                 │
│  Target Table                                                   │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │ customers ✓ (has matching column)                   ▼   │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                 │
│  Target Column                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │ customerId ✓ (same name, same type)                 ▼   │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                 │
│  Relationship Type                                              │
│  ○ One-to-One   (each order has exactly one customer)           │
│  ● One-to-Many  (each customer can have many orders)            │
│                                                                 │
│  Name (optional)                                                │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │ customer_orders____________________________________     │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │ 📋 orders.customerId → customers.customerId             │    │
│  │    Type: One-to-Many                                    │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                                      [Cancel]    [Create]       │
└─────────────────────────────────────────────────────────────────┘
```

## Smart Suggestions

When user selects source column, suggest matching target columns:
1. Exact name match (highest priority)
2. Similar name (fuzzy match)
3. Same data type

```
Target Column
┌─────────────────────────────────────────────────────────────────┐
│ customerId ⭐ Exact match                                       │
│ customer_id   Similar name                                      │
│ id            Same type (TEXT)                                  │
│ orderDate     (not compatible)                                  │
└─────────────────────────────────────────────────────────────────┘
```

## Type Compatibility Indicators

| Source Type | Target Type | Indicator |
|-------------|-------------|-----------|
| Same | Same | ✓ Compatible |
| TEXT | Any | ✓ Compatible |
| INTEGER | DECIMAL | ⚠️ Compatible (may lose precision) |
| Different | Different | ⚠️ Warning |

## Application Service

```typescript
// Conceptual service
interface RelationshipService {
  createRelationship(request: CreateRelationshipRequest): Promise<Relationship>
  updateRelationship(id: RelationshipId, updates: RelationshipUpdates): Promise<Relationship>
  deleteRelationship(id: RelationshipId): Promise<void>
  suggestRelationships(tableId: TableId): Promise<RelationshipSuggestion[]>
}
```

## Out of Scope

- Bulk relationship creation
- Relationship inference (auto-detect)
- Complex composite keys

## Dependencies

- Task 5.1 (Relationship Domain)
- Task 5.2 (Relationship Repository)
- Task 5.3 (Table Detail View - launch point)

## Labels

`phase-5`, `ui`, `component`, `high-priority`
