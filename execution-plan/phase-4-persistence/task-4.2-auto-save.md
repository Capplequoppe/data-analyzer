# Task 4.2: Auto-Save Functionality

## Summary

Implement automatic saving of database state to persistent storage, ensuring users never lose work.

## Type

`feature`

## Priority

**High** - Critical for user trust and data safety

## Description

Users should not have to manually save their work. All changes should be automatically persisted to storage with minimal performance impact. This task implements the auto-save mechanism.

### Save Triggers

1. **Immediate**: After structural changes (create table, modify schema)
2. **Debounced**: After data changes (import, delete rows)
3. **Periodic**: Background checkpoint (every N minutes)
4. **On Exit**: Before page unload

### Performance Considerations

- Don't save on every keystroke
- Batch frequent operations
- Use DuckDB's checkpoint mechanism
- Non-blocking saves where possible

## Acceptance Criteria

- [ ] `AutoSaveService` exists in `src/application/services/`
- [ ] Auto-save triggers on:
  - Table creation/deletion
  - Schema modifications
  - Data import completion
  - Row deletions
  - Periodic interval (configurable, default 5 minutes)
  - Page beforeunload event
- [ ] Debouncing:
  - Rapid changes batched (500ms debounce)
  - Prevents excessive disk writes
- [ ] Save status indication:
  - "Saving..." during save operation
  - "Saved" after successful save
  - "Save failed" on error with retry option
- [ ] `SaveStatus` type:
  - `status: 'idle' | 'saving' | 'saved' | 'error'`
  - `lastSavedAt: Date | null`
  - `error: string | null`
- [ ] React hook `useAutoSave()`:
  - Returns current save status
  - Provides `forceSave()` method
  - Subscribes to status changes
- [ ] Save indicator in UI header:
  - Small, non-intrusive
  - Shows status icon and time since last save
  - Persistent status display: "All changes saved" / "Saving..." / "Unsaved changes"
  - Last saved timestamp visible on hover
  - Manual save button available (for users who prefer explicit saves)
- [ ] Navigation protection:
  - Warn before page navigation if unsaved changes exist
  - React Router navigation guard via `useBlocker`
  - "You have unsaved changes. Leave anyway?" confirmation
  - Attempt to save before allowing navigation
- [ ] Error recovery:
  - Retry failed saves automatically (with backoff)
  - Notify user of persistent failures
  - Don't lose data on save failure (keep in memory)
- [ ] beforeunload handling:
  - Prompt user if unsaved changes exist
  - Attempt quick save before unload
- [ ] Settings:
  - Auto-save interval configurable
  - Can disable auto-save (not recommended)
- [ ] Unit tests verify:
  - Debouncing works correctly
  - Save triggers fire appropriately
  - Error recovery works

## Save Status UI

```
Header:
┌─────────────────────────────────────────────────────────┐
│  Data Lens                           [💾 Saved 2m ago]  │
└─────────────────────────────────────────────────────────┘

During save:
┌─────────────────────────────────────────────────────────┐
│  Data Lens                           [🔄 Saving...]     │
└─────────────────────────────────────────────────────────┘

Error state:
┌─────────────────────────────────────────────────────────┐
│  Data Lens                     [⚠️ Save failed] [Retry] │
└─────────────────────────────────────────────────────────┘
```

## Auto-Save Flow

```
Change Event
    │
    ▼
Debounce (500ms)
    │
    ▼
Queue Save
    │
    ▼
┌─────────────────┐
│ Save In Progress│──► Set status: 'saving'
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ DuckDB CHECKPOINT│
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
 Success   Failure
    │         │
    ▼         ▼
 Status:   Retry with
 'saved'   exponential
           backoff
```

## Zustand Store Integration

The auto-save service should integrate with Zustand stores to detect changes. Options:
1. Subscribe to store changes
2. Stores explicitly call save service
3. Middleware approach

Recommended: Stores call save service after mutations.

## Out of Scope

- Version history / undo
- Conflict resolution
- Cloud sync

## Dependencies

- Task 4.1 (OPFS Persistence Setup)

## Labels

`phase-4`, `feature`, `persistence`, `high-priority`
