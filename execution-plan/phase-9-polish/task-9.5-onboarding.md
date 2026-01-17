# Task 9.5: Onboarding Experience

## Summary

Create a welcoming onboarding experience for new users that introduces key features and guides first steps.

## Type

`ui`

## Priority

**Medium** - Improves new user experience

## Description

First-time users should understand what Data Lens does and how to get started. The onboarding should be lightweight, not overwhelming, and get users to value quickly.

## Acceptance Criteria

- [ ] First-time user detection:
  - Check localStorage for `onboarding_completed` flag
  - Show onboarding only once
  - Option to re-trigger from settings
- [ ] Welcome screen:
  - Displayed on first visit
  - Brief introduction to Data Lens
  - Quick start options
  - Skip option
- [ ] Quick start flow:
  - Option A: "Import your data" → Import wizard
  - Option B: "Explore with sample data" → Load demo data
  - Option C: "Skip for now" → Go to empty dashboard
- [ ] Feature highlights (optional tooltips):
  - Point out key navigation items
  - Brief explanation of each section
  - "Got it" to dismiss each
- [ ] Sample data option:
  - Pre-built sample dataset
  - Sample queries and charts
  - Sample dashboard
  - Easy to delete/reset
- [ ] Help resources:
  - "Getting Started" link/section
  - Keyboard shortcuts reference
  - Tips displayed contextually
- [ ] Progress indication:
  - Track first table import
  - Track first query
  - Track first chart
  - Track first dashboard
  - Celebrate milestones (subtle)
- [ ] Guided tutorial option:
  - Step-by-step walkthrough of creating first chart
  - Interactive: User performs actions, tutorial confirms
  - Steps: Import → Query → Chart → Dashboard
  - "Next" and "Skip" buttons
  - Progress bar showing tutorial completion
- [ ] Interactive feature discovery:
  - First-time tooltips appear once per feature
  - Dismissible with "Got it, don't show again"
  - Reset option in settings
- [ ] "What's New" changelog:
  - Modal showing new features after updates
  - Version-based display (show once per version)
  - Highlights major additions
  - Link to full changelog

## Welcome Screen

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                           Welcome to Data Lens                              │
│                                                                             │
│              Transform your data into insights, all in your browser         │
│                                                                             │
│     ┌───────────────────────────────────────────────────────────────┐      │
│     │                                                               │      │
│     │    1. Import your CSV files                                   │      │
│     │    2. Build queries to analyze your data                      │      │
│     │    3. Create visualizations and dashboards                    │      │
│     │                                                               │      │
│     └───────────────────────────────────────────────────────────────┘      │
│                                                                             │
│                                                                             │
│     ┌─────────────────────┐    ┌─────────────────────┐                     │
│     │                     │    │                     │                     │
│     │   📁 Import Data    │    │  📊 Try Sample Data │                     │
│     │                     │    │                     │                     │
│     │   Start with your   │    │   Explore with a    │                     │
│     │   own CSV files     │    │   demo dataset      │                     │
│     │                     │    │                     │                     │
│     └─────────────────────┘    └─────────────────────┘                     │
│                                                                             │
│                          [Skip for now]                                     │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Feature Tooltips

```
                                              ┌─────────────────────────────┐
                                              │ Import CSV files here to    │
┌─────────────────────────────────────────────│ create tables for analysis  │
│  📊                                         │                             │
│ Dash  ← ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┤             [Got it]        │
│                                             └─────────────────────────────┘
│  📋
│ Tables
│
│  🔍
│Queries
│
│  📈
│Charts
│
```

## Sample Data

Include a demo dataset with:
- **Tables**: customers, orders, products (classic example)
- **Relationships**: Properly defined
- **Queries**: Pre-built analytical queries
- **Charts**: Sample visualizations
- **Dashboard**: "Sales Overview" dashboard

Easy reset: "Remove sample data" in settings

## Progress Milestones

```
┌─────────────────────────────────────────────────────────────────┐
│ Getting Started                                          ─      │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ✓ Welcome to Data Lens                                         │
│  ✓ Import your first table                                      │
│  ○ Create your first query                                      │
│  ○ Build your first chart                                       │
│  ○ Create a dashboard                                           │
│                                                                 │
│                                         [Dismiss]               │
└─────────────────────────────────────────────────────────────────┘
```

## Contextual Tips

Show brief tips on first visit to specific pages:
- Query Builder: "Tip: You can save queries to reuse them later"
- Chart Builder: "Tip: Choose different chart types using the icons above"
- Dashboard: "Tip: Drag charts to rearrange them"

## Out of Scope

- Video tutorials
- Interactive tours
- AI-powered assistance
- In-app chat

## Dependencies

- Task 3.6 (Import Wizard - for quick start)
- Task 9.3 (Empty States - complement onboarding)

## Labels

`phase-9`, `ui`, `onboarding`, `medium-priority`
