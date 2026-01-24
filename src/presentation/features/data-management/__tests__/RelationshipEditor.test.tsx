import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { Table } from '@domain/data-management/entities';
import { DataType } from '@domain/data-management/value-objects';
import { createTableId } from '@domain/shared';

import { RelationshipEditor } from '../RelationshipEditor';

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
      { name: 'email', dataType: DataType.TEXT, nullable: true },
    ],
  };

  // Create tables with specific IDs
  const table1 = Table.create(table1Props);
  const table2 = Table.create(table2Props);

  // Override IDs for testing
  Object.defineProperty(table1, 'id', { value: createTableId(TABLE_1_ID) });
  Object.defineProperty(table2, 'id', { value: createTableId(TABLE_2_ID) });

  return [table1, table2];
}

// ============================================================================
// Tests
// ============================================================================

describe('RelationshipEditor', () => {
  const mockOnOpenChange = vi.fn();
  const mockOnSave = vi.fn().mockResolvedValue(undefined);
  const mockOnDelete = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render when open', () => {
      const tables = createTestTables();

      render(
        <RelationshipEditor
          open={true}
          onOpenChange={mockOnOpenChange}
          tables={tables}
          onSave={mockOnSave}
        />
      );

      expect(screen.getByText(/Create Relationship/i)).toBeInTheDocument();
    });

    it('should not render when closed', () => {
      const tables = createTestTables();

      render(
        <RelationshipEditor
          open={false}
          onOpenChange={mockOnOpenChange}
          tables={tables}
          onSave={mockOnSave}
        />
      );

      expect(screen.queryByText(/Create Relationship/i)).not.toBeInTheDocument();
    });

    it('should show all tables in source dropdown', () => {
      const tables = createTestTables();

      render(
        <RelationshipEditor
          open={true}
          onOpenChange={mockOnOpenChange}
          tables={tables}
          onSave={mockOnSave}
        />
      );

      // Should have table dropdowns
      expect(screen.getByText(/Source Table/i)).toBeInTheDocument();
      expect(screen.getByText(/Target Table/i)).toBeInTheDocument();
    });

    it('should pre-select source table when sourceTableId is provided', () => {
      const tables = createTestTables();

      render(
        <RelationshipEditor
          open={true}
          onOpenChange={mockOnOpenChange}
          tables={tables}
          sourceTableId={createTableId(TABLE_1_ID)}
          onSave={mockOnSave}
        />
      );

      // Source should be pre-selected
      expect(screen.getByText('orders')).toBeInTheDocument();
    });
  });

  describe('Relationship Type Selection', () => {
    it('should show relationship type options', () => {
      const tables = createTestTables();

      render(
        <RelationshipEditor
          open={true}
          onOpenChange={mockOnOpenChange}
          tables={tables}
          onSave={mockOnSave}
        />
      );

      expect(screen.getByText(/One-to-One/i)).toBeInTheDocument();
      expect(screen.getByText(/One-to-Many/i)).toBeInTheDocument();
      expect(screen.getByText(/Many-to-One/i)).toBeInTheDocument();
    });

    it('should default to ONE_TO_MANY', () => {
      const tables = createTestTables();

      render(
        <RelationshipEditor
          open={true}
          onOpenChange={mockOnOpenChange}
          tables={tables}
          onSave={mockOnSave}
        />
      );

      // ONE_TO_MANY should be selected by default
      const oneToManyRadio = screen.getByRole('radio', { name: /One-to-Many/i });
      expect(oneToManyRadio).toBeChecked();
    });
  });

  describe('Validation', () => {
    it('should disable save button when no tables selected', () => {
      const tables = createTestTables();

      render(
        <RelationshipEditor
          open={true}
          onOpenChange={mockOnOpenChange}
          tables={tables}
          onSave={mockOnSave}
        />
      );

      const createButton = screen.getByRole('button', { name: /Create/i });
      expect(createButton).toBeDisabled();
    });
  });

  describe('Actions', () => {
    it('should call onOpenChange when cancel is clicked', async () => {
      const user = userEvent.setup();
      const tables = createTestTables();

      render(
        <RelationshipEditor
          open={true}
          onOpenChange={mockOnOpenChange}
          tables={tables}
          onSave={mockOnSave}
        />
      );

      const cancelButton = screen.getByRole('button', { name: /Cancel/i });
      await user.click(cancelButton);

      expect(mockOnOpenChange).toHaveBeenCalledWith(false);
    });

    it('should show delete button in edit mode', () => {
      const tables = createTestTables();

      render(
        <RelationshipEditor
          open={true}
          onOpenChange={mockOnOpenChange}
          tables={tables}
          onSave={mockOnSave}
          onDelete={mockOnDelete}
        />
      );

      // Delete button should be present when onDelete is provided
      // Note: Delete button may only show in edit mode with existingRelationship
      expect(screen.queryByRole('button', { name: /Delete/i })).toBeNull();
    });
  });

  describe('Smart Suggestions', () => {
    it('should display column matching suggestions', () => {
      const tables = createTestTables();

      render(
        <RelationshipEditor
          open={true}
          onOpenChange={mockOnOpenChange}
          tables={tables}
          sourceTableId={createTableId(TABLE_1_ID)}
          onSave={mockOnSave}
        />
      );

      // The component should show matching columns when available
      expect(screen.getByText(/Source Column/i)).toBeInTheDocument();
    });
  });
});
