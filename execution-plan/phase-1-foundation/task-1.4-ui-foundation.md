# Task 1.4: UI Foundation Setup

## Summary

Install and configure shadcn/ui with Tailwind CSS to establish the design system foundation for all UI components.

## Type

`setup`

## Priority

**High** - Required before building any UI components

## Description

Set up the UI component infrastructure using shadcn/ui, which provides accessible, customizable components built on Radix UI primitives. Configure Tailwind CSS as the styling foundation with a custom theme that aligns with the application's design needs.

### shadcn/ui Setup

shadcn/ui is not a traditional component library—it's a collection of re-usable components that you copy into your project. This gives full control over styling and behavior.

Components to install initially:
- Button
- Card
- Dialog
- Dropdown Menu
- Input
- Label
- Select
- Tabs
- Table
- Toast/Sonner
- Tooltip

### Tailwind Configuration

Configure Tailwind with:
- Custom color palette suitable for data visualization
- Extended spacing/sizing for dashboard layouts
- Animation utilities
- Dark mode support (class-based)

## Acceptance Criteria

- [ ] Tailwind CSS is installed and configured
- [ ] `tailwind.config.js` exists with custom theme extensions
- [ ] PostCSS is configured correctly
- [ ] `src/index.css` contains Tailwind directives and CSS variables for theming
- [ ] shadcn/ui CLI is initialized (`components.json` exists)
- [ ] UI components are installed to `src/presentation/components/ui/`
- [ ] All listed initial components are installed and importable
- [ ] `cn()` utility function exists in `src/shared/utils/cn.ts` for className merging
- [ ] A test page demonstrates that components render correctly with styling
- [ ] Dark mode toggle works (class on `<html>` element switches themes)
- [ ] Custom CSS variables are defined for:
  - Primary, secondary, accent colors
  - Background and foreground colors
  - Border and input colors
  - Destructive/error colors
- [ ] Baseline accessibility requirements established (see below)

## Baseline Accessibility Requirements

**Note:** Accessibility must be integrated from the start, not retrofitted in Phase 9. All components and patterns established here must meet these baseline requirements.

### Focus Management
- [ ] Visible focus indicators defined in global CSS (`:focus-visible` styles)
- [ ] Focus outline uses sufficient contrast (2px solid with offset)
- [ ] Focus trap utility available for modals/dialogs
- [ ] Focus restoration pattern documented for modal close

### ARIA Patterns
- [ ] All shadcn/ui components preserve their built-in Radix ARIA support
- [ ] Icon-only buttons require `aria-label` prop (enforce via TypeScript)
- [ ] Loading states use `aria-busy="true"`
- [ ] Error states use `aria-invalid="true"` and `aria-describedby`

### Keyboard Navigation
- [ ] All interactive elements are focusable via Tab
- [ ] Escape key closes modals/dropdowns (built into Radix)
- [ ] Enter/Space activates buttons and controls
- [ ] Arrow keys navigate within composite widgets

### Screen Reader Support
- [ ] Semantic HTML enforced (buttons for actions, links for navigation)
- [ ] Live regions available for dynamic content (`aria-live="polite"`)
- [ ] Skip link component created for main content navigation

### Documentation
- [ ] Accessibility checklist created for developers to follow when building new components
- [ ] Common ARIA patterns documented with examples

## Component Installation Checklist

The following shadcn/ui components should be installed:

**Core Components:**
- [ ] Button (various variants: default, outline, ghost, destructive)
- [ ] Card (Card, CardHeader, CardContent, CardFooter)
- [ ] Dialog (for modals)
- [ ] Dropdown Menu
- [ ] Input
- [ ] Label
- [ ] Select
- [ ] Tabs
- [ ] Table
- [ ] Toast (via Sonner)
- [ ] Tooltip
- [ ] Separator
- [ ] ScrollArea
- [ ] Skeleton (for loading states)
- [ ] Alert
- [ ] Badge

**Form Components (for React Hook Form integration):**
- [ ] Form (React Hook Form wrapper)
- [ ] Checkbox
- [ ] RadioGroup
- [ ] Switch
- [ ] Slider (for range filters)
- [ ] Textarea

**Advanced Components:**
- [ ] Popover (floating content, column pickers)
- [ ] Command (searchable command palette / combobox)
- [ ] Sheet (slide-out panels, mobile navigation)
- [ ] Collapsible
- [ ] Accordion
- [ ] Progress
- [ ] Calendar
- [ ] DatePicker (date input with calendar)

## File Structure After Completion

```
src/
├── presentation/
│   └── components/
│       └── ui/
│           ├── button.tsx
│           ├── card.tsx
│           ├── dialog.tsx
│           ├── dropdown-menu.tsx
│           ├── input.tsx
│           ├── label.tsx
│           ├── select.tsx
│           ├── tabs.tsx
│           ├── table.tsx
│           ├── toast.tsx (or sonner.tsx)
│           ├── tooltip.tsx
│           ├── separator.tsx
│           ├── scroll-area.tsx
│           ├── skeleton.tsx
│           └── index.ts
├── shared/
│   └── utils/
│       └── cn.ts
└── index.css
```

## Out of Scope

- Building custom composite components
- Full design system documentation
- Component Storybook setup

## Dependencies

- Task 1.1 (Project Scaffolding)
- Task 1.2 (Folder Structure - for component placement)

## Labels

`phase-1`, `ui`, `high-priority`
