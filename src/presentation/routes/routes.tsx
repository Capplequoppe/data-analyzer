/**
 * Application Routes
 *
 * Uses React.lazy for code splitting to improve initial load time.
 * Each page is loaded on-demand when the user navigates to it.
 */

import { lazy } from 'react';
import { Navigate, RouteObject } from 'react-router-dom';

import { NotFoundPage } from '@presentation/pages';

import { withSuspense } from './RouteLoadingFallback';

// ============================================================================
// Lazy-loaded Pages
// ============================================================================

// Dashboard pages
const DashboardsPage = lazy(() =>
  import('@presentation/pages/DashboardsPage').then((m) => ({ default: m.DashboardsPage }))
);
const DashboardViewPage = lazy(() =>
  import('@presentation/pages/DashboardViewPage').then((m) => ({ default: m.DashboardViewPage }))
);
const DashboardBuilderPage = lazy(() =>
  import('@presentation/pages/DashboardBuilderPage').then((m) => ({
    default: m.DashboardBuilderPage,
  }))
);

// Table pages
const TablesPage = lazy(() =>
  import('@presentation/pages/TablesPage').then((m) => ({ default: m.TablesPage }))
);
const TableDetailPage = lazy(() =>
  import('@presentation/pages/TableDetailPage').then((m) => ({ default: m.TableDetailPage }))
);
const SchemaPage = lazy(() =>
  import('@presentation/pages/SchemaPage').then((m) => ({ default: m.SchemaPage }))
);

// Query pages
const QueriesPage = lazy(() =>
  import('@presentation/pages/QueriesPage').then((m) => ({ default: m.QueriesPage }))
);
const QueryBuilderPage = lazy(() =>
  import('@presentation/pages/QueryBuilderPage').then((m) => ({ default: m.QueryBuilderPage }))
);

// Chart pages
const ChartsPage = lazy(() =>
  import('@presentation/pages/ChartsPage').then((m) => ({ default: m.ChartsPage }))
);
const ChartBuilderPage = lazy(() =>
  import('@presentation/pages/ChartBuilderPage').then((m) => ({ default: m.ChartBuilderPage }))
);

// Settings page
const SettingsPage = lazy(() =>
  import('@presentation/pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

// ============================================================================
// Route Configuration
// ============================================================================

export const routes: RouteObject[] = [
  {
    index: true,
    element: <Navigate to="/dashboards" replace />,
  },
  {
    path: 'dashboards',
    children: [
      {
        index: true,
        element: withSuspense(DashboardsPage),
      },
      {
        path: 'new',
        element: withSuspense(DashboardBuilderPage),
      },
      {
        path: ':id',
        element: withSuspense(DashboardViewPage),
      },
      {
        path: ':id/edit',
        element: withSuspense(DashboardBuilderPage),
      },
    ],
  },
  {
    path: 'tables',
    children: [
      {
        index: true,
        element: withSuspense(TablesPage),
      },
      {
        path: 'schema',
        element: withSuspense(SchemaPage),
      },
      {
        path: ':id',
        element: withSuspense(TableDetailPage),
      },
    ],
  },
  {
    path: 'queries',
    children: [
      {
        index: true,
        element: withSuspense(QueriesPage),
      },
      {
        path: 'new',
        element: withSuspense(QueryBuilderPage),
      },
      {
        path: ':id',
        element: withSuspense(QueryBuilderPage),
      },
    ],
  },
  {
    path: 'charts',
    children: [
      {
        index: true,
        element: withSuspense(ChartsPage),
      },
      {
        path: 'new',
        element: withSuspense(ChartBuilderPage),
      },
      {
        path: ':id',
        element: withSuspense(ChartBuilderPage),
      },
    ],
  },
  {
    path: 'settings',
    element: withSuspense(SettingsPage),
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
];
