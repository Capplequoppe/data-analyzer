import {
  Check,
  AlertCircle,
  Loader2,
  X,
  FileText,
  RotateCcw,
  StopCircle,
  AlertTriangle,
  ChevronDown,
} from 'lucide-react';
import { useState, useCallback, useMemo } from 'react';

import { cn } from '@/shared/utils/index';

import type { Table } from '@domain/data-management/entities/Table';

import type {
  ImportProgress,
  ImportResult,
  ImportService,
  SchemaCompatibility,
  ColumnMapping,
} from '@application/services';

import { FileUpload } from '@presentation/components/import';
import { Button } from '@presentation/components/ui/button';
import { Progress } from '@presentation/components/ui/progress';

// ============================================================================
// Types
// ============================================================================

type AppendStep = 1 | 2 | 3 | 4;

interface AppendWizardState {
  currentStep: AppendStep;
  selectedTable: Table | null;
  file: File | null;
  compatibility: SchemaCompatibility | null;
  columnMapping: ColumnMapping[];
  importProgress: ImportProgress | null;
  importResult: ImportResult | null;
  error: string | null;
  isLoading: boolean;
}

export interface AppendWizardProps {
  importService: ImportService;
  tables: Table[];
  onClose?: () => void;
  onComplete?: (result: ImportResult) => void;
  className?: string;
}

// ============================================================================
// Constants
// ============================================================================

const STEP_LABELS = ['Select Table', 'Upload File', 'Review Mapping', 'Append'];

// ============================================================================
// Helper Functions
// ============================================================================

function formatNumber(num: number): string {
  return num.toLocaleString();
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  const seconds = ms / 1000;
  if (seconds < 60) return `${seconds.toFixed(1)}s`;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.round(seconds % 60);
  return `${minutes}m ${remainingSeconds}s`;
}

// ============================================================================
// Component
// ============================================================================

export function AppendWizard({
  importService,
  tables,
  onClose,
  onComplete,
  className,
}: AppendWizardProps) {
  const [state, setState] = useState<AppendWizardState>({
    currentStep: 1,
    selectedTable: null,
    file: null,
    compatibility: null,
    columnMapping: [],
    importProgress: null,
    importResult: null,
    error: null,
    isLoading: false,
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // Filter tables by search query
  const filteredTables = useMemo(() => {
    if (!searchQuery.trim()) return tables;
    const query = searchQuery.toLowerCase();
    return tables.filter((t) => t.name.value.toLowerCase().includes(query));
  }, [tables, searchQuery]);

  /**
   * Handle table selection
   */
  const handleTableSelect = useCallback((table: Table) => {
    setState((prev) => ({
      ...prev,
      selectedTable: table,
      error: null,
    }));
    setIsDropdownOpen(false);
  }, []);

  /**
   * Handle file selection and check compatibility
   */
  const handleFileSelect = useCallback(
    async (file: File) => {
      if (!state.selectedTable) return;

      setState((prev) => ({
        ...prev,
        file,
        error: null,
        isLoading: true,
      }));

      try {
        // Preview the file to get inferred schema
        const preview = await importService.previewImport(file);

        // Check schema compatibility
        const compatibility = await importService.checkSchemaCompatibility(
          state.selectedTable.id,
          preview.inferredSchema
        );

        setState((prev) => ({
          ...prev,
          compatibility,
          columnMapping: compatibility.suggestedMapping,
          isLoading: false,
        }));
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error: error instanceof Error ? error.message : 'Failed to analyze file',
          isLoading: false,
        }));
      }
    },
    [importService, state.selectedTable]
  );

  /**
   * Go to next step
   */
  const handleNext = useCallback(() => {
    setState((prev) => {
      const nextStep = Math.min(prev.currentStep + 1, 4) as AppendStep;
      return { ...prev, currentStep: nextStep };
    });
  }, []);

  /**
   * Go to previous step
   */
  const handleBack = useCallback(() => {
    setState((prev) => {
      const prevStep = Math.max(prev.currentStep - 1, 1) as AppendStep;
      return { ...prev, currentStep: prevStep, error: null };
    });
  }, []);

  /**
   * Execute append
   */
  const handleAppend = useCallback(async () => {
    if (!state.file || !state.selectedTable || state.columnMapping.length === 0) return;

    setState((prev) => ({
      ...prev,
      currentStep: 4,
      importProgress: null,
      error: null,
    }));

    try {
      const result = await importService.appendToTable({
        file: state.file,
        tableId: state.selectedTable.id,
        columnMapping: state.columnMapping,
        options: {
          onProgress: (progress) => {
            setState((prev) => ({ ...prev, importProgress: progress }));
          },
        },
      });

      setState((prev) => ({
        ...prev,
        importResult: result,
        importProgress: null,
      }));

      if (result.success && onComplete) {
        onComplete(result);
      }
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Append failed',
        currentStep: 3,
      }));
    }
  }, [state.file, state.selectedTable, state.columnMapping, importService, onComplete]);

  /**
   * Reset wizard
   */
  const handleReset = useCallback(() => {
    setState({
      currentStep: 1,
      selectedTable: null,
      file: null,
      compatibility: null,
      columnMapping: [],
      importProgress: null,
      importResult: null,
      error: null,
      isLoading: false,
    });
    setSearchQuery('');
  }, []);

  /**
   * Check if can proceed
   */
  const canProceed = useMemo(() => {
    switch (state.currentStep) {
      case 1:
        return state.selectedTable !== null;
      case 2:
        return state.file !== null && state.compatibility !== null;
      case 3:
        // Can proceed if compatible and has mapping
        return state.compatibility?.compatible === true && state.columnMapping.length > 0;
      case 4:
        return state.importResult !== null;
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
        const stepNum = (index + 1) as AppendStep;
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
   * Render step 1: Table selection
   */
  const renderTableSelection = () => (
    <div className="space-y-4">
      <div className="relative">
        <div
          className={cn(
            'flex items-center justify-between p-3 border rounded-lg cursor-pointer',
            isDropdownOpen && 'border-primary'
          )}
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        >
          {state.selectedTable ? (
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-primary" />
              <div>
                <p className="font-medium">{state.selectedTable.name.value}</p>
                <p className="text-sm text-muted-foreground">
                  {state.selectedTable.columns.length} columns
                </p>
              </div>
            </div>
          ) : (
            <span className="text-muted-foreground">Select a table to append to...</span>
          )}
          <ChevronDown
            className={cn('h-4 w-4 transition-transform', isDropdownOpen && 'rotate-180')}
          />
        </div>

        {isDropdownOpen && (
          <div className="absolute z-10 w-full mt-1 border rounded-lg bg-background shadow-lg max-h-64 overflow-auto">
            <div className="p-2 border-b">
              <input
                type="text"
                placeholder="Search tables..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full p-2 text-sm border rounded"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
            {filteredTables.length === 0 ? (
              <div className="p-4 text-center text-muted-foreground text-sm">No tables found</div>
            ) : (
              filteredTables.map((table) => (
                <div
                  key={table.id}
                  className={cn(
                    'flex items-center gap-3 p-3 cursor-pointer hover:bg-muted/50',
                    state.selectedTable?.id === table.id && 'bg-muted'
                  )}
                  onClick={() => handleTableSelect(table)}
                >
                  <FileText className="h-5 w-5 text-muted-foreground" />
                  <div className="flex-1">
                    <p className="font-medium">{table.name.value}</p>
                    <p className="text-sm text-muted-foreground">{table.columns.length} columns</p>
                  </div>
                  {state.selectedTable?.id === table.id && (
                    <Check className="h-4 w-4 text-primary" />
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {tables.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <p>No tables available.</p>
          <p className="text-sm mt-1">Create a table first by importing a CSV file.</p>
        </div>
      )}
    </div>
  );

  /**
   * Render step 2: File upload
   */
  const renderFileUpload = () => (
    <div className="space-y-4">
      <div className="p-3 bg-muted/50 rounded-lg">
        <p className="text-sm">
          Appending to: <span className="font-medium">{state.selectedTable?.name.value}</span>
        </p>
      </div>

      <FileUpload onFileSelect={handleFileSelect} disabled={state.isLoading} />

      {state.isLoading && (
        <div className="flex items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Analyzing file and checking compatibility...</span>
        </div>
      )}

      {state.file && state.compatibility && !state.isLoading && (
        <div className="flex items-center gap-3 p-4 rounded-lg bg-muted/50">
          <FileText className="h-8 w-8 text-primary" />
          <div className="flex-1">
            <p className="font-medium">{state.file.name}</p>
            <p className="text-sm text-muted-foreground">
              {state.compatibility.compatible ? (
                <span className="text-green-600">Compatible with target table</span>
              ) : (
                <span className="text-destructive">Schema incompatible</span>
              )}
            </p>
          </div>
          {state.compatibility.compatible ? (
            <Check className="h-5 w-5 text-green-500" />
          ) : (
            <X className="h-5 w-5 text-destructive" />
          )}
        </div>
      )}
    </div>
  );

  /**
   * Render step 3: Schema compatibility review
   */
  const renderCompatibilityReview = () => {
    if (!state.compatibility || !state.selectedTable) return null;

    const { suggestedMapping, issues } = state.compatibility;
    const errors = issues.filter((i) => i.severity === 'error');
    const warnings = issues.filter((i) => i.severity === 'warning');

    return (
      <div className="space-y-4">
        <div className="p-3 bg-muted/50 rounded-lg">
          <p className="text-sm">
            Appending to: <span className="font-medium">{state.selectedTable.name.value}</span>
          </p>
        </div>

        {/* Error messages */}
        {errors.length > 0 && (
          <div className="space-y-2">
            {errors.map((error, index) => (
              <div
                key={index}
                className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm"
              >
                <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                <span>{error.message}</span>
              </div>
            ))}
          </div>
        )}

        {/* Warning messages */}
        {warnings.length > 0 && (
          <div className="space-y-2">
            {warnings.map((warning, index) => (
              <div
                key={index}
                className="flex items-start gap-2 p-3 rounded-lg bg-yellow-50 text-yellow-800 text-sm"
              >
                <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                <span>{warning.message}</span>
              </div>
            ))}
          </div>
        )}

        {/* Column mapping table */}
        <div className="border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="p-3 text-left font-medium">Source Column</th>
                <th className="p-3 text-left font-medium">Target Column</th>
                <th className="p-3 text-left font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {suggestedMapping.map((mapping, index) => (
                <tr key={index}>
                  <td className="p-3">{mapping.sourceColumn}</td>
                  <td className="p-3">{mapping.targetColumn}</td>
                  <td className="p-3">
                    <span className="inline-flex items-center gap-1 text-green-600">
                      <Check className="h-3 w-3" />
                      Matched
                    </span>
                  </td>
                </tr>
              ))}
              {suggestedMapping.length === 0 && (
                <tr>
                  <td colSpan={3} className="p-3 text-center text-muted-foreground">
                    No column mappings available
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {!state.compatibility.compatible && (
          <div className="p-4 text-center text-muted-foreground">
            <p>Cannot proceed due to schema incompatibility.</p>
            <p className="text-sm mt-1">
              Please resolve the errors above or choose a different table.
            </p>
          </div>
        )}
      </div>
    );
  };

  /**
   * Render step 4: Append progress/result
   */
  const renderAppendProgress = () => {
    const result = state.importResult;
    const progress = state.importProgress;

    // Show progress if still importing
    if (!result) {
      const percentage = progress?.percentage ?? 0;

      return (
        <div className="flex flex-col items-center justify-center py-8 space-y-6">
          <Loader2 className="h-12 w-12 text-primary animate-spin" />
          <div className="text-center space-y-2">
            <h3 className="text-lg font-medium">Appending data...</h3>
            {progress && (
              <p className="text-sm text-muted-foreground">
                {formatNumber(progress.rowsProcessed)} / {formatNumber(progress.totalRows)} rows
              </p>
            )}
          </div>
          <Progress value={percentage} className="w-64" />
          <p className="text-sm text-muted-foreground">{percentage}%</p>
        </div>
      );
    }

    // Show result
    const wasCancelled = result.cancelled === true;
    const hasErrors = result.errors.length > 0;
    const hasWarnings = result.warnings.length > 0;

    let iconBgClass = 'bg-green-100 text-green-600';
    let IconComponent = Check;
    if (wasCancelled) {
      iconBgClass = 'bg-yellow-100 text-yellow-600';
      IconComponent = StopCircle;
    } else if (!result.success) {
      iconBgClass = 'bg-red-100 text-red-600';
      IconComponent = X;
    }

    let title = 'Append Complete';
    let message = `${formatNumber(result.rowsImported)} rows added to "${state.selectedTable?.name.value}"`;
    if (wasCancelled) {
      title = 'Append Cancelled';
      message =
        result.rowsImported > 0
          ? `${formatNumber(result.rowsImported)} rows were added before cancellation`
          : 'No rows were added';
    } else if (!result.success) {
      title = 'Append Failed';
      message = 'Failed to append data to table';
    }

    return (
      <div className="flex flex-col items-center py-8 space-y-6">
        <div className={cn('w-16 h-16 rounded-full flex items-center justify-center', iconBgClass)}>
          <IconComponent className="h-8 w-8" />
        </div>

        <div className="text-center space-y-2">
          <h3 className="text-xl font-medium">{title}</h3>
          <p className="text-muted-foreground">{message}</p>
        </div>

        <div className="w-full max-w-sm space-y-2 px-4">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Rows appended</span>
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

        <div className="flex gap-3 pt-4">
          <Button variant="outline" onClick={handleReset}>
            <RotateCcw className="mr-2 h-4 w-4" />
            Append More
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
        return renderTableSelection();
      case 2:
        return renderFileUpload();
      case 3:
        return renderCompatibilityReview();
      case 4:
        return renderAppendProgress();
      default:
        return null;
    }
  };

  /**
   * Render footer actions
   */
  const renderFooter = () => {
    // No footer for result step
    if (state.currentStep === 4 && state.importResult) return null;

    // No footer during append
    if (state.currentStep === 4 && !state.importResult) return null;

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
          {state.currentStep < 3 && (
            <Button onClick={handleNext} disabled={!canProceed}>
              Next
            </Button>
          )}
          {state.currentStep === 3 && (
            <Button onClick={handleAppend} disabled={!canProceed}>
              Append Data
            </Button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className={cn('flex flex-col', className)}>
      <div className="flex items-center justify-between pb-4 border-b">
        <h2 className="text-lg font-semibold">Append to Existing Table</h2>
        {onClose && state.currentStep !== 4 && (
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      <div className="py-4">{renderStepIndicator()}</div>

      {state.error && (
        <div className="flex items-center gap-2 p-3 mb-4 rounded-lg bg-destructive/10 text-destructive">
          <AlertCircle className="h-4 w-4" />
          <span className="text-sm">{state.error}</span>
        </div>
      )}

      <div className="flex-1 py-4">{renderStepContent()}</div>

      {renderFooter()}
    </div>
  );
}
