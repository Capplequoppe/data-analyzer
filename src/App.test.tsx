import { describe, it, expect } from 'vitest';

import App from './App';
import { screen } from './test/test-utils';
import { renderWithProviders } from './test/test-utils';

describe('App', () => {
  it('renders the application title', () => {
    renderWithProviders(<App />);

    expect(screen.getByText('Data Lens')).toBeInTheDocument();
  });

  it('renders the description text', () => {
    renderWithProviders(<App />);

    expect(
      screen.getByText(/Browser-based data analysis tool powered by DuckDB/i)
    ).toBeInTheDocument();
  });

  it('displays entity and value object verification', () => {
    renderWithProviders(<App />);

    // Verify the Entity and ValueObject classes are working
    // Text is split across elements, so we check for individual parts
    expect(screen.getByText('Entity ID:')).toBeInTheDocument();
    expect(screen.getByText('test-id')).toBeInTheDocument();
    expect(screen.getByText('Value:')).toBeInTheDocument();
    expect(screen.getByText('test')).toBeInTheDocument();
  });
});
