import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';

import './index.css';
import { AppErrorBoundary } from '@presentation/components/error';
import { MainLayout } from '@presentation/layouts';
import { QueryProvider } from '@presentation/providers';
import { routes } from '@presentation/routes';

const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    children: routes,
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <QueryProvider>
        <RouterProvider router={router} />
      </QueryProvider>
    </AppErrorBoundary>
  </StrictMode>
);
