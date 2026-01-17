import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';

import './index.css';
import { MainLayout } from '@presentation/layouts';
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
    <RouterProvider router={router} />
  </StrictMode>
);
