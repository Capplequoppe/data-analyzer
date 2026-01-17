import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect } from 'vitest';

import { MainLayout } from '@presentation/layouts';
import {
  DashboardsPage,
  TablesPage,
  QueriesPage,
  SettingsPage,
  NotFoundPage,
} from '@presentation/pages';

import { screen, render } from './test/test-utils';

function TestApp({ initialRoute = '/dashboards' }: { initialRoute?: string }): React.ReactElement {
  return (
    <MemoryRouter initialEntries={[initialRoute]}>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route path="dashboards" element={<DashboardsPage />} />
          <Route path="tables" element={<TablesPage />} />
          <Route path="queries" element={<QueriesPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe('App Navigation', () => {
  it('renders the application title', () => {
    render(<TestApp />);

    expect(screen.getByText('Data Lens')).toBeInTheDocument();
  });

  it('renders the dashboards page at /dashboards', () => {
    render(<TestApp initialRoute="/dashboards" />);

    expect(screen.getByRole('heading', { name: 'Dashboards' })).toBeInTheDocument();
  });

  it('renders the tables page at /tables', () => {
    render(<TestApp initialRoute="/tables" />);

    expect(screen.getByRole('heading', { name: 'Tables' })).toBeInTheDocument();
  });

  it('renders the queries page at /queries', () => {
    render(<TestApp initialRoute="/queries" />);

    expect(screen.getByRole('heading', { name: 'Queries' })).toBeInTheDocument();
  });

  it('renders the settings page at /settings', () => {
    render(<TestApp initialRoute="/settings" />);

    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();
  });

  it('renders the 404 page for unknown routes', () => {
    render(<TestApp initialRoute="/unknown-route" />);

    expect(screen.getByText('Page Not Found')).toBeInTheDocument();
  });

  it('displays navigation links in sidebar', () => {
    render(<TestApp />);

    expect(screen.getByRole('link', { name: 'Dashboards' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Tables' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Queries' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Settings' })).toBeInTheDocument();
  });
});
