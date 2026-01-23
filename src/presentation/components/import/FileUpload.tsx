import { FileText, Upload, X, AlertCircle } from 'lucide-react';
import { useCallback, useRef, useState, useEffect, type DragEvent, type ChangeEvent } from 'react';

import { cn } from '@/shared/utils/index';

import { Button } from '@presentation/components/ui/button';
import { Progress } from '@presentation/components/ui/progress';

// ============================================================================
// Types
// ============================================================================

export type FileUploadErrorType = 'invalid-type' | 'too-large' | 'read-error';

export interface FileUploadError {
  type: FileUploadErrorType;
  message: string;
  file?: File;
}

export interface FileUploadProps {
  /** Callback when a valid file is selected */
  onFileSelect: (file: File) => void;
  /** Callback when an error occurs */
  onError?: (error: FileUploadError) => void;
  /** Accepted MIME types (default: ".csv,text/csv,application/csv") */
  accept?: string;
  /** Maximum file size in bytes (default: 100MB) */
  maxSize?: number;
  /** Whether the component is disabled */
  disabled?: boolean;
  /** Additional CSS classes */
  className?: string;
  /** Whether to show sample file guidance */
  showSampleGuidance?: boolean;
}

// ============================================================================
// Constants
// ============================================================================

const DEFAULT_ACCEPT = '.csv,text/csv,application/csv,text/plain';
const DEFAULT_MAX_SIZE = 100 * 1024 * 1024; // 100MB

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Format file size for display
 */
function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

/**
 * Validate file type
 */
function isValidFileType(file: File, accept: string): boolean {
  const acceptedTypes = accept.split(',').map((t) => t.trim().toLowerCase());

  // Check extension
  const extension = `.${file.name.split('.').pop()?.toLowerCase()}`;
  if (acceptedTypes.some((t) => t === extension)) {
    return true;
  }

  // Check MIME type
  const mimeType = file.type.toLowerCase();
  if (acceptedTypes.some((t) => t === mimeType)) {
    return true;
  }

  // Check partial MIME match (e.g., "text/*")
  return acceptedTypes.some((t) => {
    if (t.endsWith('/*')) {
      const baseType = t.slice(0, -2);
      return mimeType.startsWith(baseType);
    }
    return false;
  });
}

// ============================================================================
// Component
// ============================================================================

export function FileUpload({
  onFileSelect,
  onError,
  accept = DEFAULT_ACCEPT,
  maxSize = DEFAULT_MAX_SIZE,
  disabled = false,
  className,
  showSampleGuidance = true,
}: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<FileUploadError | null>(null);
  const [readProgress, setReadProgress] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);

  // Handle paste events for clipboard support
  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      if (disabled) return;

      const clipboardData = event.clipboardData;
      if (!clipboardData) return;

      // Check for files first
      const files = clipboardData.files;
      if (files.length > 0) {
        handleFile(files[0]);
        return;
      }

      // Check for text content and convert to file
      const text = clipboardData.getData('text/plain');
      if (text && text.includes(',')) {
        // Looks like CSV content
        const blob = new Blob([text], { type: 'text/csv' });
        const file = new File([blob], 'pasted-data.csv', { type: 'text/csv' });
        handleFile(file);
      }
    };

    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disabled]);

  /**
   * Handle a selected file
   */
  const handleFile = useCallback(
    (file: File) => {
      setError(null);

      // Validate file type
      if (!isValidFileType(file, accept)) {
        const err: FileUploadError = {
          type: 'invalid-type',
          message: 'Please upload a CSV file.',
          file,
        };
        setError(err);
        onError?.(err);
        return;
      }

      // Validate file size
      if (file.size > maxSize) {
        const err: FileUploadError = {
          type: 'too-large',
          message: `File is too large. Maximum size is ${formatFileSize(maxSize)}.`,
          file,
        };
        setError(err);
        onError?.(err);
        return;
      }

      // For large files, show read progress
      if (file.size > 1024 * 1024) {
        setReadProgress(0);
        const reader = new FileReader();
        reader.onprogress = (event) => {
          if (event.lengthComputable) {
            setReadProgress(Math.round((event.loaded / event.total) * 100));
          }
        };
        reader.onload = () => {
          setReadProgress(null);
          setSelectedFile(file);
          onFileSelect(file);
        };
        reader.onerror = () => {
          setReadProgress(null);
          const err: FileUploadError = {
            type: 'read-error',
            message: 'Failed to read file. Please try again.',
            file,
          };
          setError(err);
          onError?.(err);
        };
        reader.readAsArrayBuffer(file);
      } else {
        setSelectedFile(file);
        onFileSelect(file);
      }
    },
    [accept, maxSize, onFileSelect, onError]
  );

  /**
   * Handle drag enter
   */
  const handleDragEnter = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      event.stopPropagation();
      if (!disabled) {
        setIsDragging(true);
      }
    },
    [disabled]
  );

  /**
   * Handle drag leave
   */
  const handleDragLeave = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();

    // Only set isDragging to false if we're leaving the drop zone entirely
    const relatedTarget = event.relatedTarget as Node | null;
    if (!dropZoneRef.current?.contains(relatedTarget)) {
      setIsDragging(false);
    }
  }, []);

  /**
   * Handle drag over
   */
  const handleDragOver = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      event.stopPropagation();
      if (!disabled) {
        setIsDragging(true);
      }
    },
    [disabled]
  );

  /**
   * Handle drop
   */
  const handleDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      event.stopPropagation();
      setIsDragging(false);

      if (disabled) return;

      const files = event.dataTransfer.files;
      if (files.length > 0) {
        handleFile(files[0]);
      }
    },
    [disabled, handleFile]
  );

  /**
   * Handle click to browse
   */
  const handleClick = useCallback(() => {
    if (!disabled && fileInputRef.current) {
      fileInputRef.current.click();
    }
  }, [disabled]);

  /**
   * Handle file input change
   */
  const handleInputChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const files = event.target.files;
      if (files && files.length > 0) {
        handleFile(files[0]);
      }
      // Reset input so same file can be selected again
      event.target.value = '';
    },
    [handleFile]
  );

  /**
   * Handle remove file
   */
  const handleRemove = useCallback(() => {
    setSelectedFile(null);
    setError(null);
  }, []);

  /**
   * Handle keyboard navigation
   */
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handleClick();
      }
    },
    [handleClick]
  );

  // Render selected file state
  if (selectedFile && !error) {
    return (
      <div
        className={cn(
          'relative rounded-lg border-2 border-solid border-border bg-muted/30 p-4',
          className
        )}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <FileText className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{selectedFile.name}</p>
            <p className="text-xs text-muted-foreground">{formatFileSize(selectedFile.size)}</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRemove}
            className="text-muted-foreground hover:text-destructive"
            aria-label="Remove file"
          >
            <X className="h-4 w-4" />
            <span className="ml-1">Remove</span>
          </Button>
        </div>
      </div>
    );
  }

  // Render progress state
  if (readProgress !== null) {
    return (
      <div
        className={cn(
          'relative rounded-lg border-2 border-dashed border-border bg-muted/30 p-8',
          className
        )}
      >
        <div className="flex flex-col items-center gap-4">
          <div className="text-sm text-muted-foreground">Reading file...</div>
          <Progress value={readProgress} className="w-full max-w-xs" />
          <div className="text-xs text-muted-foreground">{readProgress}%</div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('relative', className)}>
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={handleInputChange}
        disabled={disabled}
        className="sr-only"
        aria-hidden="true"
        tabIndex={-1}
      />

      {/* Drop zone */}
      <div
        ref={dropZoneRef}
        role="button"
        tabIndex={disabled ? -1 : 0}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        aria-label="Upload CSV file"
        aria-describedby="file-upload-description"
        className={cn(
          'relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 transition-colors',
          'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          isDragging && 'border-solid border-primary bg-primary/5',
          error && 'border-destructive bg-destructive/5',
          disabled && 'cursor-not-allowed opacity-50',
          !isDragging &&
            !error &&
            !disabled &&
            'border-border hover:border-primary/50 hover:bg-muted/50'
        )}
      >
        {/* Icon */}
        {error ? (
          <AlertCircle className="h-10 w-10 text-destructive mb-4" />
        ) : (
          <Upload className="h-10 w-10 text-muted-foreground mb-4" />
        )}

        {/* Text */}
        {error ? (
          <div className="text-center">
            <p className="text-sm font-medium text-destructive">{error.message}</p>
            <p className="text-xs text-muted-foreground mt-1">Click or drop to try again</p>
          </div>
        ) : (
          <div id="file-upload-description" className="text-center">
            <p className="text-sm font-medium">
              {isDragging ? 'Drop your file here' : 'Drag and drop your CSV file here'}
            </p>
            <p className="text-xs text-muted-foreground mt-1">or click to browse</p>
            <p className="text-xs text-muted-foreground mt-2">
              Accepted: .csv (max {formatFileSize(maxSize)})
            </p>
            <p className="text-xs text-muted-foreground">
              You can also paste CSV content with Ctrl+V / Cmd+V
            </p>
          </div>
        )}
      </div>

      {/* Sample guidance */}
      {showSampleGuidance && !error && (
        <div className="mt-3 text-center">
          <p className="text-xs text-muted-foreground">
            New to CSV files?{' '}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                // Create and download a sample CSV
                const sampleContent =
                  'name,email,age,active\nJohn Doe,john@example.com,30,true\nJane Smith,jane@example.com,25,false';
                const blob = new Blob([sampleContent], { type: 'text/csv' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'sample.csv';
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="text-primary hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Download a sample file
            </button>
          </p>
        </div>
      )}
    </div>
  );
}
