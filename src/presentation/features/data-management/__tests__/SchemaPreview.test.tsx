import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import type { InferredSchema } from '@domain/data-management/services';
import { DataType } from '@domain/data-management/value-objects';

import { SchemaPreview } from '../SchemaPreview';

describe('SchemaPreview', () => {
  const mockOnChange = vi.fn();
  const mockOnTableNameChange = vi.fn();

  const defaultSchema: InferredSchema = {
    columns: [
      {
        name: 'name',
        inferredType: DataType.TEXT,
        nullable: false,
        confidence: 0.95,
        sampleValues: ['Alice', 'Bob', 'Charlie'],
        alternativeTypes: [],
      },
      {
        name: 'age',
        inferredType: DataType.INTEGER,
        nullable: false,
        confidence: 0.85,
        sampleValues: ['30', '25', '35'],
        alternativeTypes: [],
      },
      {
        name: 'active',
        inferredType: DataType.BOOLEAN,
        nullable: true,
        confidence: 0.6,
        sampleValues: ['true', 'false'],
        alternativeTypes: [],
      },
      {
        name: 'notes',
        inferredType: DataType.TEXT,
        nullable: true,
        confidence: 0.3,
        sampleValues: [''],
        alternativeTypes: [],
      },
    ],
  };

  const defaultSampleData = [
    { name: 'Alice', age: '30', active: 'true', notes: '' },
    { name: 'Bob', age: '25', active: 'false', notes: 'Some note' },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render table name input', () => {
      render(
        <SchemaPreview
          schema={defaultSchema}
          sampleData={defaultSampleData}
          onChange={mockOnChange}
          tableName="test_table"
          onTableNameChange={mockOnTableNameChange}
        />
      );

      const input = screen.getByLabelText(/table name/i);
      expect(input).toHaveValue('test_table');
    });

    it('should render all columns', () => {
      render(
        <SchemaPreview
          schema={defaultSchema}
          sampleData={defaultSampleData}
          onChange={mockOnChange}
          tableName="test_table"
          onTableNameChange={mockOnTableNameChange}
        />
      );

      expect(screen.getByText('name')).toBeInTheDocument();
      expect(screen.getByText('age')).toBeInTheDocument();
      expect(screen.getByText('active')).toBeInTheDocument();
      expect(screen.getByText('notes')).toBeInTheDocument();
    });

    it('should render confidence badges', () => {
      render(
        <SchemaPreview
          schema={defaultSchema}
          sampleData={defaultSampleData}
          onChange={mockOnChange}
          tableName="test_table"
          onTableNameChange={mockOnTableNameChange}
        />
      );

      // High confidence (>0.8)
      expect(screen.getAllByText('High')).toHaveLength(2);
      // Medium confidence (0.5-0.8)
      expect(screen.getByText('Medium')).toBeInTheDocument();
      // Low confidence (<0.5)
      expect(screen.getByText('Low')).toBeInTheDocument();
    });

    it('should render sample values', () => {
      render(
        <SchemaPreview
          schema={defaultSchema}
          sampleData={defaultSampleData}
          onChange={mockOnChange}
          tableName="test_table"
          onTableNameChange={mockOnTableNameChange}
        />
      );

      expect(screen.getByText('"Alice"')).toBeInTheDocument();
      expect(screen.getByText('30')).toBeInTheDocument();
    });

    it('should render action buttons', () => {
      render(
        <SchemaPreview
          schema={defaultSchema}
          sampleData={defaultSampleData}
          onChange={mockOnChange}
          tableName="test_table"
          onTableNameChange={mockOnTableNameChange}
        />
      );

      expect(screen.getByRole('button', { name: /reset to inferred/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /select all/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /select none/i })).toBeInTheDocument();
    });
  });

  describe('Table name validation', () => {
    it('should show error for empty table name', async () => {
      const user = userEvent.setup();

      render(
        <SchemaPreview
          schema={defaultSchema}
          sampleData={defaultSampleData}
          onChange={mockOnChange}
          tableName="test"
          onTableNameChange={mockOnTableNameChange}
        />
      );

      const input = screen.getByLabelText(/table name/i);
      await user.clear(input);

      await waitFor(() => {
        expect(screen.getByText(/table name is required/i)).toBeInTheDocument();
      });
    });

    it('should show error for invalid table name', async () => {
      const user = userEvent.setup();

      render(
        <SchemaPreview
          schema={defaultSchema}
          sampleData={defaultSampleData}
          onChange={mockOnChange}
          tableName="test"
          onTableNameChange={mockOnTableNameChange}
        />
      );

      const input = screen.getByLabelText(/table name/i);
      await user.clear(input);
      await user.type(input, '123invalid');

      await waitFor(() => {
        expect(screen.getByText(/must start with a letter/i)).toBeInTheDocument();
      });
    });

    it('should call checkTableExists if provided', async () => {
      const checkTableExists = vi.fn().mockResolvedValue(true);
      const user = userEvent.setup();

      render(
        <SchemaPreview
          schema={defaultSchema}
          sampleData={defaultSampleData}
          onChange={mockOnChange}
          tableName="test"
          onTableNameChange={mockOnTableNameChange}
          checkTableExists={checkTableExists}
        />
      );

      const input = screen.getByLabelText(/table name/i);
      await user.clear(input);
      await user.type(input, 'existing');

      await waitFor(() => {
        expect(checkTableExists).toHaveBeenCalledWith('existing');
        expect(screen.getByText(/already exists/i)).toBeInTheDocument();
      });
    });
  });

  describe('Column inclusion', () => {
    it('should toggle column inclusion', async () => {
      const user = userEvent.setup();

      render(
        <SchemaPreview
          schema={defaultSchema}
          sampleData={defaultSampleData}
          onChange={mockOnChange}
          tableName="test_table"
          onTableNameChange={mockOnTableNameChange}
        />
      );

      const checkbox = screen.getByRole('checkbox', { name: /include name/i });
      await user.click(checkbox);

      expect(mockOnChange).toHaveBeenCalledWith(
        expect.objectContaining({
          columns: expect.arrayContaining([
            expect.objectContaining({ originalName: 'name', included: false }),
          ]),
        })
      );
    });

    it('should select all columns', async () => {
      const user = userEvent.setup();

      render(
        <SchemaPreview
          schema={defaultSchema}
          sampleData={defaultSampleData}
          onChange={mockOnChange}
          tableName="test_table"
          onTableNameChange={mockOnTableNameChange}
        />
      );

      // First exclude one column
      const checkbox = screen.getByRole('checkbox', { name: /include name/i });
      await user.click(checkbox);

      // Then select all
      const selectAllBtn = screen.getByRole('button', { name: /select all/i });
      await user.click(selectAllBtn);

      await waitFor(() => {
        expect(mockOnChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            columns: expect.arrayContaining([
              expect.objectContaining({ included: true }),
              expect.objectContaining({ included: true }),
              expect.objectContaining({ included: true }),
              expect.objectContaining({ included: true }),
            ]),
          })
        );
      });
    });

    it('should select no columns', async () => {
      const user = userEvent.setup();

      render(
        <SchemaPreview
          schema={defaultSchema}
          sampleData={defaultSampleData}
          onChange={mockOnChange}
          tableName="test_table"
          onTableNameChange={mockOnTableNameChange}
        />
      );

      const selectNoneBtn = screen.getByRole('button', { name: /select none/i });
      await user.click(selectNoneBtn);

      await waitFor(() => {
        expect(mockOnChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            columns: expect.arrayContaining([
              expect.objectContaining({ included: false }),
              expect.objectContaining({ included: false }),
              expect.objectContaining({ included: false }),
              expect.objectContaining({ included: false }),
            ]),
          })
        );
      });
    });

    it('should show warning when no columns selected', async () => {
      const user = userEvent.setup();

      render(
        <SchemaPreview
          schema={defaultSchema}
          sampleData={defaultSampleData}
          onChange={mockOnChange}
          tableName="test_table"
          onTableNameChange={mockOnTableNameChange}
        />
      );

      const selectNoneBtn = screen.getByRole('button', { name: /select none/i });
      await user.click(selectNoneBtn);

      await waitFor(() => {
        expect(screen.getByText(/select at least one column/i)).toBeInTheDocument();
      });
    });
  });

  describe('Column type change', () => {
    it('should render type selectors for each column', () => {
      render(
        <SchemaPreview
          schema={defaultSchema}
          sampleData={defaultSampleData}
          onChange={mockOnChange}
          tableName="test_table"
          onTableNameChange={mockOnTableNameChange}
        />
      );

      // Find all type selectors
      const typeSelectors = screen.getAllByRole('combobox');
      expect(typeSelectors).toHaveLength(4); // One for each column

      // Verify the selectors show correct types
      expect(typeSelectors[0]).toHaveTextContent(/text/i);
      expect(typeSelectors[1]).toHaveTextContent(/integer/i);
      expect(typeSelectors[2]).toHaveTextContent(/boolean/i);
      expect(typeSelectors[3]).toHaveTextContent(/text/i);
    });
  });

  describe('Column name editing', () => {
    it('should allow editing column name on click', async () => {
      const user = userEvent.setup();

      render(
        <SchemaPreview
          schema={defaultSchema}
          sampleData={defaultSampleData}
          onChange={mockOnChange}
          tableName="test_table"
          onTableNameChange={mockOnTableNameChange}
        />
      );

      // Click on column name to edit
      const columnName = screen.getByText('name');
      await user.click(columnName);

      // Should show input
      const input = screen.getByDisplayValue('name');
      await user.clear(input);
      await user.type(input, 'customer_name');

      // Blur to save
      fireEvent.blur(input);

      await waitFor(() => {
        expect(mockOnChange).toHaveBeenCalledWith(
          expect.objectContaining({
            columns: expect.arrayContaining([
              expect.objectContaining({ originalName: 'name', name: 'customer_name' }),
            ]),
          })
        );
      });
    });
  });

  describe('Reset functionality', () => {
    it('should reset all changes to inferred values', async () => {
      const user = userEvent.setup();

      render(
        <SchemaPreview
          schema={defaultSchema}
          sampleData={defaultSampleData}
          onChange={mockOnChange}
          tableName="test_table"
          onTableNameChange={mockOnTableNameChange}
        />
      );

      // Make some changes
      const selectNoneBtn = screen.getByRole('button', { name: /select none/i });
      await user.click(selectNoneBtn);

      // Reset
      const resetBtn = screen.getByRole('button', { name: /reset to inferred/i });
      await user.click(resetBtn);

      await waitFor(() => {
        expect(mockOnChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            columns: expect.arrayContaining([
              expect.objectContaining({ included: true, type: DataType.TEXT }),
              expect.objectContaining({ included: true, type: DataType.INTEGER }),
              expect.objectContaining({ included: true, type: DataType.BOOLEAN }),
              expect.objectContaining({ included: true, type: DataType.TEXT }),
            ]),
          })
        );
      });
    });
  });
});
