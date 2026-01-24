import { Navigate, RouteObject } from 'react-router-dom';

import {
  DashboardsPage,
  DashboardViewPage,
  DashboardBuilderPage,
  TablesPage,
  TableDetailPage,
  SchemaPage,
  QueriesPage,
  QueryBuilderPage,
  ChartsPage,
  ChartBuilderPage,
  SettingsPage,
  NotFoundPage,
} from '@presentation/pages';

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
        element: <DashboardsPage />,
      },
      {
        path: 'new',
        element: <DashboardBuilderPage />,
      },
      {
        path: ':id',
        element: <DashboardViewPage />,
      },
      {
        path: ':id/edit',
        element: <DashboardBuilderPage />,
      },
    ],
  },
  {
    path: 'tables',
    children: [
      {
        index: true,
        element: <TablesPage />,
      },
      {
        path: 'schema',
        element: <SchemaPage />,
      },
      {
        path: ':id',
        element: <TableDetailPage />,
      },
    ],
  },
  {
    path: 'queries',
    children: [
      {
        index: true,
        element: <QueriesPage />,
      },
      {
        path: 'new',
        element: <QueryBuilderPage />,
      },
      {
        path: ':id',
        element: <QueryBuilderPage />,
      },
    ],
  },
  {
    path: 'charts',
    children: [
      {
        index: true,
        element: <ChartsPage />,
      },
      {
        path: 'new',
        element: <ChartBuilderPage />,
      },
      {
        path: ':id',
        element: <ChartBuilderPage />,
      },
    ],
  },
  {
    path: 'settings',
    element: <SettingsPage />,
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
];
