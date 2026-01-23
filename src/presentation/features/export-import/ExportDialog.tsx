/**
 * Export Dialog Component
 *
 * Dialog for exporting the database to Parquet or CSV format.
 */

import { Download, FileArchive, FileSpreadsheet, Loader2 } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';

import type { TableId } from '@domain/shared';

import type {
  ExportService,
  ExportProgress,
  CompressionType,
} from '@application/ports/ExportService';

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
import { RadioGroup, RadioGroupItem } from '@presentation/components/ui/radio-group';
import { ScrollArea } from '@presentation/components/ui/scroll-area';

// ============================================================================
// Types
// ============================================================================

type ExportFormat = 'parquet' | 'csv';

interface ExportDialogProps {
  /** Whether the dialog is open */
  open: boolean;
  /** Callback when dialog should close */
  onOpenChange: (open: boolean) => void;
  /** Export service instance */
  exportService: ExportService;
}

interface TableSelection {
  id: TableId;
  name: string;
  rowCount: number;
  selected: boolean;
}

// ============================================================================
// Helpers
// ============================================================================

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

// ============================================================================
// Component
// ============================================================================

export function ExportDialog({
  open,
  onOpenChange,
  exportService,
}: ExportDialogProps): JSX.Element {
  // State
  const [format, setFormat] = useState<ExportFormat>('parquet');
  const [compression, setCompression] = useState<CompressionType>('zstd');
  const [tables, setTables] = useState<TableSelection[]>([]);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [estimatedSize, setEstimatedSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [complete, setComplete] = useState(false);
  const [result, setResult] = useState<{
    filename: string;
    size: number;
    tablesExported: number;
    duration: number;
  } | null>(null);

  // Load tables on open
  useEffect(() => {
    if (open) {
      loadTables();
    } else {
      // Reset state when closed
      setExporting(false);
      setProgress(null);
      setError(null);
      setComplete(false);
      setResult(null);
    }
  }, [open]);

  // Update size estimate when selection changes
  useEffect(() => {
    updateSizeEstimate();
  }, [tables, format]);

  const loadTables = async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const exportableTables = await exportService.getExportableTables();
      setTables(
        exportableTables.map((t) => ({
          id: t.id,
          name: t.name,
          rowCount: t.rowCount,
          selected: true,
        }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tables');
    } finally {
      setLoading(false);
    }
  };

  const updateSizeEstimate = async (): Promise<void> => {
    const selectedIds = tables.filter((t) => t.selected).map((t) => t.id);
    if (selectedIds.length === 0) {
      setEstimatedSize(0);
      return;
    }

    try {
      const estimate = await exportService.getExportSizeEstimate(selectedIds);
      setEstimatedSize(format === 'parquet' ? estimate.compressedSize : estimate.uncompressedSize);
    } catch {
      // Ignore estimation errors
    }
  };

  const handleTableToggle = useCallback((id: TableId): void => {
    setTables((prev) => prev.map((t) => (t.id === id ? { ...t, selected: !t.selected } : t)));
  }, []);

  const handleSelectAll = useCallback((): void => {
    setTables((prev) => prev.map((t) => ({ ...t, selected: true })));
  }, []);

  const handleSelectNone = useCallback((): void => {
    setTables((prev) => prev.map((t) => ({ ...t, selected: false })));
  }, []);

  const handleExport = async (): Promise<void> => {
    const selectedTableIds = tables.filter((t) => t.selected).map((t) => t.id);

    if (selectedTableIds.length === 0) {
      setError('Please select at least one table to export');
      return;
    }

    setExporting(true);
    setError(null);
    setProgress(null);

    try {
      const exportResult =
        format === 'parquet'
          ? await exportService.exportToParquet({
              tables: selectedTableIds,
              compression,
              onProgress: setProgress,
            })
          : await exportService.exportToCsv({
              tables: selectedTableIds,
              onProgress: setProgress,
            });

      // Trigger download
      exportService.downloadBlob(exportResult.blob, exportResult.filename);

      setResult({
        filename: exportResult.filename,
        size: exportResult.blob.size,
        tablesExported: exportResult.tablesExported,
        duration: exportResult.duration,
      });
      setComplete(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  const selectedCount = tables.filter((t) => t.selected).length;
  const totalRows = tables.filter((t) => t.selected).reduce((sum, t) => sum + t.rowCount, 0);

  // Render complete state
  if (complete && result) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Download className="h-5 w-5 text-green-500" />
              Export Complete
            </DialogTitle>
            <DialogDescription>Your database has been exported successfully.</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="rounded-lg border bg-muted/50 p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">File:</span>
                <span className="font-medium">{result.filename}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Size:</span>
                <span className="font-medium">{formatBytes(result.size)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Tables:</span>
                <span className="font-medium">{result.tablesExported}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Duration:</span>
                <span className="font-medium">{(result.duration / 1000).toFixed(1)}s</span>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button onClick={() => onOpenChange(false)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  // Render exporting state
  if (exporting) {
    return (
      <Dialog open={open} onOpenChange={() => {}}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Loader2 className="h-5 w-5 animate-spin" />
              Exporting Database...
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <Progress value={progress?.percentage ?? 0} />

            <div className="space-y-2 text-sm text-center">
              {progress?.currentTable && (
                <p>
                  Exporting: <span className="font-medium">{progress.currentTable}</span>
                </p>
              )}
              <p className="text-muted-foreground">
                Tables: {progress?.tablesProcessed ?? 0} of {progress?.totalTables ?? selectedCount}
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Render main dialog
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Export Database</DialogTitle>
          <DialogDescription>Export your database for backup or sharing.</DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-6 py-4">
            {/* Format Selection */}
            <div className="space-y-3">
              <Label>Format</Label>
              <RadioGroup
                value={format}
                onValueChange={(v) => setFormat(v as ExportFormat)}
                className="space-y-2"
              >
                <div className="flex items-start space-x-3 rounded-lg border p-3">
                  <RadioGroupItem value="parquet" id="parquet" className="mt-1" />
                  <div className="space-y-1">
                    <Label htmlFor="parquet" className="flex items-center gap-2 cursor-pointer">
                      <FileArchive className="h-4 w-4" />
                      Parquet (Recommended)
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Compressed, preserves types, best for large data
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-3 rounded-lg border p-3">
                  <RadioGroupItem value="csv" id="csv" className="mt-1" />
                  <div className="space-y-1">
                    <Label htmlFor="csv" className="flex items-center gap-2 cursor-pointer">
                      <FileSpreadsheet className="h-4 w-4" />
                      CSV
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Universal compatibility, editable in spreadsheets
                    </p>
                  </div>
                </div>
              </RadioGroup>
            </div>

            {/* Compression Selection (Parquet only) */}
            {format === 'parquet' && (
              <div className="space-y-3">
                <Label>Compression</Label>
                <RadioGroup
                  value={compression}
                  onValueChange={(v) => setCompression(v as CompressionType)}
                  className="grid grid-cols-2 gap-2"
                >
                  <div className="flex items-center space-x-2 rounded-lg border p-2">
                    <RadioGroupItem value="zstd" id="zstd" />
                    <Label htmlFor="zstd" className="cursor-pointer text-sm">
                      ZSTD (Recommended)
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2 rounded-lg border p-2">
                    <RadioGroupItem value="snappy" id="snappy" />
                    <Label htmlFor="snappy" className="cursor-pointer text-sm">
                      Snappy (Fast)
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2 rounded-lg border p-2">
                    <RadioGroupItem value="gzip" id="gzip" />
                    <Label htmlFor="gzip" className="cursor-pointer text-sm">
                      Gzip (Smaller)
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2 rounded-lg border p-2">
                    <RadioGroupItem value="none" id="none" />
                    <Label htmlFor="none" className="cursor-pointer text-sm">
                      None
                    </Label>
                  </div>
                </RadioGroup>
              </div>
            )}

            {/* Table Selection */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Tables to Export</Label>
                <div className="space-x-2">
                  <Button variant="ghost" size="sm" onClick={handleSelectAll}>
                    Select All
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handleSelectNone}>
                    Select None
                  </Button>
                </div>
              </div>
              <ScrollArea className="h-[200px] rounded-lg border p-3">
                <div className="space-y-2">
                  {tables.map((table) => (
                    <div key={table.id} className="flex items-center space-x-3">
                      <Checkbox
                        id={table.id}
                        checked={table.selected}
                        onCheckedChange={() => handleTableToggle(table.id)}
                      />
                      <Label
                        htmlFor={table.id}
                        className="flex-1 flex items-center justify-between cursor-pointer"
                      >
                        <span>{table.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {table.rowCount.toLocaleString()} rows
                        </span>
                      </Label>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>

            {/* Size Estimate */}
            <div className="rounded-lg border bg-muted/50 p-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Selected:</span>
                <span>
                  {selectedCount} table{selectedCount !== 1 ? 's' : ''},{' '}
                  {totalRows.toLocaleString()} rows
                </span>
              </div>
              {estimatedSize > 0 && (
                <div className="flex justify-between mt-1">
                  <span className="text-muted-foreground">Estimated size:</span>
                  <span>~{formatBytes(estimatedSize)}</span>
                </div>
              )}
            </div>

            {/* Error */}
            {error && (
              <div className="rounded-lg border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
                {error}
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleExport} disabled={loading || selectedCount === 0}>
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
