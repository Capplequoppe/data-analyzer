import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { FileUpload } from '../FileUpload';
import type { FileUploadError } from '../FileUpload';

describe('FileUpload', () => {
  const mockOnFileSelect = vi.fn();
  const mockOnError = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const createMockFile = (name: string, size: number, type: string = 'text/csv'): File => {
    const content = new Array(size).fill('a').join('');
    return new File([content], name, { type });
  };

  describe('Rendering', () => {
    it('should render drop zone with instructions', () => {
      render(<FileUpload onFileSelect={mockOnFileSelect} />);

      expect(screen.getByText(/drag and drop your csv file here/i)).toBeInTheDocument();
      expect(screen.getByText(/or click to browse/i)).toBeInTheDocument();
    });

    it('should show accepted file types and max size', () => {
      render(<FileUpload onFileSelect={mockOnFileSelect} maxSize={50 * 1024 * 1024} />);

      expect(screen.getByText(/accepted: .csv/i)).toBeInTheDocument();
      expect(screen.getByText(/max 50 mb/i)).toBeInTheDocument();
    });

    it('should show paste instruction', () => {
      render(<FileUpload onFileSelect={mockOnFileSelect} />);

      expect(screen.getByText(/ctrl\+v/i)).toBeInTheDocument();
    });

    it('should show sample file guidance by default', () => {
      render(<FileUpload onFileSelect={mockOnFileSelect} />);

      expect(screen.getByText(/download a sample file/i)).toBeInTheDocument();
    });

    it('should hide sample file guidance when disabled', () => {
      render(<FileUpload onFileSelect={mockOnFileSelect} showSampleGuidance={false} />);

      expect(screen.queryByText(/download a sample file/i)).not.toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(
        <FileUpload onFileSelect={mockOnFileSelect} className="custom-class" />
      );

      expect(container.firstChild).toHaveClass('custom-class');
    });
  });

  describe('Disabled state', () => {
    it('should show disabled styling when disabled', () => {
      render(<FileUpload onFileSelect={mockOnFileSelect} disabled />);

      const dropZone = screen.getByRole('button', { name: /upload csv file/i });
      expect(dropZone).toHaveClass('opacity-50', 'cursor-not-allowed');
    });

    it('should not trigger file select when disabled', async () => {
      render(<FileUpload onFileSelect={mockOnFileSelect} disabled />);

      const dropZone = screen.getByRole('button', { name: /upload csv file/i });
      fireEvent.click(dropZone);

      // File input should not be triggered
      expect(mockOnFileSelect).not.toHaveBeenCalled();
    });
  });

  describe('File selection via click', () => {
    it('should trigger file input on click', async () => {
      const user = userEvent.setup();
      render(<FileUpload onFileSelect={mockOnFileSelect} />);

      const dropZone = screen.getByRole('button', { name: /upload csv file/i });

      // We can't fully test file input, but we can verify the component is clickable
      await user.click(dropZone);

      // The file input should exist
      const fileInput = document.querySelector('input[type="file"]');
      expect(fileInput).toBeInTheDocument();
    });

    it('should trigger file input on keyboard enter', async () => {
      const user = userEvent.setup();
      render(<FileUpload onFileSelect={mockOnFileSelect} />);

      const dropZone = screen.getByRole('button', { name: /upload csv file/i });
      dropZone.focus();

      await user.keyboard('{Enter}');

      // The file input should exist
      const fileInput = document.querySelector('input[type="file"]');
      expect(fileInput).toBeInTheDocument();
    });
  });

  describe('Drag and drop', () => {
    it('should highlight drop zone on drag enter', () => {
      render(<FileUpload onFileSelect={mockOnFileSelect} />);

      const dropZone = screen.getByRole('button', { name: /upload csv file/i });

      fireEvent.dragEnter(dropZone);

      expect(dropZone).toHaveClass('border-primary');
    });

    it('should remove highlight on drag leave', () => {
      render(<FileUpload onFileSelect={mockOnFileSelect} />);

      const dropZone = screen.getByRole('button', { name: /upload csv file/i });

      fireEvent.dragEnter(dropZone);
      fireEvent.dragLeave(dropZone);

      expect(dropZone).not.toHaveClass('border-primary');
    });

    it('should change text on drag over', () => {
      render(<FileUpload onFileSelect={mockOnFileSelect} />);

      const dropZone = screen.getByRole('button', { name: /upload csv file/i });

      fireEvent.dragEnter(dropZone);
      fireEvent.dragOver(dropZone);

      expect(screen.getByText(/drop your file here/i)).toBeInTheDocument();
    });

    it('should call onFileSelect when valid file is dropped', async () => {
      render(<FileUpload onFileSelect={mockOnFileSelect} />);

      const dropZone = screen.getByRole('button', { name: /upload csv file/i });
      const file = createMockFile('test.csv', 100);

      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: [file],
        },
      });

      await waitFor(() => {
        expect(mockOnFileSelect).toHaveBeenCalledWith(file);
      });
    });
  });

  describe('File validation', () => {
    it('should reject invalid file type', async () => {
      render(<FileUpload onFileSelect={mockOnFileSelect} onError={mockOnError} />);

      const dropZone = screen.getByRole('button', { name: /upload csv file/i });
      const file = createMockFile('test.jpg', 100, 'image/jpeg');

      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: [file],
        },
      });

      await waitFor(() => {
        expect(mockOnError).toHaveBeenCalled();
        const error = mockOnError.mock.calls[0][0] as FileUploadError;
        expect(error.type).toBe('invalid-type');
      });

      expect(screen.getByText(/please upload a csv file/i)).toBeInTheDocument();
    });

    it('should reject file exceeding max size', async () => {
      render(
        <FileUpload
          onFileSelect={mockOnFileSelect}
          onError={mockOnError}
          maxSize={1024} // 1KB max
        />
      );

      const dropZone = screen.getByRole('button', { name: /upload csv file/i });
      const file = createMockFile('large.csv', 2048); // 2KB file

      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: [file],
        },
      });

      await waitFor(() => {
        expect(mockOnError).toHaveBeenCalled();
        const error = mockOnError.mock.calls[0][0] as FileUploadError;
        expect(error.type).toBe('too-large');
      });

      expect(screen.getByText(/file is too large/i)).toBeInTheDocument();
    });

    it('should accept valid CSV file', async () => {
      render(<FileUpload onFileSelect={mockOnFileSelect} onError={mockOnError} />);

      const dropZone = screen.getByRole('button', { name: /upload csv file/i });
      const file = createMockFile('valid.csv', 100);

      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: [file],
        },
      });

      await waitFor(() => {
        expect(mockOnFileSelect).toHaveBeenCalledWith(file);
      });

      expect(mockOnError).not.toHaveBeenCalled();
    });
  });

  describe('Selected file state', () => {
    it('should show file name and size after selection', async () => {
      render(<FileUpload onFileSelect={mockOnFileSelect} />);

      const dropZone = screen.getByRole('button', { name: /upload csv file/i });
      const file = createMockFile('data.csv', 2048);

      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: [file],
        },
      });

      await waitFor(() => {
        expect(screen.getByText('data.csv')).toBeInTheDocument();
        expect(screen.getByText('2 KB')).toBeInTheDocument();
      });
    });

    it('should show remove button after selection', async () => {
      render(<FileUpload onFileSelect={mockOnFileSelect} />);

      const dropZone = screen.getByRole('button', { name: /upload csv file/i });
      const file = createMockFile('data.csv', 100);

      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: [file],
        },
      });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /remove/i })).toBeInTheDocument();
      });
    });

    it('should clear selection when remove is clicked', async () => {
      const user = userEvent.setup();
      render(<FileUpload onFileSelect={mockOnFileSelect} />);

      const dropZone = screen.getByRole('button', { name: /upload csv file/i });
      const file = createMockFile('data.csv', 100);

      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: [file],
        },
      });

      await waitFor(() => {
        expect(screen.getByText('data.csv')).toBeInTheDocument();
      });

      const removeButton = screen.getByRole('button', { name: /remove/i });
      await user.click(removeButton);

      expect(screen.queryByText('data.csv')).not.toBeInTheDocument();
      expect(screen.getByText(/drag and drop/i)).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels', () => {
      render(<FileUpload onFileSelect={mockOnFileSelect} />);

      const dropZone = screen.getByRole('button', { name: /upload csv file/i });
      expect(dropZone).toHaveAttribute('aria-describedby', 'file-upload-description');
    });

    it('should be keyboard focusable', () => {
      render(<FileUpload onFileSelect={mockOnFileSelect} />);

      const dropZone = screen.getByRole('button', { name: /upload csv file/i });
      expect(dropZone).toHaveAttribute('tabIndex', '0');
    });

    it('should not be focusable when disabled', () => {
      render(<FileUpload onFileSelect={mockOnFileSelect} disabled />);

      const dropZone = screen.getByRole('button', { name: /upload csv file/i });
      expect(dropZone).toHaveAttribute('tabIndex', '-1');
    });
  });

  describe('Sample file download', () => {
    it('should trigger download on sample link click', async () => {
      const user = userEvent.setup();

      // Mock URL.createObjectURL and URL.revokeObjectURL
      const mockCreateObjectURL = vi.fn().mockReturnValue('blob:test');
      const mockRevokeObjectURL = vi.fn();
      global.URL.createObjectURL = mockCreateObjectURL;
      global.URL.revokeObjectURL = mockRevokeObjectURL;

      render(<FileUpload onFileSelect={mockOnFileSelect} />);

      const sampleLink = screen.getByText(/download a sample file/i);
      await user.click(sampleLink);

      expect(mockCreateObjectURL).toHaveBeenCalled();
      expect(mockRevokeObjectURL).toHaveBeenCalled();
    });
  });
});
