# Task 9.9: Mobile Interaction Patterns

## Summary

Define and implement mobile-specific interaction patterns to ensure the application is fully usable on tablets and mobile devices.

## Type

`ui`

## Priority

**High** - Critical for modern web applications

## Description

A data analytics tool will be used across various devices. This task defines the mobile-specific interaction patterns that ensure touch users have a first-class experience. While "responsive" layouts are addressed in other tasks, this task focuses specifically on touch interactions, gestures, and mobile-optimized workflows.

## Acceptance Criteria

- [ ] Touch targets:
  - Minimum 44x44px touch targets for all interactive elements
  - Adequate spacing between touch targets (8px minimum)
  - Visual feedback on touch (ripple, highlight, scale)
- [ ] Mobile navigation:
  - Hamburger menu for navigation on mobile (<768px)
  - Slide-out drawer with smooth animation
  - Swipe-to-close navigation drawer
  - Bottom sheet dialogs instead of centered modals
- [ ] Gesture support:
  - Pinch-to-zoom on Schema Diagram
  - Pinch-to-zoom on Charts
  - Swipe to navigate between tabs
  - Pull-to-refresh on data views
  - Swipe-to-dismiss for toasts/notifications
- [ ] Dashboard Builder mobile:
  - Touch-optimized drag handles (larger hit areas)
  - Long-press to enter edit mode
  - Tap-to-select, drag-to-move pattern
  - Snap points for easier positioning
- [ ] Query Builder mobile:
  - Simplified mobile layout (stacked sections)
  - Collapsible sections (accordion pattern)
  - Full-screen modals for complex inputs
  - Number pad for numeric filters
- [ ] Chart interactions mobile:
  - Touch tooltip (tap to show, tap elsewhere to dismiss)
  - Long-press for context menu
  - Swipe between data points (line/bar charts)
- [ ] Table interactions mobile:
  - Horizontal scroll for wide tables
  - Frozen first column option
  - Simplified column headers
  - Tap row to expand details
- [ ] Form inputs mobile:
  - Appropriate keyboard types (numeric, email, etc.)
  - Date picker optimized for touch
  - Autocomplete with large touch targets
  - Clear button for text inputs
- [ ] Performance on mobile:
  - Reduce animations on low-power devices
  - Lazy load off-screen content
  - Optimize touch event handling
  - Test on actual mobile devices

## Responsive Breakpoints

| Breakpoint | Width | Layout |
|------------|-------|--------|
| Mobile | < 640px | Single column, stacked |
| Tablet | 640px - 1023px | Two column where appropriate |
| Desktop | 1024px - 1279px | Full layout |
| Large | >= 1280px | Full layout with extra space |

## Mobile Navigation Pattern

```
Mobile (<768px):
┌────────────────────────────────┐
│  [=]  Data Lens    [🔔] [🌙]  │
├────────────────────────────────┤
│                                │
│      Main Content Area         │
│                                │
│   (Full width, scrollable)     │
│                                │
│                                │
└────────────────────────────────┘

Navigation Drawer (slide from left):
┌────────────────────────────────┐
│  [X]  Data Lens                │
├────────────────────────────────┤
│  📊 Dashboards                 │
│  📋 Tables                     │
│  🔍 Queries                    │
│  📈 Charts                     │
│  ⚙️ Settings                   │
│  ───────────────               │
│  Recent                        │
│   • customers                  │
│   • Sales Query                │
└────────────────────────────────┘
   Swipe right to close →
```

## Mobile Query Builder

```
┌────────────────────────────────┐
│ ← Query Builder                │
├────────────────────────────────┤
│                                │
│  ▼ Source Table                │
│  ┌──────────────────────────┐  │
│  │ customers            ▼   │  │
│  └──────────────────────────┘  │
│                                │
│  ▶ Columns (3 selected)        │
│                                │
│  ▶ Filters (1 active)          │
│                                │
│  ▶ Aggregations                │
│                                │
│  ▶ Group By                    │
│                                │
│        [Run Query]             │
│                                │
└────────────────────────────────┘

Sections expand as accordions
Tap section to expand/collapse
```

## Mobile Bottom Sheet

```
(For dialogs, confirmations, and pickers)

┌────────────────────────────────┐
│                                │
│      (dimmed background)       │
│                                │
├────────────────────────────────┤
│  ═══════                       │  ← Drag handle
│                                │
│  Delete Table?                 │
│                                │
│  Are you sure you want to      │
│  delete "customers"?           │
│                                │
│  [Cancel]  [Delete]            │
│                                │
└────────────────────────────────┘
   Swipe down to dismiss
```

## Touch Gesture Reference

| Gesture | Action |
|---------|--------|
| Tap | Select, activate |
| Long press | Context menu, enter edit mode |
| Swipe left/right | Navigate, dismiss |
| Swipe down | Dismiss sheet, pull to refresh |
| Pinch | Zoom in/out |
| Two-finger pan | Pan zoomed content |

## Testing Checklist

- [ ] Test on iOS Safari
- [ ] Test on Android Chrome
- [ ] Test on tablet (iPad, Android tablet)
- [ ] Verify touch targets are large enough
- [ ] Verify gestures work smoothly
- [ ] Verify no hover-dependent interactions
- [ ] Verify soft keyboard doesn't break layout
- [ ] Test landscape orientation

## Out of Scope

- Native mobile app
- Offline mobile support
- Push notifications
- Camera/file system integration

## Dependencies

- Task 1.5 (Application Shell - mobile navigation base)
- Task 9.6 (Accessibility - touch accessibility overlaps)

## Labels

`phase-9`, `ui`, `mobile`, `high-priority`
