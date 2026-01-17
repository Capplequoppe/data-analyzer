# Task 3.4: File Upload Component

## Summary

Create a reusable file upload component with drag-and-drop support for CSV file selection.

## Type

`ui`

## Priority

**High** - Primary data entry point for users

## Description

Build a user-friendly file upload component that supports both click-to-browse and drag-and-drop interactions. The component should provide clear visual feedback and validate file types before processing.

### UX Requirements

1. **Visual Drop Zone**: Clear indication of where to drop files
2. **Drag Feedback**: Visual change when file is dragged over zone
3. **Click to Browse**: Alternative to drag-and-drop
4. **File Validation**: Check file type and size before accepting
5. **Error Feedback**: Clear messages for invalid files

## Acceptance Criteria

- [ ] `FileUpload` component exists in `src/presentation/components/`
- [ ] Supports drag-and-drop file selection
  - Visual feedback when dragging over (highlight border/background)
  - Accepts dropped files that match criteria
  - Rejects non-matching files with error message
- [ ] Supports click to open file browser
  - Native file input with accept filter
  - Styled to match design system
- [ ] Props interface:
  - `onFileSelect: (file: File) => void`
  - `accept?: string` (MIME types, default: ".csv,text/csv")
  - `maxSize?: number` (bytes, default: 100MB)
  - `disabled?: boolean`
  - `className?: string`
- [ ] Validation:
  - File type validation (CSV only initially)
  - File size validation
  - Shows specific error for each validation failure
- [ ] Visual states:
  - Default: Dashed border, upload icon, instruction text
  - Drag over: Solid border, highlighted background
  - Error: Red border, error message
  - Disabled: Grayed out, no interaction
- [ ] Accessibility:
  - Keyboard accessible (tab, enter to trigger file dialog)
  - ARIA labels for screen readers
  - Focus visible state
- [ ] After file selection:
  - Shows file name and size
  - Option to remove/change selected file
  - Calls `onFileSelect` callback
- [ ] Responsive design works on mobile
- [ ] Upload progress indicator:
  - For large files (>1MB), show parsing progress
  - Progress bar or percentage during file read
- [ ] Clipboard paste support:
  - Ctrl+V / Cmd+V pastes CSV content from clipboard
  - Converts pasted text to File object for processing
  - Visual feedback when paste is detected
- [ ] Sample file guidance:
  - Link or button to download sample CSV file
  - Shows expected format example
  - Helps new users understand required format

## Component API

```typescript
// Conceptual component props
interface FileUploadProps {
  onFileSelect: (file: File) => void
  onError?: (error: FileUploadError) => void
  accept?: string
  maxSize?: number
  disabled?: boolean
  className?: string
}

interface FileUploadError {
  type: 'invalid-type' | 'too-large' | 'read-error'
  message: string
  file?: File
}
```

## Visual Design

```
┌─────────────────────────────────────────────┐
│                                             │
│              ↑ Upload Icon                  │
│                                             │
│     Drag and drop your CSV file here        │
│              or click to browse             │
│                                             │
│         Accepted: .csv (max 100MB)          │
│                                             │
└─────────────────────────────────────────────┘
```

After file selection:

```
┌─────────────────────────────────────────────┐
│                                             │
│  📄 customers.csv              [✕ Remove]   │
│     2.4 MB                                  │
│                                             │
└─────────────────────────────────────────────┘
```

## Implementation Notes

- Use native HTML5 drag-and-drop API
- Hidden file input for click-to-browse
- Use `accept` attribute for file type filtering
- Format file size for display (KB, MB)
- Consider showing upload icon from lucide-react

## Out of Scope

- Multiple file selection (single file only)
- File upload progress (file is processed locally)
- Direct cloud storage integration

## Dependencies

- Task 1.4 (UI Foundation - shadcn/ui components)

## Labels

`phase-3`, `ui`, `component`, `high-priority`
