/**
 * Import Dialog Component
 *
 * Dialog for importing database from Parquet or CSV export files.
 */

import { Upload, FileArchive, AlertTriangle, Check, Loader2, RefreshCw } from 'lucide-react';
import { useState, useCallback, useRef } from 'react';

import { cn } from '@/shared/utils/index';

import type {
  ImportDatabaseService,
  ImportAnalysis,
  ImportProgress,
  ConflictResolution,
} from '@application/ports/ImportDatabaseService';

import { Badge } from '@presentation/components/ui/badge';
import { Button } from '@presentation/components/ui/button';
import { Checkbox } from '@presentation/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@presentation/components/ui/dialog';
import { Label } from '@presentation/components/ui/label';
import { Progress } from '@presentation/components/ui/progress';
import { ScrollArea } from '@presentation/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@presentation/components/ui/select';

// ============================================================================
// Types
// ============================================================================

interface ImportDialogProps {
  /** Whether the dialog is open */
  open: boolean;
  /** Callback when dialog should close */
  onOpenChange: (open: boolean) => void;
  /** Import service instance */
  importService: ImportDatabaseService;
  /** Callback when import completes successfully */
  onImportComplete?: () => void;
}

interface TableSelection {
  name: string;
  rowCount: number;
  selected: boolean;
  hasConflict: boolean;
  existingRowCount?: number;
  resolution?: ConflictResolution;
}

// ============================================================================
// Component
// ============================================================================

export function ImportDialog({
  open,
  onOpenChange,
  importService,
  onImportComplete,
}: ImportDialogProps): JSX.Element {
  // State
  const [file, setFile] = useState<File | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<ImportAnalysis | null>(null);
  const [tables, setTables] = useState<TableSelection[]>([]);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState<ImportProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [complete, setComplete] = useState(false);
  const [result, setResult] = useState<{
    tablesRestored: number;
    tablesSkipped: number;
    rowsImported: number;
    warnings: string[];
    duration: number;
  } | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset state when dialog closes
  const handleOpenChange = (newOpen: boolean): void => {
    if (!newOpen) {
      setFile(null);
      setAnalysis(null);
      setTables([]);
      setImporting(false);
      setProgress(null);
      setError(null);
      setComplete(false);
      setResult(null);
    }
    onOpenChange(newOpen);
  };

  // Handle file selection
  const handleFileSelect = async (selectedFile: File): Promise<void> => {
    setFile(selectedFile);
    setError(null);
    setAnalyzing(true);

    try {
      const importAnalysis = await importService.analyzeImport(selectedFile);

      if (!importAnalysis.canImport) {
        setError(importAnalysis.errors.join(', '));
        setAnalysis(null);
        setTables([]);
      } else {
        setAnalysis(importAnalysis);
        setTables(
          importAnalysis.tables.map((t) => ({
            name: t.name,
            rowCount: t.rowCount,
            selected: true,
            hasConflict: t.existsInDatabase,
            existingRowCount: t.existingRowCount,
            resolution: t.existsInDatabase ? 'replace' : undefined,
          }))
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze file');
      setAnalysis(null);
      setTables([]);
    } finally {
      setAnalyzing(false);
    }
  };

  // Handle drag events
  const handleDrag = useCallback((e: React.DragEvent): void => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent): void => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  }, []);

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelect(e.target.files[0]);
    }
  };

  const handleTableToggle = useCallback((name: string): void => {
    setTables((prev) => prev.map((t) => (t.name === name ? { ...t, selected: !t.selected } : t)));
  }, []);

  const handleResolutionChange = useCallback(
    (name: string, resolution: ConflictResolution): void => {
      setTables((prev) => prev.map((t) => (t.name === name ? { ...t, resolution } : t)));
    },
    []
  );

  const handleImport = async (): Promise<void> => {
    if (!file) return;

    const selectedTables = tables.filter((t) => t.selected);
    if (selectedTables.length === 0) {
      setError('Please select at least one table to import');
      return;
    }

    // Build resolved conflicts map
    const resolvedConflicts = new Map<string, ConflictResolution>();
    for (const table of tables) {
      if (table.hasConflict && table.resolution) {
        resolvedConflicts.set(table.name, table.resolution);
      }
    }

    setImporting(true);
    setError(null);
    setProgress(null);

    try {
      const importResult = await importService.executeImport(file, {
        tables: selectedTables.map((t) => t.name),
        conflictResolution: 'replace',
        resolvedConflicts,
        onProgress: setProgress,
      });

      if (importResult.success) {
        setResult({
          tablesRestored: importResult.tablesRestored,
          tablesSkipped: importResult.tablesSkipped,
          rowsImported: importResult.rowsImported,
          warnings: importResult.warnings,
          duration: importResult.duration,
        });
        setComplete(true);
        onImportComplete?.();
      } else {
        setError(importResult.errors.join(', ') || 'Import failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  const selectedCount = tables.filter((t) => t.selected).length;
  const conflictCount = tables.filter((t) => t.selected && t.hasConflict).length;

  // Render complete state
  if (complete && result) {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Check className="h-5 w-5 text-green-500" />
              Import Complete
            </DialogTitle>
            <DialogDescription>Your database has been imported successfully.</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="rounded-lg border bg-muted/50 p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Tables imported:</span>
                <span className="font-medium">{result.tablesRestored}</span>
              </div>
              {result.tablesSkipped > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Tables skipped:</span>
                  <span className="font-medium">{result.tablesSkipped}</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Rows imported:</span>
                <span className="font-medium">{result.rowsImported.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Duration:</span>
                <span className="font-medium">{(result.duration / 1000).toFixed(1)}s</span>
              </div>
            </div>

            {result.warnings.length > 0 && (
              <div className="rounded-lg border border-amber-500 bg-amber-500/10 p-3 text-sm">
                <p className="font-medium text-amber-600 mb-2">Warnings:</p>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  {result.warnings.map((warning, i) => (
                    <li key={i}>{warning}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button onClick={() => handleOpenChange(false)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  // Render importing state
  if (importing) {
    return (
      <Dialog open={open} onOpenChange={() => {}}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Loader2 className="h-5 w-5 animate-spin" />
              Importing Database...
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <Progress value={progress?.percentage ?? 0} />

            <div className="space-y-2 text-sm text-center">
              {progress?.currentTable && (
                <p>
                  Importing: <span className="font-medium">{progress.currentTable}</span>
                </p>
              )}
              <p className="text-muted-foreground">
                Tables: {progress?.tablesProcessed ?? 0} of {progress?.totalTables ?? selectedCount}
              </p>
              <p className="text-muted-foreground">
                Rows: {progress?.rowsImported.toLocaleString() ?? 0}
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Render main dialog
  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Import Database</DialogTitle>
          <DialogDescription>Restore your database from an exported file.</DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* File Drop Zone */}
          {!file && (
            <div
              className={cn(
                'relative rounded-lg border-2 border-dashed p-8 text-center transition-colors',
                dragActive && 'border-primary bg-primary/5',
                !dragActive && 'border-muted-foreground/25'
              )}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".zip"
                className="absolute inset-0 cursor-pointer opacity-0"
                onChange={handleFileInputChange}
              />
              <Upload className="mx-auto h-10 w-10 text-muted-foreground mb-4" />
              <p className="text-sm font-medium mb-1">
                Drop your export file here or click to browse
              </p>
              <p className="text-xs text-muted-foreground">
                Supports: .zip (Parquet or CSV export)
              </p>
            </div>
          )}

          {/* Analyzing */}
          {analyzing && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          )}

          {/* File Info */}
          {file && !analyzing && analysis && (
            <>
              <div className="rounded-lg border bg-muted/50 p-3 text-sm space-y-1">
                <div className="flex items-center gap-2">
                  <FileArchive className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">{file.name}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setFile(null);
                      setAnalysis(null);
                      setTables([]);
                    }}
                  >
                    <RefreshCw className="h-3 w-3" />
                  </Button>
                </div>
                <div className="flex gap-4 text-muted-foreground">
                  <span>Format: {analysis.format.replace('-zip', '').toUpperCase()}</span>
                  {analysis.exportedAt && (
                    <span>Exported: {analysis.exportedAt.toLocaleDateString()}</span>
                  )}
                </div>
              </div>

              {/* Table Selection */}
              <div className="space-y-3">
                <Label>Tables to Import</Label>
                <ScrollArea className="h-[240px] rounded-lg border p-3">
                  <div className="space-y-3">
                    {tables.map((table) => (
                      <div key={table.name} className="space-y-2">
                        <div className="flex items-center space-x-3">
                          <Checkbox
                            id={table.name}
                            checked={table.selected}
                            onCheckedChange={() => handleTableToggle(table.name)}
                          />
                          <Label
                            htmlFor={table.name}
                            className="flex-1 flex items-center gap-2 cursor-pointer"
                          >
                            <span>{table.name}</span>
                            <span className="text-xs text-muted-foreground">
                              ({table.rowCount.toLocaleString()} rows)
                            </span>
                            {table.hasConflict && (
                              <Badge variant="outline" className="text-amber-600 border-amber-600">
                                <AlertTriangle className="h-3 w-3 mr-1" />
                                Exists ({table.existingRowCount?.toLocaleString()} rows)
                              </Badge>
                            )}
                          </Label>
                        </div>
                        {table.hasConflict && table.selected && (
                          <div className="ml-7 flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">Action:</span>
                            <Select
                              value={table.resolution || 'replace'}
                              onValueChange={(value) =>
                                handleResolutionChange(table.name, value as ConflictResolution)
                              }
                            >
                              <SelectTrigger className="h-7 w-32 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="replace">Replace</SelectItem>
                                <SelectItem value="skip">Skip</SelectItem>
                                <SelectItem value="rename">Rename</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>

              {/* Conflict Warning */}
              {conflictCount > 0 && (
                <div className="rounded-lg border border-amber-500 bg-amber-500/10 p-3 text-sm">
                  <p className="flex items-center gap-2 text-amber-600">
                    <AlertTriangle className="h-4 w-4" />
                    <span>
                      {conflictCount} table{conflictCount !== 1 ? 's' : ''} will be replaced
                    </span>
                  </p>
                </div>
              )}
            </>
          )}

          {/* Error */}
          {error && (
            <div className="rounded-lg border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleImport}
            disabled={!file || analyzing || !analysis || selectedCount === 0}
          >
            <Upload className="mr-2 h-4 w-4" />
            Import
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
