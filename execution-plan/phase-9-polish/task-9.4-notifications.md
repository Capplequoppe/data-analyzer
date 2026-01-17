# Task 9.4: Notifications & Feedback

## Summary

Implement a notification system for user feedback including toasts, confirmations, and success messages.

## Type

`ui`

## Priority

**High** - Essential for user confidence

## Description

Create a notification system that provides feedback for user actions. Users should always know when their actions succeed, fail, or require confirmation.

## Acceptance Criteria

- [ ] Toast notification system (using Sonner or similar):
  - Success toasts (green)
  - Error toasts (red)
  - Warning toasts (yellow)
  - Info toasts (blue)
  - Configurable duration
  - Dismissible
  - Stacking for multiple toasts
- [ ] Toast content:
  - Icon (success checkmark, error X, etc.)
  - Title
  - Description (optional)
  - Action button (optional, e.g., "Undo")
- [ ] Confirmation dialogs:
  - Consistent design
  - Clear question
  - Cancel and confirm buttons
  - Destructive actions use red button
- [ ] Success feedback for:
  - Save operations: "Dashboard saved"
  - Create operations: "Table created"
  - Delete operations: "Query deleted"
  - Import operations: "10,423 rows imported"
  - Export operations: "Export complete"
- [ ] Error feedback for:
  - Failed saves: "Failed to save dashboard"
  - Failed operations: "Import failed"
  - Validation errors: "Please fix the errors below"
  - Network errors: "Connection lost"
- [ ] Confirmation for destructive actions:
  - Delete table: "Delete 'customers'? This cannot be undone."
  - Clear data: "Clear all data? This will remove all tables."
  - Discard changes: "Discard unsaved changes?"
- [ ] Loading feedback:
  - Button text: "Saving..." during save
  - Progress indication for long operations
- [ ] Notification service/hook:
  - `useNotifications()` hook
  - `notify.success(message)`, `notify.error(message)`, etc.
  - Global access throughout app
- [ ] Toast positioning:
  - Bottom-right (default)
  - Doesn't block important UI
  - Mobile-friendly positioning

## Toast Examples

### Success Toast

```
┌─────────────────────────────────────────┐
│ ✓ Dashboard saved                       │
│   "Sales Overview" has been updated     │
│                                   [✕]   │
└─────────────────────────────────────────┘
```

### Error Toast

```
┌─────────────────────────────────────────┐
│ ✕ Failed to import                      │
│   12 rows had parsing errors            │
│                        [View Details]   │
└─────────────────────────────────────────┘
```

### Action Toast (Undo)

```
┌─────────────────────────────────────────┐
│ 🗑️ Table deleted                        │
│   "customers" was removed               │
│                        [Undo]     [✕]   │
└─────────────────────────────────────────┘
```

## Confirmation Dialog

### Delete Confirmation

```
┌─────────────────────────────────────────────────────────────────┐
│ Delete Table?                                            [✕]    │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Are you sure you want to delete "customers"?                   │
│                                                                 │
│  This will permanently delete all 10,423 rows of data.          │
│  This action cannot be undone.                                  │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                              [Cancel]    [🗑️ Delete Table]      │
└─────────────────────────────────────────────────────────────────┘
```

### Unsaved Changes Confirmation

```
┌─────────────────────────────────────────────────────────────────┐
│ Unsaved Changes                                          [✕]    │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  You have unsaved changes. Are you sure you want to leave?      │
│                                                                 │
│  Your changes will be lost if you don't save them.              │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                     [Don't Save]    [Cancel]    [Save]          │
└─────────────────────────────────────────────────────────────────┘
```

## Notification Hook API

```typescript
const notify = useNotifications()

// Success
notify.success('Dashboard saved')
notify.success({
  title: 'Import complete',
  description: '10,423 rows imported',
  duration: 5000
})

// Error
notify.error('Failed to save')
notify.error({
  title: 'Query failed',
  description: 'Syntax error near SELECT',
  action: { label: 'View Details', onClick: () => {} }
})

// Warning
notify.warning('Storage almost full')

// Info
notify.info('Auto-save enabled')

// Confirmation
const confirmed = await notify.confirm({
  title: 'Delete table?',
  description: 'This cannot be undone.',
  confirmLabel: 'Delete',
  destructive: true
})
```

## Out of Scope

- Push notifications
- Email notifications
- Notification history/log
- Sound effects

## Dependencies

- Task 1.4 (UI Foundation - Toast component)

## Labels

`phase-9`, `ui`, `notifications`, `high-priority`
