import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { Table, Relationship } from '@domain/data-management/entities';
import { DataType, RelationshipType } from '@domain/data-management/value-objects';
import { createTableId } from '@domain/shared';

import { SchemaDiagram } from '../SchemaDiagram';

// ============================================================================
// Mocks
// ============================================================================

// Mock ResizeObserver
class ResizeObserverMock {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}
global.ResizeObserver = ResizeObserverMock as unknown as typeof ResizeObserver;

// Mock IntersectionObserver
class IntersectionObserverMock {
  constructor(_callback: IntersectionObserverCallback) {
    // Just store callback for potential use
  }
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}
global.IntersectionObserver = IntersectionObserverMock as unknown as typeof IntersectionObserver;

// ============================================================================
// Test Utilities
// ============================================================================

const TABLE_1_ID = '11111111-1111-4111-8111-111111111111';
const TABLE_2_ID = '22222222-2222-4222-8222-222222222222';

function createTestTables(): Table[] {
  const table1Props = {
    name: 'orders',
    columns: [
      { name: 'order_id', dataType: DataType.INTEGER, nullable: false },
      { name: 'customer_id', dataType: DataType.INTEGER, nullable: false },
      { name: 'amount', dataType: DataType.DECIMAL, nullable: true },
    ],
  };

  const table2Props = {
    name: 'customers',
    columns: [
      { name: 'customer_id', dataType: DataType.INTEGER, nullable: false },
      { name: 'name', dataType: DataType.TEXT, nullable: false },
    ],
  };

  const table1 = Table.create(table1Props);
  const table2 = Table.create(table2Props);

  // Override IDs for testing
  Object.defineProperty(table1, 'id', { value: createTableId(TABLE_1_ID) });
  Object.defineProperty(table2, 'id', { value: createTableId(TABLE_2_ID) });

  return [table1, table2];
}

function createTestRelationship(): Relationship {
  return Relationship.create({
    name: 'order_customer',
    sourceTableId: createTableId(TABLE_1_ID),
    sourceColumnName: 'customer_id',
    targetTableId: createTableId(TABLE_2_ID),
    targetColumnName: 'customer_id',
    type: RelationshipType.ONE_TO_MANY,
  });
}

// Wrapper component for tests
function TestWrapper({ children }: { children: React.ReactNode }): React.ReactElement {
  return <MemoryRouter>{children}</MemoryRouter>;
}

// ============================================================================
// Tests
// ============================================================================

describe('SchemaDiagram', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Empty State', () => {
    it('should show empty state message when no tables exist', () => {
      render(
        <TestWrapper>
          <SchemaDiagram tables={[]} relationships={[]} />
        </TestWrapper>
      );

      expect(screen.getByText(/No Tables Yet/i)).toBeInTheDocument();
    });

    it('should show link to import data in empty state', () => {
      render(
        <TestWrapper>
          <SchemaDiagram tables={[]} relationships={[]} />
        </TestWrapper>
      );

      expect(screen.getByRole('button', { name: /Go to Tables/i })).toBeInTheDocument();
    });
  });

  describe('With Tables', () => {
    it('should render the diagram container', () => {
      const tables = createTestTables();

      render(
        <TestWrapper>
          <SchemaDiagram tables={tables} relationships={[]} />
        </TestWrapper>
      );

      // The ReactFlow container should be present
      expect(document.querySelector('.react-flow')).toBeInTheDocument();
    });

    it('should render search input', () => {
      const tables = createTestTables();

      render(
        <TestWrapper>
          <SchemaDiagram tables={tables} relationships={[]} />
        </TestWrapper>
      );

      expect(screen.getByPlaceholderText(/Search tables/i)).toBeInTheDocument();
    });

    it('should render control buttons', () => {
      const tables = createTestTables();

      render(
        <TestWrapper>
          <SchemaDiagram tables={tables} relationships={[]} />
        </TestWrapper>
      );

      // Should have zoom and layout controls
      expect(document.querySelectorAll('button').length).toBeGreaterThan(0);
    });
  });

  describe('With Relationships', () => {
    it('should render with relationships', () => {
      const tables = createTestTables();
      const relationships = [createTestRelationship()];

      render(
        <TestWrapper>
          <SchemaDiagram tables={tables} relationships={relationships} />
        </TestWrapper>
      );

      // The diagram should render without errors
      expect(document.querySelector('.react-flow')).toBeInTheDocument();
    });
  });

  describe('Minimap', () => {
    it('should show minimap when more than 6 tables exist', () => {
      // Create 7 tables
      const tables: Table[] = [];
      for (let i = 0; i < 7; i++) {
        const table = Table.create({
          name: `table_${i}`,
          columns: [{ name: 'id', dataType: DataType.INTEGER, nullable: false }],
        });
        tables.push(table);
      }

      render(
        <TestWrapper>
          <SchemaDiagram tables={tables} relationships={[]} />
        </TestWrapper>
      );

      // Minimap should be present
      expect(document.querySelector('.react-flow__minimap')).toBeInTheDocument();
    });
  });

  describe('Custom className', () => {
    it('should apply custom className', () => {
      const tables = createTestTables();

      render(
        <TestWrapper>
          <SchemaDiagram tables={tables} relationships={[]} className="custom-class" />
        </TestWrapper>
      );

      const container = document.querySelector('.custom-class');
      expect(container).toBeInTheDocument();
    });
  });
});
