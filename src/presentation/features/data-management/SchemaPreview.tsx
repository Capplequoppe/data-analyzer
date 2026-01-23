import { Check, AlertCircle, X, RotateCcw } from 'lucide-react';
import { useState, useCallback, useMemo, useEffect } from 'react';

import { cn } from '@/shared/utils/index';

import type { InferredSchema } from '@domain/data-management/services';
import {
  DataType,
  getAllDataTypes,
  getDataTypeDisplayName,
} from '@domain/data-management/value-objects';

import { Badge } from '@presentation/components/ui/badge';
import { Button } from '@presentation/components/ui/button';
import { Checkbox } from '@presentation/components/ui/checkbox';
import { Input } from '@presentation/components/ui/input';
import { Label } from '@presentation/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@presentation/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@presentation/components/ui/table';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@presentation/components/ui/tooltip';

// ============================================================================
// Types
// ============================================================================

/**
 * Edited column definition
 */
export interface EditedColumn {
  originalName: string;
  name: string;
  type: DataType;
  nullable: boolean;
  included: boolean;
}

/**
 * Edited schema
 */
export interface EditedSchema {
  tableName: string;
  columns: EditedColumn[];
}

export interface SchemaPreviewProps {
  /** Inferred schema from parser */
  schema: InferredSchema;
  /** Sample data rows */
  sampleData: Record<string, string>[];
  /** Callback when schema is edited */
  onChange: (schema: EditedSchema) => void;
  /** Initial table name */
  tableName: string;
  /** Callback when table name changes */
  onTableNameChange: (name: string) => void;
  /** Check if table name exists */
  checkTableExists?: (name: string) => Promise<boolean>;
  /** Additional CSS classes */
  className?: string;
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get confidence level from number
 */
function getConfidenceLevel(confidence: number): 'high' | 'medium' | 'low' {
  if (confidence > 0.8) return 'high';
  if (confidence >= 0.5) return 'medium';
  return 'low';
}

/**
 * Get confidence badge variant
 */
function getConfidenceBadgeVariant(
  level: 'high' | 'medium' | 'low'
): 'default' | 'secondary' | 'destructive' {
  switch (level) {
    case 'high':
      return 'default';
    case 'medium':
      return 'secondary';
    case 'low':
      return 'destructive';
  }
}

/**
 * Format sample value for display
 */
function formatSampleValue(value: string | undefined, type: DataType): string {
  if (value === undefined || value === '' || value === null) {
    return 'null';
  }

  switch (type) {
    case DataType.TEXT:
      return `"${value.length > 15 ? value.substring(0, 12) + '...' : value}"`;
    case DataType.INTEGER:
    case DataType.DECIMAL:
      return value;
    case DataType.BOOLEAN:
      return value.toLowerCase();
    case DataType.DATE:
    case DataType.TIMESTAMP:
      return value;
    default:
      return value;
  }
}

/**
 * Validate table name
 */
function validateTableName(name: string): { valid: boolean; error?: string } {
  if (!name.trim()) {
    return { valid: false, error: 'Table name is required' };
  }

  // SQL-safe name validation
  const sqlSafePattern = /^[a-zA-Z][a-zA-Z0-9_]*$/;
  if (!sqlSafePattern.test(name)) {
    return {
      valid: false,
      error: 'Name must start with a letter and contain only letters, numbers, underscores',
    };
  }

  return { valid: true };
}

/**
 * Validate column name
 */
function validateColumnName(
  name: string,
  allNames: string[],
  originalName: string
): { valid: boolean; error?: string } {
  if (!name.trim()) {
    return { valid: false, error: 'Column name cannot be empty' };
  }

  // Check for duplicates (excluding self)
  const otherNames = allNames.filter((n) => n.toLowerCase() !== originalName.toLowerCase());
  if (otherNames.some((n) => n.toLowerCase() === name.toLowerCase())) {
    return { valid: false, error: 'Duplicate column name' };
  }

  // SQL-safe name validation
  const sqlSafePattern = /^[a-zA-Z][a-zA-Z0-9_]*$/;
  if (!sqlSafePattern.test(name)) {
    return {
      valid: false,
      error: 'Name must start with a letter and contain only letters, numbers, underscores',
    };
  }

  return { valid: true };
}

// ============================================================================
// Component
// ============================================================================

export function SchemaPreview({
  schema,
  sampleData: _sampleData, // Reserved for future use
  onChange,
  tableName,
  onTableNameChange,
  checkTableExists,
  className,
}: SchemaPreviewProps) {
  void _sampleData; // Suppress unused variable warning
  // State for edited columns
  const [editedColumns, setEditedColumns] = useState<EditedColumn[]>(() =>
    schema.columns.map((col) => ({
      originalName: col.name,
      name: col.name,
      type: col.inferredType,
      nullable: col.nullable,
      included: true,
    }))
  );

  // State for table name
  const [localTableName, setLocalTableName] = useState(tableName);
  const [tableNameError, setTableNameError] = useState<string | null>(null);
  const [editingColumnName, setEditingColumnName] = useState<string | null>(null);

  // Validate table name on change
  useEffect(() => {
    const validation = validateTableName(localTableName);
    if (!validation.valid) {
      setTableNameError(validation.error ?? null);
      return;
    }

    // Check if table exists
    if (checkTableExists) {
      checkTableExists(localTableName).then((exists) => {
        if (exists) {
          setTableNameError('A table with this name already exists');
        } else {
          setTableNameError(null);
        }
      });
    } else {
      setTableNameError(null);
    }
  }, [localTableName, checkTableExists]);

  // Notify parent of changes
  useEffect(() => {
    onChange({
      tableName: localTableName,
      columns: editedColumns,
    });
  }, [editedColumns, localTableName, onChange]);

  // Get column names for validation
  const allColumnNames = useMemo(() => editedColumns.map((c) => c.name), [editedColumns]);

  /**
   * Handle table name change
   */
  const handleTableNameChange = useCallback(
    (value: string) => {
      setLocalTableName(value);
      onTableNameChange(value);
    },
    [onTableNameChange]
  );

  /**
   * Handle column inclusion toggle
   */
  const handleColumnToggle = useCallback((originalName: string, included: boolean) => {
    setEditedColumns((prev) =>
      prev.map((col) => (col.originalName === originalName ? { ...col, included } : col))
    );
  }, []);

  /**
   * Handle column name change
   */
  const handleColumnNameChange = useCallback((originalName: string, newName: string) => {
    setEditedColumns((prev) =>
      prev.map((col) => (col.originalName === originalName ? { ...col, name: newName } : col))
    );
  }, []);

  /**
   * Handle column type change
   */
  const handleColumnTypeChange = useCallback((originalName: string, type: DataType) => {
    setEditedColumns((prev) =>
      prev.map((col) => (col.originalName === originalName ? { ...col, type } : col))
    );
  }, []);

  /**
   * Handle select all
   */
  const handleSelectAll = useCallback(() => {
    setEditedColumns((prev) => prev.map((col) => ({ ...col, included: true })));
  }, []);

  /**
   * Handle select none
   */
  const handleSelectNone = useCallback(() => {
    setEditedColumns((prev) => prev.map((col) => ({ ...col, included: false })));
  }, []);

  /**
   * Handle reset to inferred
   */
  const handleReset = useCallback(() => {
    setEditedColumns(
      schema.columns.map((col) => ({
        originalName: col.name,
        name: col.name,
        type: col.inferredType,
        nullable: col.nullable,
        included: true,
      }))
    );
  }, [schema.columns]);

  // Check if any columns are selected
  const hasSelectedColumns = editedColumns.some((col) => col.included);

  return (
    <div className={cn('space-y-4', className)}>
      {/* Table name input */}
      <div className="space-y-2">
        <Label htmlFor="table-name">Table Name</Label>
        <div className="flex items-center gap-2">
          <Input
            id="table-name"
            value={localTableName}
            onChange={(e) => handleTableNameChange(e.target.value)}
            placeholder="Enter table name"
            className={cn(tableNameError && 'border-destructive')}
          />
          {!tableNameError && localTableName && (
            <Check className="h-5 w-5 text-green-500 flex-shrink-0" />
          )}
          {tableNameError && <X className="h-5 w-5 text-destructive flex-shrink-0" />}
        </div>
        {tableNameError && <p className="text-sm text-destructive">{tableNameError}</p>}
      </div>

      {/* Column validation warning */}
      {!hasSelectedColumns && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive">
          <AlertCircle className="h-4 w-4" />
          <span className="text-sm">Select at least one column to import</span>
        </div>
      )}

      {/* Schema table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">Include</TableHead>
              <TableHead className="w-40">Column Name</TableHead>
              <TableHead className="w-32">Type</TableHead>
              <TableHead className="w-24">Confidence</TableHead>
              <TableHead>Sample Values</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {schema.columns.map((inferredCol, index) => {
              const editedCol = editedColumns[index];
              const confidenceLevel = getConfidenceLevel(inferredCol.confidence);
              const columnNameValidation = validateColumnName(
                editedCol.name,
                allColumnNames,
                editedCol.originalName
              );

              return (
                <TableRow
                  key={inferredCol.name}
                  className={cn(!editedCol.included && 'opacity-50')}
                >
                  {/* Include checkbox */}
                  <TableCell>
                    <Checkbox
                      checked={editedCol.included}
                      onCheckedChange={(checked) =>
                        handleColumnToggle(editedCol.originalName, checked === true)
                      }
                      aria-label={`Include ${inferredCol.name}`}
                    />
                  </TableCell>

                  {/* Column name */}
                  <TableCell>
                    {editingColumnName === editedCol.originalName ? (
                      <Input
                        value={editedCol.name}
                        onChange={(e) =>
                          handleColumnNameChange(editedCol.originalName, e.target.value)
                        }
                        onBlur={() => setEditingColumnName(null)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === 'Escape') {
                            setEditingColumnName(null);
                          }
                        }}
                        autoFocus
                        className={cn('h-8', !columnNameValidation.valid && 'border-destructive')}
                      />
                    ) : (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              className={cn(
                                'text-left font-mono text-sm hover:underline cursor-pointer',
                                !columnNameValidation.valid && 'text-destructive'
                              )}
                              onClick={() => setEditingColumnName(editedCol.originalName)}
                            >
                              {editedCol.name}
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>
                            {columnNameValidation.valid
                              ? 'Click to edit column name'
                              : columnNameValidation.error}
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )}
                  </TableCell>

                  {/* Type selector */}
                  <TableCell>
                    <Select
                      value={editedCol.type}
                      onValueChange={(value) =>
                        handleColumnTypeChange(editedCol.originalName, value as DataType)
                      }
                      disabled={!editedCol.included}
                    >
                      <SelectTrigger className="h-8 w-28">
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
                  </TableCell>

                  {/* Confidence badge */}
                  <TableCell>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger>
                          <Badge variant={getConfidenceBadgeVariant(confidenceLevel)}>
                            {confidenceLevel === 'high' && 'High'}
                            {confidenceLevel === 'medium' && 'Medium'}
                            {confidenceLevel === 'low' && 'Low'}
                          </Badge>
                        </TooltipTrigger>
                        <TooltipContent>
                          {Math.round(inferredCol.confidence * 100)}% confidence
                          {confidenceLevel === 'low' && ' - Review recommended'}
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </TableCell>

                  {/* Sample values */}
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {inferredCol.sampleValues.slice(0, 3).map((value, i) => (
                        <code
                          key={i}
                          className={cn(
                            'text-xs px-1 py-0.5 rounded bg-muted',
                            value === '' && 'italic text-muted-foreground'
                          )}
                        >
                          {formatSampleValue(value, editedCol.type)}
                        </code>
                      ))}
                      {inferredCol.sampleValues.length === 0 && (
                        <span className="text-xs text-muted-foreground italic">No samples</span>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between">
        <Button variant="outline" size="sm" onClick={handleReset}>
          <RotateCcw className="h-4 w-4 mr-1" />
          Reset to Inferred
        </Button>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleSelectAll}>
            Select All
          </Button>
          <Button variant="outline" size="sm" onClick={handleSelectNone}>
            Select None
          </Button>
        </div>
      </div>
    </div>
  );
}
