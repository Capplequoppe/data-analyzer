import {
  Check,
  AlertCircle,
  Loader2,
  X,
  FileText,
  ArrowRight,
  RotateCcw,
  StopCircle,
  Zap,
} from 'lucide-react';
import { useState, useCallback, useMemo, useRef } from 'react';

import { cn } from '@/shared/utils/index';

import type {
  ImportPreview,
  ImportProgress,
  ImportResult,
  ImportService,
} from '@application/services';

import { FileUpload } from '@presentation/components/import';
import { Button } from '@presentation/components/ui/button';
import { Progress } from '@presentation/components/ui/progress';

import { SchemaPreview } from './SchemaPreview';
import type { EditedSchema } from './SchemaPreview';

// ============================================================================
// Types
// ============================================================================

type WizardStep = 1 | 2 | 3 | 4;

interface ImportWizardState {
  currentStep: WizardStep;
  file: File | null;
  preview: ImportPreview | null;
  editedSchema: EditedSchema | null;
  tableName: string;
  importProgress: ImportProgress | null;
  importResult: ImportResult | null;
  error: string | null;
  isLoading: boolean;
  importStartTime: number | null;
}

export interface ImportWizardProps {
  /** Import service instance */
  importService: ImportService;
  /** Check if table name exists */
  checkTableExists?: (name: string) => Promise<boolean>;
  /** Callback when wizard is closed */
  onClose?: () => void;
  /** Callback when import completes successfully */
  onComplete?: (result: ImportResult) => void;
  /** Callback to navigate to table view */
  onViewTable?: (tableId: string) => void;
  /** Additional CSS classes */
  className?: string;
}

// ============================================================================
// Constants
// ============================================================================

const STEP_LABELS = ['Select File', 'Configure', 'Import', 'Complete'];

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Format duration in milliseconds to human readable string
 */
function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  const seconds = ms / 1000;
  if (seconds < 60) return `${seconds.toFixed(1)}s`;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.round(seconds % 60);
  return `${minutes}m ${remainingSeconds}s`;
}

/**
 * Format number with thousands separator
 */
function formatNumber(num: number): string {
  return num.toLocaleString();
}

/**
 * Estimate processing time based on file size
 * Assumes ~5MB/s processing speed as a conservative estimate
 */
function estimateProcessingTime(fileSize: number): string | null {
  const BYTES_PER_SECOND = 5 * 1024 * 1024; // 5 MB/s conservative estimate
  const MINIMUM_SIZE_FOR_ESTIMATE = 1 * 1024 * 1024; // Only show for files > 1MB

  if (fileSize < MINIMUM_SIZE_FOR_ESTIMATE) {
    return null;
  }

  const seconds = Math.ceil(fileSize / BYTES_PER_SECOND);

  if (seconds < 60) {
    return `~${seconds} seconds`;
  }

  const minutes = Math.ceil(seconds / 60);
  return `~${minutes} minute${minutes > 1 ? 's' : ''}`;
}

/**
 * Format file size to human readable string
 */
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Generate table name from file name
 */
function generateTableName(fileName: string): string {
  // Remove extension
  const baseName = fileName.replace(/\.[^.]+$/, '');
  // Convert to snake_case
  return baseName
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/([a-z])([A-Z])/g, '$1_$2')
    .toLowerCase()
    .replace(/^_|_$/g, '');
}

// ============================================================================
// Component
// ============================================================================

export function ImportWizard({
  importService,
  checkTableExists,
  onClose,
  onComplete,
  onViewTable,
  className,
}: ImportWizardProps) {
  const [state, setState] = useState<ImportWizardState>({
    currentStep: 1,
    file: null,
    preview: null,
    editedSchema: null,
    tableName: '',
    importProgress: null,
    importResult: null,
    error: null,
    isLoading: false,
    importStartTime: null,
  });

  // AbortController for cancelling imports
  const abortControllerRef = useRef<AbortController | null>(null);

  /**
   * Handle file selection
   */
  const handleFileSelect = useCallback(
    async (file: File) => {
      setState((prev) => ({
        ...prev,
        file,
        error: null,
        isLoading: true,
      }));

      try {
        const preview = await importService.previewImport(file);
        const tableName = generateTableName(file.name);

        setState((prev) => ({
          ...prev,
          preview,
          tableName,
          editedSchema: {
            tableName,
            columns: preview.inferredSchema.columns.map((col) => ({
              originalName: col.name,
              name: col.name,
              type: col.inferredType,
              nullable: col.nullable,
              included: true,
            })),
          },
          isLoading: false,
        }));
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error: error instanceof Error ? error.message : 'Failed to preview file',
          isLoading: false,
        }));
      }
    },
    [importService]
  );

  /**
   * Handle schema change
   */
  const handleSchemaChange = useCallback((schema: EditedSchema) => {
    setState((prev) => ({ ...prev, editedSchema: schema }));
  }, []);

  /**
   * Handle table name change
   */
  const handleTableNameChange = useCallback((name: string) => {
    setState((prev) => ({
      ...prev,
      tableName: name,
      editedSchema: prev.editedSchema ? { ...prev.editedSchema, tableName: name } : null,
    }));
  }, []);

  /**
   * Go to next step
   */
  const handleNext = useCallback(() => {
    setState((prev) => {
      const nextStep = Math.min(prev.currentStep + 1, 4) as WizardStep;
      return { ...prev, currentStep: nextStep };
    });
  }, []);

  /**
   * Go to previous step
   */
  const handleBack = useCallback(() => {
    setState((prev) => {
      const prevStep = Math.max(prev.currentStep - 1, 1) as WizardStep;
      return { ...prev, currentStep: prevStep, error: null };
    });
  }, []);

  /**
   * Execute import
   */
  const handleImport = useCallback(async () => {
    if (!state.file || !state.editedSchema) return;

    // Create new AbortController for this import
    abortControllerRef.current = new AbortController();

    setState((prev) => ({
      ...prev,
      currentStep: 3,
      importProgress: null,
      error: null,
      importStartTime: Date.now(),
    }));

    try {
      const includedColumns = state.editedSchema.columns.filter((col) => col.included);

      const result = await importService.executeImport({
        file: state.file,
        tableName: state.editedSchema.tableName,
        columns: includedColumns.map((col) => ({
          name: col.name,
          type: col.type,
          nullable: col.nullable,
        })),
        options: {
          onProgress: (progress) => {
            setState((prev) => ({ ...prev, importProgress: progress }));
          },
          abortSignal: abortControllerRef.current.signal,
        },
      });

      // Clear the abort controller
      abortControllerRef.current = null;

      setState((prev) => ({
        ...prev,
        currentStep: 4,
        importResult: result,
        importProgress: null,
      }));

      if (result.success && onComplete) {
        onComplete(result);
      }
    } catch (error) {
      abortControllerRef.current = null;
      setState((prev) => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Import failed',
        currentStep: 2, // Go back to configuration
      }));
    }
  }, [state.file, state.editedSchema, importService, onComplete]);

  /**
   * Cancel import in progress
   */
  const handleCancelImport = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  /**
   * Quick import - skip schema review and import with inferred types
   */
  const handleQuickImport = useCallback(async () => {
    if (!state.file || !state.editedSchema) return;

    // Create new AbortController for this import
    abortControllerRef.current = new AbortController();

    // Go directly to step 3 (skipping step 2)
    setState((prev) => ({
      ...prev,
      currentStep: 3,
      importProgress: null,
      error: null,
      importStartTime: Date.now(),
    }));

    try {
      // Use all columns with inferred types
      const columns = state.editedSchema.columns.map((col) => ({
        name: col.name,
        type: col.type,
        nullable: col.nullable,
      }));

      const result = await importService.executeImport({
        file: state.file,
        tableName: state.editedSchema.tableName,
        columns,
        options: {
          onProgress: (progress) => {
            setState((prev) => ({ ...prev, importProgress: progress }));
          },
          abortSignal: abortControllerRef.current.signal,
        },
      });

      // Clear the abort controller
      abortControllerRef.current = null;

      setState((prev) => ({
        ...prev,
        currentStep: 4,
        importResult: result,
        importProgress: null,
      }));

      if (result.success && onComplete) {
        onComplete(result);
      }
    } catch (error) {
      abortControllerRef.current = null;
      setState((prev) => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Import failed',
        currentStep: 1, // Go back to file selection on quick import failure
      }));
    }
  }, [state.file, state.editedSchema, importService, onComplete]);

  /**
   * Reset wizard
   */
  const handleReset = useCallback(() => {
    setState({
      currentStep: 1,
      file: null,
      preview: null,
      editedSchema: null,
      tableName: '',
      importProgress: null,
      importResult: null,
      error: null,
      isLoading: false,
      importStartTime: null,
    });
  }, []);

  /**
   * Check if can proceed to next step
   */
  const canProceed = useMemo(() => {
    switch (state.currentStep) {
      case 1:
        return state.file !== null && state.preview !== null;
      case 2: {
        if (!state.editedSchema) return false;
        const hasColumns = state.editedSchema.columns.some((col) => col.included);
        const hasValidName = state.tableName.trim().length > 0;
        return hasColumns && hasValidName;
      }
      case 3:
        return false; // Can't proceed while importing
      case 4:
        return true;
      default:
        return false;
    }
  }, [state]);

  /**
   * Render step indicator
   */
  const renderStepIndicator = () => (
    <div className="flex items-center justify-center gap-2 mb-6">
      {STEP_LABELS.map((label, index) => {
        const stepNum = (index + 1) as WizardStep;
        const isActive = state.currentStep === stepNum;
        const isComplete = state.currentStep > stepNum;

        return (
          <div key={label} className="flex items-center">
            {index > 0 && (
              <div className={cn('w-8 h-0.5 mx-1', isComplete ? 'bg-primary' : 'bg-muted')} />
            )}
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  'w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium',
                  isActive && 'bg-primary text-primary-foreground',
                  isComplete && 'bg-primary text-primary-foreground',
                  !isActive && !isComplete && 'bg-muted text-muted-foreground'
                )}
              >
                {isComplete ? <Check className="h-4 w-4" /> : stepNum}
              </div>
              <span
                className={cn(
                  'text-xs mt-1',
                  isActive ? 'text-foreground font-medium' : 'text-muted-foreground'
                )}
              >
                {label}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );

  /**
   * Render step 1: File selection
   */
  const renderFileSelection = () => (
    <div className="space-y-4">
      <FileUpload onFileSelect={handleFileSelect} disabled={state.isLoading} />

      {state.isLoading && (
        <div className="flex items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Analyzing file...</span>
        </div>
      )}

      {state.file && state.preview && !state.isLoading && (
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-4 rounded-lg bg-muted/50">
            <FileText className="h-8 w-8 text-primary" />
            <div className="flex-1">
              <p className="font-medium">{state.file.name}</p>
              <p className="text-sm text-muted-foreground">
                {formatFileSize(state.file.size)} • ~{formatNumber(state.preview.estimatedRows)}{' '}
                rows • {state.preview.inferredSchema.columns.length} columns
                {estimateProcessingTime(state.file.size) && (
                  <span className="ml-2 text-muted-foreground/80">
                    • Est. {estimateProcessingTime(state.file.size)}
                  </span>
                )}
              </p>
            </div>
            <Check className="h-5 w-5 text-green-500" />
          </div>

          {/* Quick Import option */}
          <div className="flex items-center justify-center gap-2 p-3 rounded-lg border border-dashed">
            <Button variant="outline" size="sm" onClick={handleQuickImport} className="gap-2">
              <Zap className="h-4 w-4" />
              Quick Import
            </Button>
            <span className="text-sm text-muted-foreground">
              Skip schema review and import with auto-detected types
            </span>
          </div>
        </div>
      )}
    </div>
  );

  /**
   * Render step 2: Schema configuration
   */
  const renderSchemaConfiguration = () => {
    if (!state.preview || !state.editedSchema) return null;

    return (
      <SchemaPreview
        schema={state.preview.inferredSchema}
        sampleData={state.preview.sampleData}
        onChange={handleSchemaChange}
        tableName={state.tableName}
        onTableNameChange={handleTableNameChange}
        checkTableExists={checkTableExists}
      />
    );
  };

  /**
   * Render step 3: Import progress
   */
  const renderImportProgress = () => {
    const progress = state.importProgress;
    const percentage = progress?.percentage ?? 0;

    // Calculate estimated time remaining
    let timeRemaining: string | null = null;
    if (state.importStartTime && progress && progress.percentage > 0 && progress.percentage < 100) {
      const elapsed = Date.now() - state.importStartTime;
      const totalEstimated = (elapsed / progress.percentage) * 100;
      const remaining = Math.max(0, totalEstimated - elapsed);
      timeRemaining = formatDuration(remaining);
    }

    return (
      <div className="flex flex-col items-center justify-center py-8 space-y-6">
        <Loader2 className="h-12 w-12 text-primary animate-spin" />
        <div className="text-center space-y-2">
          <h3 className="text-lg font-medium">
            {progress?.phase === 'parsing' ? 'Parsing file...' : 'Importing data...'}
          </h3>
          {progress && (
            <p className="text-sm text-muted-foreground">
              {formatNumber(progress.rowsProcessed)} / {formatNumber(progress.totalRows)} rows
            </p>
          )}
        </div>
        <Progress value={percentage} className="w-64" />
        <div className="text-center">
          <p className="text-sm text-muted-foreground">{percentage}%</p>
          {timeRemaining && (
            <p className="text-xs text-muted-foreground/70">~{timeRemaining} remaining</p>
          )}
        </div>
        <Button variant="outline" size="sm" onClick={handleCancelImport} className="mt-4">
          <StopCircle className="mr-2 h-4 w-4" />
          Cancel Import
        </Button>
      </div>
    );
  };

  /**
   * Render step 4: Completion
   */
  const renderCompletion = () => {
    const result = state.importResult;
    if (!result) return null;

    const hasErrors = result.errors.length > 0;
    const hasWarnings = result.warnings.length > 0;
    const wasCancelled = result.cancelled === true;

    // Determine icon and colors
    let iconBgClass = 'bg-green-100 text-green-600';
    let IconComponent = Check;
    if (wasCancelled) {
      iconBgClass = 'bg-yellow-100 text-yellow-600';
      IconComponent = StopCircle;
    } else if (!result.success) {
      iconBgClass = 'bg-red-100 text-red-600';
      IconComponent = X;
    }

    // Determine title and message
    let title = 'Import Complete';
    let message = `Table "${state.tableName}" created successfully`;
    if (wasCancelled) {
      title = 'Import Cancelled';
      message =
        result.rowsImported > 0
          ? `${formatNumber(result.rowsImported)} rows were imported before cancellation`
          : 'No rows were imported';
    } else if (!result.success) {
      title = 'Import Failed';
      message = `Table "${state.tableName}" creation failed`;
    }

    return (
      <div className="flex flex-col items-center py-8 space-y-6">
        {/* Success/partial/cancelled icon */}
        <div className={cn('w-16 h-16 rounded-full flex items-center justify-center', iconBgClass)}>
          <IconComponent className="h-8 w-8" />
        </div>

        {/* Summary */}
        <div className="text-center space-y-2">
          <h3 className="text-xl font-medium">{title}</h3>
          <p className="text-muted-foreground">{message}</p>
        </div>

        {/* Stats */}
        <div className="w-full max-w-sm space-y-2 px-4">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Rows imported</span>
            <span className="font-medium">{formatNumber(result.rowsImported)}</span>
          </div>
          {hasErrors && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Rows with errors</span>
              <span className="font-medium text-destructive">
                {formatNumber(result.errors.length)}
              </span>
            </div>
          )}
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Duration</span>
            <span className="font-medium">{formatDuration(result.duration)}</span>
          </div>
        </div>

        {/* Warnings */}
        {hasWarnings && (
          <div className="w-full max-w-sm space-y-2">
            {result.warnings.map((warning, index) => (
              <div
                key={index}
                className="flex items-start gap-2 p-3 rounded-lg bg-yellow-50 text-yellow-800 text-sm"
              >
                <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                <span>{warning}</span>
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 pt-4">
          {result.success && onViewTable && (
            <Button onClick={() => onViewTable(result.tableId)}>
              View Table
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          )}
          <Button variant="outline" onClick={handleReset}>
            <RotateCcw className="mr-2 h-4 w-4" />
            Import Another
          </Button>
          {onClose && (
            <Button variant="ghost" onClick={onClose}>
              Done
            </Button>
          )}
        </div>
      </div>
    );
  };

  /**
   * Render current step content
   */
  const renderStepContent = () => {
    switch (state.currentStep) {
      case 1:
        return renderFileSelection();
      case 2:
        return renderSchemaConfiguration();
      case 3:
        return renderImportProgress();
      case 4:
        return renderCompletion();
      default:
        return null;
    }
  };

  /**
   * Render footer actions
   */
  const renderFooter = () => {
    // No footer for completion step
    if (state.currentStep === 4) return null;

    // No footer during import
    if (state.currentStep === 3) return null;

    return (
      <div className="flex justify-between pt-4 border-t">
        <div>
          {onClose && (
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
          )}
        </div>
        <div className="flex gap-2">
          {state.currentStep > 1 && (
            <Button variant="outline" onClick={handleBack}>
              Back
            </Button>
          )}
          {state.currentStep === 1 && (
            <Button onClick={handleNext} disabled={!canProceed}>
              Next
            </Button>
          )}
          {state.currentStep === 2 && (
            <Button onClick={handleImport} disabled={!canProceed}>
              Import
            </Button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className={cn('flex flex-col', className)}>
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b">
        <h2 className="text-lg font-semibold">Import Data</h2>
        {onClose && state.currentStep !== 3 && (
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Step indicator */}
      <div className="py-4">{renderStepIndicator()}</div>

      {/* Error display */}
      {state.error && (
        <div className="flex items-center gap-2 p-3 mb-4 rounded-lg bg-destructive/10 text-destructive">
          <AlertCircle className="h-4 w-4" />
          <span className="text-sm">{state.error}</span>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 py-4">{renderStepContent()}</div>

      {/* Footer */}
      {renderFooter()}
    </div>
  );
}
