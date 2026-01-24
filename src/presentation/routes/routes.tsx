import { Navigate, RouteObject } from 'react-router-dom';

import {
  DashboardsPage,
  DashboardViewPage,
  TablesPage,
  TableDetailPage,
  SchemaPage,
  QueriesPage,
  QueryBuilderPage,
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
        path: ':id',
        element: <DashboardViewPage />,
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
    path: 'settings',
    element: <SettingsPage />,
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
];
