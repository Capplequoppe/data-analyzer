import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { DataType } from '@domain/data-management/value-objects';
import { createTableId } from '@domain/shared';

import type { ImportService, ImportPreview, ImportResult } from '@application/services';

import { ImportWizard } from '../ImportWizard';

describe('ImportWizard', () => {
  const mockOnClose = vi.fn();
  const mockOnComplete = vi.fn();
  const mockOnViewTable = vi.fn();

  const mockPreview: ImportPreview = {
    fileName: 'test.csv',
    fileSize: 1024,
    estimatedRows: 100,
    inferredSchema: {
      columns: [
        {
          name: 'name',
          inferredType: DataType.TEXT,
          nullable: false,
          confidence: 0.95,
          sampleValues: ['Alice', 'Bob'],
          alternativeTypes: [],
        },
        {
          name: 'age',
          inferredType: DataType.INTEGER,
          nullable: false,
          confidence: 0.85,
          sampleValues: ['30', '25'],
          alternativeTypes: [],
        },
      ],
    },
    sampleData: [
      { name: 'Alice', age: '30' },
      { name: 'Bob', age: '25' },
    ],
    warnings: [],
    delimiter: ',',
    hasHeader: true,
  };

  const mockTableId = createTableId('123e4567-e89b-4cd3-a456-426614174000');

  const mockResult: ImportResult = {
    success: true,
    tableId: mockTableId,
    rowsImported: 100,
    errors: [],
    warnings: [],
    duration: 1500,
  };

  const createMockImportService = (): ImportService =>
    ({
      previewImport: vi.fn().mockResolvedValue(mockPreview),
      executeImport: vi.fn().mockResolvedValue(mockResult),
    }) as unknown as ImportService;

  let mockImportService: ImportService;

  beforeEach(() => {
    vi.clearAllMocks();
    mockImportService = createMockImportService();
  });

  const createMockFile = (name: string = 'test.csv'): File => {
    return new File(['name,age\nAlice,30\nBob,25'], name, { type: 'text/csv' });
  };

  describe('Rendering', () => {
    it('should render wizard header', () => {
      render(<ImportWizard importService={mockImportService} />);

      expect(screen.getByText('Import Data')).toBeInTheDocument();
    });

    it('should render step indicator', () => {
      render(<ImportWizard importService={mockImportService} />);

      expect(screen.getByText('Select File')).toBeInTheDocument();
      expect(screen.getByText('Configure')).toBeInTheDocument();
      expect(screen.getByText('Import')).toBeInTheDocument();
      expect(screen.getByText('Complete')).toBeInTheDocument();
    });

    it('should start on step 1', () => {
      render(<ImportWizard importService={mockImportService} />);

      expect(screen.getByText(/drag and drop/i)).toBeInTheDocument();
    });

    it('should render close button when onClose provided', () => {
      render(<ImportWizard importService={mockImportService} onClose={mockOnClose} />);

      expect(screen.getAllByRole('button').some((btn) => btn.querySelector('svg'))).toBe(true);
    });
  });

  describe('Step 1: File Selection', () => {
    it('should show file upload component', () => {
      render(<ImportWizard importService={mockImportService} />);

      expect(screen.getByText(/drag and drop your csv file/i)).toBeInTheDocument();
    });

    it('should have disabled Next button initially', () => {
      render(<ImportWizard importService={mockImportService} />);

      const nextButton = screen.getByRole('button', { name: /next/i });
      expect(nextButton).toBeDisabled();
    });

    it('should enable Next button after file selection', async () => {
      render(<ImportWizard importService={mockImportService} />);

      const dropZone = screen.getByRole('button', { name: /upload csv file/i });
      const file = createMockFile();

      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: [file],
        },
      });

      await waitFor(() => {
        const nextButton = screen.getByRole('button', { name: /next/i });
        expect(nextButton).not.toBeDisabled();
      });
    });

    it('should call previewImport when file is selected', async () => {
      render(<ImportWizard importService={mockImportService} />);

      const dropZone = screen.getByRole('button', { name: /upload csv file/i });
      const file = createMockFile();

      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: [file],
        },
      });

      await waitFor(() => {
        expect(mockImportService.previewImport).toHaveBeenCalledWith(file);
      });
    });

    it('should show file info after selection', async () => {
      render(<ImportWizard importService={mockImportService} />);

      const dropZone = screen.getByRole('button', { name: /upload csv file/i });
      const file = createMockFile('customers.csv');

      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: [file],
        },
      });

      // After preview is loaded, file info should be shown
      await waitFor(() => {
        expect(screen.getByText('customers.csv')).toBeInTheDocument();
      });

      await waitFor(() => {
        // Check that the preview info is shown (rows and columns)
        expect(screen.getByText(/100 rows/)).toBeInTheDocument();
      });
    });

    it('should show error if preview fails', async () => {
      (mockImportService.previewImport as ReturnType<typeof vi.fn>).mockRejectedValue(
        new Error('Parse error')
      );

      render(<ImportWizard importService={mockImportService} />);

      const dropZone = screen.getByRole('button', { name: /upload csv file/i });
      const file = createMockFile();

      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: [file],
        },
      });

      await waitFor(() => {
        expect(screen.getByText('Parse error')).toBeInTheDocument();
      });
    });
  });

  describe('Step 2: Schema Configuration', () => {
    const setupStep2 = async () => {
      render(<ImportWizard importService={mockImportService} />);

      const dropZone = screen.getByRole('button', { name: /upload csv file/i });
      const file = createMockFile('customers.csv');

      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: [file],
        },
      });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /next/i })).not.toBeDisabled();
      });

      const nextButton = screen.getByRole('button', { name: /next/i });
      fireEvent.click(nextButton);

      await waitFor(() => {
        expect(screen.getByLabelText(/table name/i)).toBeInTheDocument();
      });
    };

    it('should show schema preview on step 2', async () => {
      await setupStep2();

      expect(screen.getByText('name')).toBeInTheDocument();
      expect(screen.getByText('age')).toBeInTheDocument();
    });

    it('should auto-fill table name from file name', async () => {
      await setupStep2();

      const tableNameInput = screen.getByLabelText(/table name/i);
      expect(tableNameInput).toHaveValue('customers');
    });

    it('should have Back button', async () => {
      await setupStep2();

      expect(screen.getByRole('button', { name: /back/i })).toBeInTheDocument();
    });

    it('should have Import button', async () => {
      await setupStep2();

      expect(screen.getByRole('button', { name: /import/i })).toBeInTheDocument();
    });

    it('should go back to step 1 when Back clicked', async () => {
      await setupStep2();

      const backButton = screen.getByRole('button', { name: /back/i });
      fireEvent.click(backButton);

      await waitFor(() => {
        expect(screen.getByText(/drag and drop/i)).toBeInTheDocument();
      });
    });
  });

  describe('Step 3: Import Progress', () => {
    const setupStep3 = async () => {
      render(<ImportWizard importService={mockImportService} />);

      // Step 1
      const dropZone = screen.getByRole('button', { name: /upload csv file/i });
      const file = createMockFile('customers.csv');

      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: [file],
        },
      });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /next/i })).not.toBeDisabled();
      });

      fireEvent.click(screen.getByRole('button', { name: /next/i }));

      // Step 2
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /import/i })).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: /import/i }));
    };

    it('should show progress indicator during import', async () => {
      // Make the import take time
      (mockImportService.executeImport as ReturnType<typeof vi.fn>).mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve(mockResult), 100))
      );

      await setupStep3();

      // Should show importing state
      await waitFor(() => {
        expect(screen.getByText(/importing/i)).toBeInTheDocument();
      });
    });

    it('should call executeImport with correct parameters', async () => {
      await setupStep3();

      await waitFor(() => {
        expect(mockImportService.executeImport).toHaveBeenCalledWith(
          expect.objectContaining({
            tableName: 'customers',
            columns: expect.arrayContaining([
              expect.objectContaining({ name: 'name', type: DataType.TEXT }),
              expect.objectContaining({ name: 'age', type: DataType.INTEGER }),
            ]),
          })
        );
      });
    });
  });

  describe('Step 4: Completion', () => {
    const setupCompletion = async () => {
      render(
        <ImportWizard
          importService={mockImportService}
          onClose={mockOnClose}
          onComplete={mockOnComplete}
          onViewTable={mockOnViewTable}
        />
      );

      // Step 1
      const dropZone = screen.getByRole('button', { name: /upload csv file/i });
      const file = createMockFile('customers.csv');

      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: [file],
        },
      });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /next/i })).not.toBeDisabled();
      });

      fireEvent.click(screen.getByRole('button', { name: /next/i }));

      // Step 2
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /import/i })).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: /import/i }));

      // Wait for completion
      await waitFor(() => {
        expect(screen.getByText(/import complete/i)).toBeInTheDocument();
      });
    };

    it('should show success message', async () => {
      await setupCompletion();

      expect(screen.getByText(/import complete/i)).toBeInTheDocument();
    });

    it('should show import stats', async () => {
      await setupCompletion();

      expect(screen.getByText('100')).toBeInTheDocument(); // rows imported
      expect(screen.getByText(/1\.5s/)).toBeInTheDocument(); // duration
    });

    it('should call onComplete callback', async () => {
      await setupCompletion();

      expect(mockOnComplete).toHaveBeenCalledWith(mockResult);
    });

    it('should have View Table button', async () => {
      await setupCompletion();

      expect(screen.getByRole('button', { name: /view table/i })).toBeInTheDocument();
    });

    it('should call onViewTable when View Table clicked', async () => {
      const user = userEvent.setup();
      await setupCompletion();

      const viewTableBtn = screen.getByRole('button', { name: /view table/i });
      await user.click(viewTableBtn);

      expect(mockOnViewTable).toHaveBeenCalledWith(mockTableId);
    });

    it('should have Import Another button', async () => {
      await setupCompletion();

      expect(screen.getByRole('button', { name: /import another/i })).toBeInTheDocument();
    });

    it('should reset wizard when Import Another clicked', async () => {
      const user = userEvent.setup();
      await setupCompletion();

      const importAnotherBtn = screen.getByRole('button', { name: /import another/i });
      await user.click(importAnotherBtn);

      await waitFor(() => {
        expect(screen.getByText(/drag and drop/i)).toBeInTheDocument();
      });
    });
  });

  describe('Error handling', () => {
    it('should show error and go back to step 2 on import failure', async () => {
      (mockImportService.executeImport as ReturnType<typeof vi.fn>).mockRejectedValue(
        new Error('Database error')
      );

      render(<ImportWizard importService={mockImportService} />);

      // Step 1
      const dropZone = screen.getByRole('button', { name: /upload csv file/i });
      const file = createMockFile();

      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: [file],
        },
      });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /next/i })).not.toBeDisabled();
      });

      fireEvent.click(screen.getByRole('button', { name: /next/i }));

      // Step 2
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /import/i })).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: /import/i }));

      // Should show error and return to step 2
      await waitFor(() => {
        expect(screen.getByText('Database error')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /import/i })).toBeInTheDocument();
      });
    });
  });

  describe('Cancel functionality', () => {
    it('should call onClose when Cancel clicked', async () => {
      render(<ImportWizard importService={mockImportService} onClose={mockOnClose} />);

      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      fireEvent.click(cancelButton);

      expect(mockOnClose).toHaveBeenCalled();
    });
  });
});
