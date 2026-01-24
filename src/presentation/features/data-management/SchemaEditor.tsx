import { AlertTriangle, Check, Loader2, RotateCcw, Trash2, X } from 'lucide-react';
import { useState, useCallback, useMemo } from 'react';

import type { Table } from '@domain/data-management/entities';
import type { Column } from '@domain/data-management/value-objects';
import {
  DataType,
  getAllDataTypes,
  getDataTypeDisplayName,
  areTypesCompatible,
} from '@domain/data-management/value-objects';
import type { TableId } from '@domain/shared';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  HelpTooltip,
  Input,
  Label,
  ScrollArea,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Textarea,
  SCHEMA_HELP,
} from '@presentation/components/ui';

// ============================================================================
// Types
// ============================================================================

export interface ColumnChange {
  newName?: string;
  newType?: DataType;
  newNullable?: boolean;
  newDescription?: string | null;
  newDisplayName?: string;
}

export interface SchemaChanges {
  columnChanges: Map<string, ColumnChange>;
  removedColumns: string[];
}

export interface SchemaEditorProps {
  /** Whether the dialog is open */
  open: boolean;
  /** Callback when open state changes */
  onOpenChange: (open: boolean) => void;
  /** The table to edit */
  table: Table;
  /** Callback when schema is saved */
  onSave: (tableId: TableId, changes: SchemaChanges) => Promise<void>;
}

interface EditableColumn {
  originalName: string;
  name: string;
  displayName: string;
  dataType: DataType;
  nullable: boolean;
  description: string;
  isRemoved: boolean;
  hasChanges: boolean;
  typeChanged: boolean;
}

// ============================================================================
// Constants
// ============================================================================

const COLUMN_NAME_PATTERN = /^[a-zA-Z][a-zA-Z0-9_]*$/;
const MAX_COLUMN_NAME_LENGTH = 64;

// ============================================================================
// Helper Functions
// ============================================================================

function validateColumnName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) {
    return 'Column name is required';
  }
  if (trimmed.length > MAX_COLUMN_NAME_LENGTH) {
    return `Column name must be at most ${MAX_COLUMN_NAME_LENGTH} characters`;
  }
  if (!COLUMN_NAME_PATTERN.test(trimmed)) {
    return 'Must start with a letter and contain only letters, numbers, and underscores';
  }
  return null;
}

function initializeEditableColumns(table: Table): EditableColumn[] {
  return table.columns.map((col) => ({
    originalName: col.name.value,
    name: col.name.value,
    displayName: col.displayName,
    dataType: col.dataType,
    nullable: col.nullable,
    description: col.description ?? '',
    isRemoved: false,
    hasChanges: false,
    typeChanged: false,
  }));
}

function hasColumnChanged(original: Column, edited: EditableColumn): boolean {
  return (
    original.name.value !== edited.name ||
    original.displayName !== edited.displayName ||
    original.dataType !== edited.dataType ||
    original.nullable !== edited.nullable ||
    (original.description ?? '') !== edited.description
  );
}

// ============================================================================
// Component
// ============================================================================

export function SchemaEditor({
  open,
  onOpenChange,
  table,
  onSave,
}: SchemaEditorProps): React.ReactElement {
  // State
  const [columns, setColumns] = useState<EditableColumn[]>(() => initializeEditableColumns(table));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [columnToRemove, setColumnToRemove] = useState<string | null>(null);

  // Derived state
  const originalColumns = useMemo(
    () => new Map(table.columns.map((col) => [col.name.value, col])),
    [table]
  );

  const activeColumns = useMemo(() => columns.filter((col) => !col.isRemoved), [columns]);

  const hasChanges = useMemo(() => {
    // Check for removed columns
    const removedCount = columns.filter((col) => col.isRemoved).length;
    if (removedCount > 0) return true;

    // Check for changed columns
    return columns.some((col) => {
      const original = originalColumns.get(col.originalName);
      return original && hasColumnChanged(original, col);
    });
  }, [columns, originalColumns]);

  const validationErrors = useMemo(() => {
    const errors: Map<string, string> = new Map();
    const names = new Set<string>();

    for (const col of activeColumns) {
      // Check name validity
      const nameError = validateColumnName(col.name);
      if (nameError) {
        errors.set(col.originalName, nameError);
        continue;
      }

      // Check for duplicates
      const normalizedName = col.name.toLowerCase();
      if (names.has(normalizedName)) {
        errors.set(col.originalName, 'Duplicate column name');
      }
      names.add(normalizedName);
    }

    return errors;
  }, [activeColumns]);

  const typeChangeWarnings = useMemo(() => {
    const warnings: Map<string, string> = new Map();

    for (const col of activeColumns) {
      const original = originalColumns.get(col.originalName);
      if (original && original.dataType !== col.dataType) {
        if (!areTypesCompatible(original.dataType, col.dataType)) {
          warnings.set(
            col.originalName,
            `Converting from ${getDataTypeDisplayName(original.dataType)} to ${getDataTypeDisplayName(col.dataType)} may cause data loss`
          );
        }
      }
    }

    return warnings;
  }, [activeColumns, originalColumns]);

  const canSave = hasChanges && validationErrors.size === 0 && activeColumns.length > 0;

  // Handlers
  const handleColumnChange = useCallback(
    (originalName: string, updates: Partial<EditableColumn>) => {
      setColumns((prev) =>
        prev.map((col) => {
          if (col.originalName !== originalName) return col;

          const updated = { ...col, ...updates };
          const original = originalColumns.get(originalName);

          // Track if there are changes
          updated.hasChanges = original ? hasColumnChanged(original, updated) : false;
          updated.typeChanged = original ? original.dataType !== updated.dataType : false;

          return updated;
        })
      );
    },
    [originalColumns]
  );

  const handleRemoveColumn = useCallback((originalName: string) => {
    setColumnToRemove(originalName);
  }, []);

  const confirmRemoveColumn = useCallback(() => {
    if (!columnToRemove) return;

    setColumns((prev) =>
      prev.map((col) => (col.originalName === columnToRemove ? { ...col, isRemoved: true } : col))
    );
    setColumnToRemove(null);
  }, [columnToRemove]);

  const handleRestoreColumn = useCallback((originalName: string) => {
    setColumns((prev) =>
      prev.map((col) => (col.originalName === originalName ? { ...col, isRemoved: false } : col))
    );
  }, []);

  const handleReset = useCallback(() => {
    setColumns(initializeEditableColumns(table));
    setError(null);
  }, [table]);

  const handleSave = useCallback(async () => {
    if (!canSave) return;

    setIsSaving(true);
    setError(null);

    try {
      const changes: SchemaChanges = {
        columnChanges: new Map(),
        removedColumns: columns.filter((col) => col.isRemoved).map((col) => col.originalName),
      };

      // Collect column changes
      for (const col of activeColumns) {
        const original = originalColumns.get(col.originalName);
        if (!original || !hasColumnChanged(original, col)) continue;

        const change: ColumnChange = {};

        if (original.name.value !== col.name) {
          change.newName = col.name;
        }
        if (original.dataType !== col.dataType) {
          change.newType = col.dataType;
        }
        if (original.nullable !== col.nullable) {
          change.newNullable = col.nullable;
        }
        if ((original.description ?? '') !== col.description) {
          change.newDescription = col.description || null;
        }
        if (original.displayName !== col.displayName) {
          change.newDisplayName = col.displayName;
        }

        changes.columnChanges.set(col.originalName, change);
      }

      await onSave(table.id as TableId, changes);
      onOpenChange(false);
    } catch (err) {
      console.error('Failed to save schema:', err);
      setError(err instanceof Error ? err.message : 'Failed to save schema');
    } finally {
      setIsSaving(false);
    }
  }, [canSave, columns, activeColumns, originalColumns, table.id, onSave, onOpenChange]);

  const handleClose = useCallback(() => {
    if (hasChanges && !isSaving) {
      // Could show a confirmation dialog here
    }
    onOpenChange(false);
  }, [hasChanges, isSaving, onOpenChange]);

  return (
    <>
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Edit Schema: {table.name.displayName}</DialogTitle>
            <DialogDescription>
              Modify column definitions for this table. Changes will be applied when you save.
            </DialogDescription>
          </DialogHeader>

          {error && (
            <div className="flex items-center gap-2 p-3 bg-destructive/10 text-destructive rounded-md">
              <AlertTriangle className="h-4 w-4" />
              <span className="text-sm">{error}</span>
            </div>
          )}

          <ScrollArea className="flex-1 -mx-6 px-6">
            <div className="space-y-4 py-4">
              {columns.map((column) => (
                <ColumnEditor
                  key={column.originalName}
                  column={column}
                  error={validationErrors.get(column.originalName)}
                  warning={typeChangeWarnings.get(column.originalName)}
                  canRemove={activeColumns.length > 1}
                  onChange={(updates) => handleColumnChange(column.originalName, updates)}
                  onRemove={() => handleRemoveColumn(column.originalName)}
                  onRestore={() => handleRestoreColumn(column.originalName)}
                />
              ))}
            </div>
          </ScrollArea>

          <DialogFooter className="flex-shrink-0 border-t pt-4">
            <div className="flex items-center gap-2 mr-auto">
              {hasChanges && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  <Check className="h-3 w-3" />
                  Unsaved changes
                </Badge>
              )}
              {typeChangeWarnings.size > 0 && (
                <Badge variant="destructive" className="flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  {typeChangeWarnings.size} type warning(s)
                </Badge>
              )}
            </div>

            <Button variant="outline" onClick={handleReset} disabled={!hasChanges || isSaving}>
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset
            </Button>
            <Button variant="outline" onClick={handleClose} disabled={isSaving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={!canSave || isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Remove Column Confirmation */}
      <AlertDialog
        open={columnToRemove !== null}
        onOpenChange={(open) => !open && setColumnToRemove(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Column?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the column "{columnToRemove}" and all its data when you
              save the schema. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmRemoveColumn}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remove Column
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// ============================================================================
// Subcomponents
// ============================================================================

interface ColumnEditorProps {
  column: EditableColumn;
  error?: string;
  warning?: string;
  canRemove: boolean;
  onChange: (updates: Partial<EditableColumn>) => void;
  onRemove: () => void;
  onRestore: () => void;
}

function ColumnEditor({
  column,
  error,
  warning,
  canRemove,
  onChange,
  onRemove,
  onRestore,
}: ColumnEditorProps): React.ReactElement {
  if (column.isRemoved) {
    return (
      <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg border border-dashed opacity-60">
        <div className="flex items-center gap-3">
          <X className="h-4 w-4 text-muted-foreground" />
          <span className="font-mono text-sm line-through">{column.originalName}</span>
          <Badge variant="destructive">Removed</Badge>
        </div>
        <Button variant="ghost" size="sm" onClick={onRestore}>
          Restore
        </Button>
      </div>
    );
  }

  return (
    <div
      className={`p-4 rounded-lg border ${
        error
          ? 'border-destructive bg-destructive/5'
          : warning
            ? 'border-amber-500 bg-amber-500/5'
            : column.hasChanges
              ? 'border-primary bg-primary/5'
              : 'border-border'
      }`}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="font-mono text-sm font-medium">{column.originalName}</span>
          {column.hasChanges && (
            <Badge variant="outline" className="text-primary">
              Modified
            </Badge>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onRemove}
          disabled={!canRemove}
          className="text-destructive hover:text-destructive hover:bg-destructive/10"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Column Name */}
        <div className="space-y-2">
          <div className="flex items-center gap-1">
            <Label htmlFor={`name-${column.originalName}`}>Column Name</Label>
            <HelpTooltip content={SCHEMA_HELP.columnName} />
          </div>
          <Input
            id={`name-${column.originalName}`}
            value={column.name}
            onChange={(e) => onChange({ name: e.target.value })}
            className="font-mono"
          />
        </div>

        {/* Display Name */}
        <div className="space-y-2">
          <div className="flex items-center gap-1">
            <Label htmlFor={`display-${column.originalName}`}>Display Name</Label>
            <HelpTooltip content={SCHEMA_HELP.displayName} />
          </div>
          <Input
            id={`display-${column.originalName}`}
            value={column.displayName}
            onChange={(e) => onChange({ displayName: e.target.value })}
          />
        </div>

        {/* Data Type */}
        <div className="space-y-2">
          <div className="flex items-center gap-1">
            <Label htmlFor={`type-${column.originalName}`}>Data Type</Label>
            <HelpTooltip content={SCHEMA_HELP.dataType} />
          </div>
          <Select
            value={column.dataType}
            onValueChange={(value) => onChange({ dataType: value as DataType })}
          >
            <SelectTrigger id={`type-${column.originalName}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {getAllDataTypes().map((type) => (
                <SelectItem key={type} value={type}>
                  {getDataTypeDisplayName(type)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Nullable */}
        <div className="space-y-2">
          <div className="flex items-center gap-1">
            <Label htmlFor={`nullable-${column.originalName}`}>Allow NULL Values</Label>
            <HelpTooltip content={SCHEMA_HELP.nullable} />
          </div>
          <div className="flex items-center gap-2 h-10">
            <Switch
              id={`nullable-${column.originalName}`}
              checked={column.nullable}
              onCheckedChange={(checked) => onChange({ nullable: checked })}
            />
            <span className="text-sm text-muted-foreground">{column.nullable ? 'Yes' : 'No'}</span>
          </div>
        </div>

        {/* Description */}
        <div className="col-span-2 space-y-2">
          <div className="flex items-center gap-1">
            <Label htmlFor={`desc-${column.originalName}`}>Description</Label>
            <HelpTooltip content={SCHEMA_HELP.description} />
          </div>
          <Textarea
            id={`desc-${column.originalName}`}
            value={column.description}
            onChange={(e) => onChange({ description: e.target.value })}
            placeholder="Optional description for this column"
            className="resize-none"
            rows={2}
          />
        </div>
      </div>

      {/* Error/Warning Messages */}
      {error && (
        <div className="mt-3 flex items-center gap-2 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4" />
          {error}
        </div>
      )}
      {warning && !error && (
        <div className="mt-3 flex items-center gap-2 text-sm text-amber-600">
          <AlertTriangle className="h-4 w-4" />
          {warning}
        </div>
      )}
    </div>
  );
}
