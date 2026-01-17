# Task 9.6: Accessibility Improvements

## Summary

Improve application accessibility to ensure usability for all users, including those using assistive technologies.

## Type

`ui`

## Priority

**Medium** - Important for inclusive design

## Description

Implement accessibility improvements following WCAG guidelines. The application should be usable via keyboard navigation and work well with screen readers.

## Acceptance Criteria

- [ ] Keyboard navigation:
  - All interactive elements focusable via Tab
  - Logical tab order
  - Focus visible indicators
  - No keyboard traps
  - Escape closes modals/dialogs
- [ ] Skip links:
  - "Skip to main content" link at top
  - Hidden until focused
- [ ] Focus management:
  - Focus moves to modal when opened
  - Focus returns when modal closes
  - Focus moves to new content when loaded
- [ ] ARIA labels:
  - All icons have aria-label
  - Form fields have proper labels
  - Interactive elements have descriptive labels
  - Loading states announced
- [ ] Screen reader support:
  - Semantic HTML structure
  - Proper heading hierarchy (h1, h2, h3)
  - Lists use `<ul>`, `<ol>`, `<li>`
  - Tables use proper markup
  - Buttons vs links used correctly
- [ ] Color contrast:
  - Text meets WCAG AA contrast ratio (4.5:1)
  - Large text meets 3:1 ratio
  - Interactive elements distinguishable
- [ ] Color-blind friendly:
  - Don't rely solely on color
  - Use patterns/icons alongside color
  - Chart colors distinguishable
- [ ] Reduced motion:
  - Respect `prefers-reduced-motion`
  - Disable animations for users who prefer
- [ ] Form accessibility:
  - Labels associated with inputs
  - Error messages linked to fields
  - Required fields indicated
  - Clear validation feedback
- [ ] Image alternatives:
  - Charts have text descriptions
  - Icons have labels/tooltips
  - Decorative images marked as such

## Keyboard Shortcuts

Document and implement:

### Global Shortcuts

| Shortcut | Action |
|----------|--------|
| Tab | Move to next element |
| Shift+Tab | Move to previous element |
| Enter | Activate button/link |
| Space | Toggle checkbox, activate button |
| Escape | Close modal, cancel action |
| Ctrl/Cmd+K | Open command palette |
| Ctrl/Cmd+S | Save current item |
| ? | Show keyboard shortcuts help |

### Query Builder Shortcuts

| Shortcut | Action |
|----------|--------|
| Ctrl/Cmd+Enter | Execute query |
| Ctrl/Cmd+Z | Undo last change |
| Ctrl/Cmd+Shift+Z | Redo |
| Arrow keys | Navigate between sections |
| F | Focus filter builder |
| A | Focus aggregation builder |

### Dashboard Builder Shortcuts

| Shortcut | Action |
|----------|--------|
| Tab | Select next chart |
| Arrow keys | Move selected chart |
| Shift+Arrow | Resize selected chart |
| Delete | Remove selected chart |
| Ctrl/Cmd+D | Duplicate selected chart |
| L | Toggle layout lock |

### Schema Diagram Shortcuts

| Shortcut | Action |
|----------|--------|
| Tab | Move to next table |
| Arrow keys | Pan diagram |
| +/- | Zoom in/out |
| 0 | Fit to view |
| / | Focus search |

### Keyboard Shortcuts Help Modal

- [ ] "?" key opens keyboard shortcuts reference modal
- [ ] Modal shows all shortcuts organized by context
- [ ] Searchable list of shortcuts
- [ ] Printable/exportable reference

## Focus Indicator

```css
/* Ensure visible focus */
:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}
```

## ARIA Examples

### Loading State

```html
<div aria-busy="true" aria-live="polite">
  Loading dashboard...
</div>
```

### Icon Button

```html
<button aria-label="Delete table">
  <TrashIcon aria-hidden="true" />
</button>
```

### Form Field with Error

```html
<label for="tableName">Table Name</label>
<input
  id="tableName"
  aria-invalid="true"
  aria-describedby="tableName-error"
/>
<span id="tableName-error" role="alert">
  Table name is required
</span>
```

### Chart Description

```html
<figure role="img" aria-label="Bar chart showing MRR by country">
  <div id="chart"></div>
  <figcaption class="sr-only">
    MRR by Country: USA $15,234, UK $12,891, Germany $11,456
  </figcaption>
</figure>
```

## Testing Checklist

- [ ] Navigate entire app using only keyboard
- [ ] Test with screen reader (NVDA, VoiceOver)
- [ ] Run automated accessibility audit (Axe, Lighthouse)
- [ ] Check color contrast ratios
- [ ] Test with reduced motion preference

## Accessibility Audit

Use automated tools to verify:
- Lighthouse accessibility score > 90
- No critical Axe violations
- Valid HTML structure

## Out of Scope

- Full WCAG AAA compliance
- Multi-language support
- Audio descriptions

## Dependencies

- Task 1.4 (UI Foundation - component accessibility)
- Task 1.6 (Theme - color contrast)

## Labels

`phase-9`, `accessibility`, `polish`, `medium-priority`
