import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { Table } from '@domain/data-management/entities';
import { DataType } from '@domain/data-management/value-objects';

import { SchemaEditor } from '../SchemaEditor';

// ============================================================================
// Test Utilities
// ============================================================================

function createTestTable(): Table {
  return Table.create({
    name: 'test_table',
    columns: [
      { name: 'id', dataType: DataType.INTEGER, nullable: false },
      { name: 'name', dataType: DataType.TEXT, nullable: false },
      { name: 'email', dataType: DataType.TEXT, nullable: true },
    ],
  });
}

// ============================================================================
// Tests
// ============================================================================

describe('SchemaEditor', () => {
  const mockOnOpenChange = vi.fn();
  const mockOnSave = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render when open', () => {
      const table = createTestTable();

      render(
        <SchemaEditor
          open={true}
          onOpenChange={mockOnOpenChange}
          table={table}
          onSave={mockOnSave}
        />
      );

      expect(screen.getByText(/Edit Schema/i)).toBeInTheDocument();
    });

    it('should not render dialog content when closed', () => {
      const table = createTestTable();

      render(
        <SchemaEditor
          open={false}
          onOpenChange={mockOnOpenChange}
          table={table}
          onSave={mockOnSave}
        />
      );

      expect(screen.queryByText(/Edit Schema/i)).not.toBeInTheDocument();
    });

    it('should display all columns from the table', () => {
      const table = createTestTable();

      render(
        <SchemaEditor
          open={true}
          onOpenChange={mockOnOpenChange}
          table={table}
          onSave={mockOnSave}
        />
      );

      expect(screen.getByDisplayValue('id')).toBeInTheDocument();
      expect(screen.getByDisplayValue('name')).toBeInTheDocument();
      expect(screen.getByDisplayValue('email')).toBeInTheDocument();
    });

    it('should display table name in header', () => {
      const table = createTestTable();

      render(
        <SchemaEditor
          open={true}
          onOpenChange={mockOnOpenChange}
          table={table}
          onSave={mockOnSave}
        />
      );

      expect(screen.getByText(/test_table/i)).toBeInTheDocument();
    });
  });

  describe('Column Editing', () => {
    it('should allow editing column name', async () => {
      const user = userEvent.setup();
      const table = createTestTable();

      render(
        <SchemaEditor
          open={true}
          onOpenChange={mockOnOpenChange}
          table={table}
          onSave={mockOnSave}
        />
      );

      const nameInput = screen.getByDisplayValue('name');
      await user.clear(nameInput);
      await user.type(nameInput, 'full_name');

      expect(screen.getByDisplayValue('full_name')).toBeInTheDocument();
    });

    it('should show type selector for each column', () => {
      const table = createTestTable();

      render(
        <SchemaEditor
          open={true}
          onOpenChange={mockOnOpenChange}
          table={table}
          onSave={mockOnSave}
        />
      );

      // Find type selectors
      const typeSelectors = screen.getAllByRole('combobox');
      expect(typeSelectors.length).toBeGreaterThanOrEqual(3); // At least 3 columns
    });
  });

  describe('Buttons', () => {
    it('should have save, cancel, and reset buttons', () => {
      const table = createTestTable();

      render(
        <SchemaEditor
          open={true}
          onOpenChange={mockOnOpenChange}
          table={table}
          onSave={mockOnSave}
        />
      );

      // Check for buttons by text content
      expect(screen.getByText(/Save Changes/i)).toBeInTheDocument();
      expect(screen.getByText(/Cancel/i)).toBeInTheDocument();
      expect(screen.getByText(/Reset/i)).toBeInTheDocument();
    });

    it('should have save button disabled when no changes', () => {
      const table = createTestTable();

      render(
        <SchemaEditor
          open={true}
          onOpenChange={mockOnOpenChange}
          table={table}
          onSave={mockOnSave}
        />
      );

      const saveButton = screen.getByText(/Save Changes/i).closest('button');
      expect(saveButton).toBeDisabled();
    });
  });

  describe('Save and Cancel', () => {
    it('should enable save button when changes are made', async () => {
      const user = userEvent.setup();
      const table = createTestTable();

      render(
        <SchemaEditor
          open={true}
          onOpenChange={mockOnOpenChange}
          table={table}
          onSave={mockOnSave}
        />
      );

      const nameInput = screen.getByDisplayValue('name');
      await user.clear(nameInput);
      await user.type(nameInput, 'full_name');

      const saveButton = screen.getByText(/Save Changes/i).closest('button');
      await waitFor(() => {
        expect(saveButton).not.toBeDisabled();
      });
    });

    it('should call onOpenChange when cancel is clicked', async () => {
      const user = userEvent.setup();
      const table = createTestTable();

      render(
        <SchemaEditor
          open={true}
          onOpenChange={mockOnOpenChange}
          table={table}
          onSave={mockOnSave}
        />
      );

      const cancelButton = screen.getByText(/Cancel/i).closest('button');
      await user.click(cancelButton!);

      expect(mockOnOpenChange).toHaveBeenCalledWith(false);
    });
  });
});
