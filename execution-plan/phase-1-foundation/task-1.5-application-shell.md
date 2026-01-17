# Task 1.5: Application Shell & Routing

## Summary

Create the main application layout structure with navigation and routing infrastructure using React Router.

## Type

`feature`

## Priority

**High** - Establishes navigation patterns for all features

## Description

Build the application shell that will contain all features. This includes the main layout with sidebar navigation, header, and content area. Set up React Router with the route structure that will accommodate all planned features.

### Application Layout

The application should have a consistent layout:
- **Sidebar** (collapsible): Navigation menu with links to main sections
- **Header**: Application title/logo, global actions (theme toggle, export/import)
- **Main Content Area**: Where page content renders based on current route

### Route Structure

```
/                       → Dashboard home (list of dashboards)
/dashboards/:id         → View specific dashboard
/tables                 → Table management (list all tables)
/tables/:id             → View/edit specific table data
/queries                → Saved queries list
/queries/new            → Query builder (new query)
/queries/:id            → Query builder (edit existing)
/settings               → Application settings
```

### Navigation Items

1. **Dashboards** - View and manage dashboards
2. **Tables** - Manage data tables (import, view, schema)
3. **Queries** - Build and manage queries
4. **Settings** - Application configuration
5. **Recent Items** - Last 5 accessed tables/queries/dashboards (dynamic section)

### Command Palette

Implement a global command palette (Cmd+K / Ctrl+K) for power users to:
- Quick navigate to any table, query, dashboard, or chart by name
- Access common actions (New Query, Import Table, etc.)
- Search across all application content

### Mobile Navigation

Define responsive navigation patterns:
- **Desktop (1024px+)**: Collapsible sidebar
- **Tablet (768px-1023px)**: Icon-only sidebar with hover expand
- **Mobile (<768px)**: Hidden sidebar with hamburger menu overlay

## Acceptance Criteria

- [ ] React Router is configured with `BrowserRouter` in `main.tsx`
- [ ] Route definitions exist in a dedicated routes configuration file
- [ ] Main layout component exists with sidebar, header, and content areas
- [ ] Sidebar navigation renders all navigation items with icons
- [ ] Active route is visually highlighted in sidebar
- [ ] Sidebar is collapsible (toggle between full and icon-only modes)
- [ ] Collapsed state persists in localStorage
- [ ] Header displays application name "Data Lens"
- [ ] Header contains placeholder for global actions (right side)
- [ ] Content area renders child routes correctly
- [ ] 404 page exists for unknown routes
- [ ] Placeholder page components exist for each main route:
  - DashboardsPage
  - TablesPage
  - QueriesPage
  - SettingsPage
- [ ] All placeholder pages display their name and are reachable via navigation
- [ ] Page transitions feel smooth (no layout shift)
- [ ] Recent Items section shows last 5 accessed items (persisted in localStorage)
- [ ] Command palette (Cmd+K / Ctrl+K) opens search dialog
- [ ] Command palette allows navigation to any named entity
- [ ] Command palette provides quick access to common actions
- [ ] Mobile navigation:
  - Hamburger menu button visible on mobile
  - Sidebar opens as overlay on mobile
  - Tap outside closes mobile sidebar
- [ ] Notification center placeholder in header (for async operation completion)

## Layout Wireframe

### Desktop Layout

```
┌─────────────────────────────────────────────────────────────┐
│  [≡]  Data Lens              [⌘K Search]  [🔔] [🌙] [⬇️]   │  ← Header
├───────┬─────────────────────────────────────────────────────┤
│       │                                                     │
│  📊   │                                                     │
│ Dash  │                                                     │
│       │                                                     │
│  📋   │           Main Content Area                         │
│ Tables│                                                     │
│       │         (Route-specific content)                    │
│  🔍   │                                                     │
│Queries│                                                     │
│       │                                                     │
│  ⚙️   │                                                     │
│Settings                                                     │
│───────│                                                     │
│Recent │ ← Dynamic section                                   │
│ • customers                                                 │
│ • Q: Sales...                                               │
│ • Dashboard1                                                │
└───────┴─────────────────────────────────────────────────────┘
   ↑
Sidebar (collapsible)
```

### Mobile Layout

```
┌────────────────────────────────┐
│  [≡]  Data Lens    [🔔] [🌙]  │  ← Header with hamburger
├────────────────────────────────┤
│                                │
│      Main Content Area         │
│                                │
│   (Route-specific content)     │
│                                │
│                                │
└────────────────────────────────┘

When hamburger tapped:
┌────────────────────────────────┐
│  [✕]  Data Lens                │
├────────────────────────────────┤
│  📊 Dashboards                 │
│  📋 Tables                     │
│  🔍 Queries                    │
│  ⚙️ Settings                   │
│  ───────────                   │
│  Recent                        │
│   • customers                  │
│   • Q: Sales Report            │
└────────────────────────────────┘
```

### Command Palette

```
┌─────────────────────────────────────────────────────────────┐
│  🔍 Search or jump to...                              [ESC] │
├─────────────────────────────────────────────────────────────┤
│  Recent                                                     │
│    📋 customers                                             │
│    🔍 Sales Report Query                                    │
│    📊 Monthly Dashboard                                     │
│  ───────────────────────────────────────────────────────    │
│  Actions                                                    │
│    ➕ New Query                                             │
│    📥 Import Table                                          │
│    📤 Export Database                                       │
└─────────────────────────────────────────────────────────────┘
```

## Component Structure

```
src/presentation/
├── layouts/
│   ├── MainLayout.tsx          # Overall app layout
│   ├── Sidebar.tsx             # Navigation sidebar
│   ├── Header.tsx              # Top header bar
│   ├── MobileNav.tsx           # Mobile navigation overlay
│   ├── CommandPalette.tsx      # Cmd+K search dialog
│   ├── RecentItems.tsx         # Recent items section
│   └── index.ts
├── pages/
│   ├── DashboardsPage.tsx      # /dashboards
│   ├── DashboardViewPage.tsx   # /dashboards/:id
│   ├── TablesPage.tsx          # /tables
│   ├── TableViewPage.tsx       # /tables/:id
│   ├── QueriesPage.tsx         # /queries
│   ├── QueryBuilderPage.tsx    # /queries/new, /queries/:id
│   ├── SettingsPage.tsx        # /settings
│   ├── NotFoundPage.tsx        # 404
│   └── index.ts
├── hooks/
│   ├── useRecentItems.ts       # Track and persist recent items
│   └── useCommandPalette.ts    # Command palette state
└── routes/
    ├── routes.tsx              # Route definitions
    └── index.ts
```

## Out of Scope

- Actual page content implementation (just placeholders)
- Authentication/authorization
- Full breadcrumb implementation (define pattern only; pages implement in their tasks)

## Dependencies

- Task 1.2 (Folder Structure)
- Task 1.4 (UI Foundation - for layout components)

## Labels

`phase-1`, `ui`, `routing`, `high-priority`
