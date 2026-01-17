# Task 1.6: Theme and Design System Configuration

## Summary

Establish a cohesive theme configuration with color palette, typography, spacing, and design tokens suitable for a data-intensive application.

## Type

`setup`

## Priority

**Medium** - Enhances UX but not blocking for functionality

## Description

Configure a comprehensive design system that supports both light and dark modes, with colors optimized for data visualization and long working sessions. The theme should be professional, accessible, and easy on the eyes for users who will spend extended time analyzing data.

### Design Considerations

1. **Data Visualization Colors**: Need a palette of distinct, accessible colors for charts
2. **Contrast**: Sufficient contrast for readability, especially in tables
3. **Dark Mode**: Essential for users who prefer it; reduces eye strain
4. **Semantic Colors**: Clear visual language for success, warning, error states
5. **Accessibility**: WCAG AA compliance minimum

### WCAG Contrast Requirements

**Note:** Accessibility must be baked in from the start. All color choices must meet these requirements:

| Element Type | Minimum Contrast Ratio | Standard |
|--------------|----------------------|----------|
| Normal text (<18px) | 4.5:1 | WCAG AA |
| Large text (≥18px or ≥14px bold) | 3:1 | WCAG AA |
| UI components & graphics | 3:1 | WCAG AA |
| Focus indicators | 3:1 | WCAG AA |
| Placeholder text | 4.5:1 | WCAG AA |

**Validation:** All color combinations must be tested with a contrast checker before finalizing.

### Color Palette Requirements

**Primary Palette** (brand/accent):
- Primary color for interactive elements
- Primary hover/active states

**Neutral Palette** (backgrounds, text, borders):
- Multiple shades for layering (background, card, elevated)
- Text colors (primary, secondary, muted)
- Border colors

**Semantic Palette**:
- Success (green tones)
- Warning (amber/yellow tones)
- Error/Destructive (red tones)
- Info (blue tones)

**Chart Palette**:
- 8-12 distinct colors for data series
- Colors should be distinguishable in both light and dark modes
- Consider colorblind-friendly options

## Acceptance Criteria

- [ ] CSS custom properties (variables) defined in `src/index.css` for all design tokens
- [ ] Light mode colors defined under `:root`
- [ ] Dark mode colors defined under `.dark` class
- [ ] Tailwind config extends theme with custom colors referencing CSS variables
- [ ] Chart color palette exported as a constant for use with ECharts
- [ ] Typography scale defined (font sizes, line heights, font weights)
- [ ] Spacing scale appropriate for dashboards (supports dense and comfortable layouts)
- [ ] Border radius tokens defined (sm, md, lg, full)
- [ ] Shadow tokens defined for elevation (sm, md, lg)
- [ ] Theme toggle functionality works (switches `.dark` class on `<html>`)
- [ ] Theme preference persists in localStorage
- [ ] System preference is respected on first visit (`prefers-color-scheme`)
- [ ] All existing shadcn/ui components render correctly in both themes
- [ ] Focus states are visible and accessible
- [ ] A theme preview page exists showing all colors and components (temporary, can be removed later)
- [ ] Contrast validation:
  - All text/background combinations meet WCAG AA (4.5:1 for normal, 3:1 for large)
  - UI components meet 3:1 contrast ratio against backgrounds
  - Focus indicators meet 3:1 contrast ratio
  - Chart colors are distinguishable from each other and backgrounds
- [ ] Colorblind-friendly chart palette option available (deuteranopia, protanopia safe)
- [ ] `prefers-reduced-motion` CSS media query respected for animations

## Design Tokens Structure

```css
:root {
  /* Backgrounds */
  --background: ...;
  --background-card: ...;
  --background-elevated: ...;

  /* Foregrounds */
  --foreground: ...;
  --foreground-muted: ...;

  /* Primary */
  --primary: ...;
  --primary-foreground: ...;

  /* Secondary */
  --secondary: ...;
  --secondary-foreground: ...;

  /* Borders */
  --border: ...;
  --border-input: ...;

  /* Semantic */
  --success: ...;
  --warning: ...;
  --destructive: ...;
  --info: ...;

  /* Chart colors */
  --chart-1: ...;
  --chart-2: ...;
  /* ... up to chart-12 */

  /* Radius */
  --radius-sm: ...;
  --radius-md: ...;
  --radius-lg: ...;

  /* Shadows */
  --shadow-sm: ...;
  --shadow-md: ...;
  --shadow-lg: ...;
}
```

## Theme Hook

Create a `useTheme` hook that provides:
- Current theme (`'light' | 'dark' | 'system'`)
- `setTheme(theme)` function
- `toggleTheme()` function
- Resolved theme (what's actually applied)

## File Structure

```
src/
├── presentation/
│   ├── hooks/
│   │   └── useTheme.ts
│   └── components/
│       └── ThemeToggle.tsx
├── shared/
│   └── constants/
│       └── chartColors.ts
└── index.css (updated with design tokens)
```

## Out of Scope

- Custom font loading (use system fonts initially)
- Animation tokens
- Comprehensive component theming beyond what shadcn/ui provides

## Dependencies

- Task 1.4 (UI Foundation)
- Task 1.5 (Application Shell - for theme toggle placement)

## Labels

`phase-1`, `design`, `theme`, `medium-priority`
