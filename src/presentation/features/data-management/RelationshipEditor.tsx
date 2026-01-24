import { AlertTriangle, Check, HelpCircle, Link2, Loader2, Trash2 } from 'lucide-react';
import { useState, useEffect, useCallback, useMemo } from 'react';

import type { Table, Relationship } from '@domain/data-management/entities';
import {
  RelationshipType,
  getRelationshipTypeDisplayName,
  getRelationshipTypeDescription,
  getAllRelationshipTypes,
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
  Label,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  Input,
} from '@presentation/components/ui';

// ============================================================================
// Types
// ============================================================================

export interface RelationshipEditorProps {
  /** Whether the dialog is open */
  open: boolean;
  /** Callback when open state changes */
  onOpenChange: (open: boolean) => void;
  /** All available tables */
  tables: Table[];
  /** Pre-selected source table ID (when launched from a specific table) */
  sourceTableId?: TableId;
  /** Existing relationship to edit (undefined for create mode) */
  existingRelationship?: Relationship;
  /** Callback when relationship is saved */
  onSave: (data: CreateRelationshipData) => Promise<void>;
  /** Callback when relationship is deleted */
  onDelete?: (relationshipId: string) => Promise<void>;
}

export interface CreateRelationshipData {
  name: string | null;
  sourceTableId: TableId;
  sourceColumnName: string;
  targetTableId: TableId;
  targetColumnName: string;
  type: RelationshipType;
}

interface ColumnMatch {
  sourceColumn: string;
  targetColumn: string;
  score: 'exact' | 'similar' | 'type_match';
  sourceType: string;
  targetType: string;
}

// ============================================================================
// Helper Functions
// ============================================================================

function findColumnMatches(sourceTable: Table, targetTable: Table): ColumnMatch[] {
  const matches: ColumnMatch[] = [];

  for (const sourceCol of sourceTable.columns) {
    for (const targetCol of targetTable.columns) {
      const sourceNameLower = sourceCol.name.value.toLowerCase();
      const targetNameLower = targetCol.name.value.toLowerCase();

      // Exact name match
      if (sourceNameLower === targetNameLower) {
        matches.push({
          sourceColumn: sourceCol.name.value,
          targetColumn: targetCol.name.value,
          score: 'exact',
          sourceType: sourceCol.dataType,
          targetType: targetCol.dataType,
        });
        continue;
      }

      // Similar name match
      if (
        sourceNameLower.includes(targetNameLower) ||
        targetNameLower.includes(sourceNameLower) ||
        sourceNameLower.replace(/_id$/, '') === targetNameLower.replace(/_id$/, '') ||
        sourceNameLower.replace(/id$/, '') === targetNameLower.replace(/id$/, '')
      ) {
        matches.push({
          sourceColumn: sourceCol.name.value,
          targetColumn: targetCol.name.value,
          score: 'similar',
          sourceType: sourceCol.dataType,
          targetType: targetCol.dataType,
        });
      }
    }
  }

  // Sort by score priority
  const scoreOrder = { exact: 0, similar: 1, type_match: 2 };
  return matches.sort((a, b) => scoreOrder[a.score] - scoreOrder[b.score]);
}

// ============================================================================
// Component
// ============================================================================

export function RelationshipEditor({
  open,
  onOpenChange,
  tables,
  sourceTableId: initialSourceTableId,
  existingRelationship,
  onSave,
  onDelete,
}: RelationshipEditorProps): React.ReactElement {
  // State
  const [sourceTableId, setSourceTableId] = useState<string>(
    existingRelationship?.sourceTableId ?? initialSourceTableId ?? ''
  );
  const [sourceColumnName, setSourceColumnName] = useState<string>(
    existingRelationship?.sourceColumnName.value ?? ''
  );
  const [targetTableId, setTargetTableId] = useState<string>(
    existingRelationship?.targetTableId ?? ''
  );
  const [targetColumnName, setTargetColumnName] = useState<string>(
    existingRelationship?.targetColumnName.value ?? ''
  );
  const [relationshipType, setRelationshipType] = useState<RelationshipType>(
    existingRelationship?.type ?? RelationshipType.ONE_TO_MANY
  );
  const [relationshipName, setRelationshipName] = useState<string>(
    existingRelationship?.name ?? ''
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const isEditMode = !!existingRelationship;

  // Derived data
  const sourceTable = useMemo(
    () => tables.find((t) => t.id === sourceTableId),
    [tables, sourceTableId]
  );

  const targetTable = useMemo(
    () => tables.find((t) => t.id === targetTableId),
    [tables, targetTableId]
  );

  const availableTargetTables = useMemo(
    () => tables.filter((t) => t.id !== sourceTableId),
    [tables, sourceTableId]
  );

  const columnMatches = useMemo(() => {
    if (!sourceTable || !targetTable) return [];
    return findColumnMatches(sourceTable, targetTable);
  }, [sourceTable, targetTable]);

  const selectedSourceColumn = useMemo(
    () => sourceTable?.getColumn(sourceColumnName),
    [sourceTable, sourceColumnName]
  );

  const selectedTargetColumn = useMemo(
    () => targetTable?.getColumn(targetColumnName),
    [targetTable, targetColumnName]
  );

  const typesMatch = useMemo(() => {
    if (!selectedSourceColumn || !selectedTargetColumn) return true;
    return selectedSourceColumn.dataType === selectedTargetColumn.dataType;
  }, [selectedSourceColumn, selectedTargetColumn]);

  const canSave = useMemo(() => {
    return (
      sourceTableId &&
      sourceColumnName &&
      targetTableId &&
      targetColumnName &&
      sourceTableId !== targetTableId
    );
  }, [sourceTableId, sourceColumnName, targetTableId, targetColumnName]);

  // Reset form when opening
  useEffect(() => {
    if (open) {
      if (existingRelationship) {
        setSourceTableId(existingRelationship.sourceTableId);
        setSourceColumnName(existingRelationship.sourceColumnName.value);
        setTargetTableId(existingRelationship.targetTableId);
        setTargetColumnName(existingRelationship.targetColumnName.value);
        setRelationshipType(existingRelationship.type);
        setRelationshipName(existingRelationship.name ?? '');
      } else {
        setSourceTableId(initialSourceTableId ?? '');
        setSourceColumnName('');
        setTargetTableId('');
        setTargetColumnName('');
        setRelationshipType(RelationshipType.ONE_TO_MANY);
        setRelationshipName('');
      }
      setError(null);
    }
  }, [open, existingRelationship, initialSourceTableId]);

  // Auto-select matching column when source column is selected
  useEffect(() => {
    if (sourceColumnName && targetTable && !targetColumnName) {
      const match = columnMatches.find((m) => m.sourceColumn === sourceColumnName);
      if (match) {
        setTargetColumnName(match.targetColumn);
      }
    }
  }, [sourceColumnName, targetTable, targetColumnName, columnMatches]);

  // Handlers
  const handleSourceTableChange = useCallback(
    (value: string) => {
      setSourceTableId(value);
      setSourceColumnName('');
      // Reset target if it was the same
      if (value === targetTableId) {
        setTargetTableId('');
        setTargetColumnName('');
      }
    },
    [targetTableId]
  );

  const handleTargetTableChange = useCallback((value: string) => {
    setTargetTableId(value);
    setTargetColumnName('');
  }, []);

  const handleSave = useCallback(async () => {
    if (!canSave) return;

    setIsSaving(true);
    setError(null);

    try {
      await onSave({
        name: relationshipName.trim() || null,
        sourceTableId: sourceTableId as TableId,
        sourceColumnName,
        targetTableId: targetTableId as TableId,
        targetColumnName,
        type: relationshipType,
      });
      onOpenChange(false);
    } catch (err) {
      console.error('Failed to save relationship:', err);
      setError(err instanceof Error ? err.message : 'Failed to save relationship');
    } finally {
      setIsSaving(false);
    }
  }, [
    canSave,
    onSave,
    relationshipName,
    sourceTableId,
    sourceColumnName,
    targetTableId,
    targetColumnName,
    relationshipType,
    onOpenChange,
  ]);

  const handleDelete = useCallback(async () => {
    if (!existingRelationship || !onDelete) return;

    setIsDeleting(true);
    setError(null);

    try {
      await onDelete(existingRelationship.id);
      onOpenChange(false);
    } catch (err) {
      console.error('Failed to delete relationship:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete relationship');
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  }, [existingRelationship, onDelete, onOpenChange]);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{isEditMode ? 'Edit Relationship' : 'Create Relationship'}</DialogTitle>
            <DialogDescription>
              Define a relationship between two tables. This helps with queries and data navigation.
            </DialogDescription>
          </DialogHeader>

          {error && (
            <div className="flex items-center gap-2 p-3 bg-destructive/10 text-destructive rounded-md">
              <AlertTriangle className="h-4 w-4" />
              <span className="text-sm">{error}</span>
            </div>
          )}

          <div className="space-y-6 py-4">
            {/* Source Table & Column */}
            <div className="space-y-4">
              <h4 className="text-sm font-medium">Source (Foreign Key Side)</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Table</Label>
                  <Select value={sourceTableId} onValueChange={handleSourceTableChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select source table" />
                    </SelectTrigger>
                    <SelectContent>
                      {tables.map((table) => (
                        <SelectItem key={table.id} value={table.id}>
                          {table.name.displayName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Column</Label>
                  <Select
                    value={sourceColumnName}
                    onValueChange={setSourceColumnName}
                    disabled={!sourceTable}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select column" />
                    </SelectTrigger>
                    <SelectContent>
                      {sourceTable?.columns.map((col) => (
                        <SelectItem key={col.name.value} value={col.name.value}>
                          <div className="flex items-center gap-2">
                            <span>{col.name.value}</span>
                            <Badge variant="outline" className="text-xs">
                              {col.dataType}
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center">
              <Link2 className="h-5 w-5 text-muted-foreground rotate-90" />
            </div>

            {/* Target Table & Column */}
            <div className="space-y-4">
              <h4 className="text-sm font-medium">Target (Referenced Table)</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Table</Label>
                  <Select
                    value={targetTableId}
                    onValueChange={handleTargetTableChange}
                    disabled={!sourceTableId}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select target table" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableTargetTables.map((table) => {
                        const hasMatch = sourceTable
                          ? findColumnMatches(sourceTable, table).some((m) => m.score === 'exact')
                          : false;
                        return (
                          <SelectItem key={table.id} value={table.id}>
                            <div className="flex items-center gap-2">
                              <span>{table.name.displayName}</span>
                              {hasMatch && (
                                <Badge variant="secondary" className="text-xs">
                                  <Check className="h-3 w-3 mr-1" />
                                  Match
                                </Badge>
                              )}
                            </div>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Column</Label>
                  <Select
                    value={targetColumnName}
                    onValueChange={setTargetColumnName}
                    disabled={!targetTable}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select column" />
                    </SelectTrigger>
                    <SelectContent>
                      {targetTable?.columns.map((col) => {
                        const isMatch = columnMatches.some(
                          (m) =>
                            m.sourceColumn === sourceColumnName && m.targetColumn === col.name.value
                        );
                        return (
                          <SelectItem key={col.name.value} value={col.name.value}>
                            <div className="flex items-center gap-2">
                              <span>{col.name.value}</span>
                              <Badge variant="outline" className="text-xs">
                                {col.dataType}
                              </Badge>
                              {isMatch && (
                                <Badge variant="secondary" className="text-xs">
                                  <Check className="h-3 w-3" />
                                </Badge>
                              )}
                            </div>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Type mismatch warning */}
              {selectedSourceColumn && selectedTargetColumn && !typesMatch && (
                <div className="flex items-center gap-2 p-3 bg-amber-500/10 text-amber-600 rounded-md">
                  <AlertTriangle className="h-4 w-4" />
                  <span className="text-sm">
                    Type mismatch: {selectedSourceColumn.dataType} vs{' '}
                    {selectedTargetColumn.dataType}
                  </span>
                </div>
              )}
            </div>

            <Separator />

            {/* Relationship Type */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-medium">Relationship Type</h4>
                <Tooltip>
                  <TooltipTrigger>
                    <HelpCircle className="h-4 w-4 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p>
                      <strong>One-to-One:</strong> Each source row matches at most one target row.
                    </p>
                    <p className="mt-1">
                      <strong>One-to-Many:</strong> Each target row can have many source rows
                      pointing to it.
                    </p>
                    <p className="mt-1">
                      <strong>Many-to-One:</strong> Many source rows reference a single target row.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>

              <RadioGroup
                value={relationshipType}
                onValueChange={(value) => setRelationshipType(value as RelationshipType)}
                className="space-y-2"
              >
                {getAllRelationshipTypes().map((type) => (
                  <div key={type} className="flex items-start gap-3 p-3 border rounded-lg">
                    <RadioGroupItem value={type} id={type} className="mt-0.5" />
                    <Label htmlFor={type} className="flex-1 cursor-pointer">
                      <div className="font-medium">{getRelationshipTypeDisplayName(type)}</div>
                      <div className="text-sm text-muted-foreground">
                        {getRelationshipTypeDescription(type)}
                      </div>
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            {/* Relationship Name */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label htmlFor="relationship-name">Name (Optional)</Label>
              </div>
              <Input
                id="relationship-name"
                value={relationshipName}
                onChange={(e) => setRelationshipName(e.target.value)}
                placeholder={
                  sourceTable && targetTable
                    ? `${sourceTable.name.value}_${targetTable.name.value}`
                    : 'e.g., customer_orders'
                }
              />
            </div>

            {/* Preview */}
            {sourceTable && targetTable && sourceColumnName && targetColumnName && (
              <div className="p-4 bg-muted rounded-lg">
                <div className="flex items-center gap-2 text-sm font-medium mb-2">
                  <Link2 className="h-4 w-4" />
                  Preview
                </div>
                <p className="text-sm text-muted-foreground font-mono">
                  {sourceTable.name.value}.{sourceColumnName} → {targetTable.name.value}.
                  {targetColumnName}
                </p>
                <Badge variant="outline" className="mt-2">
                  {getRelationshipTypeDisplayName(relationshipType)}
                </Badge>
              </div>
            )}
          </div>

          <DialogFooter className="flex-shrink-0 border-t pt-4">
            {isEditMode && onDelete && (
              <Button
                variant="destructive"
                onClick={() => setShowDeleteConfirm(true)}
                disabled={isSaving || isDeleting}
                className="mr-auto"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
            )}

            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={!canSave || isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : isEditMode ? (
                'Update'
              ) : (
                'Create'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Relationship?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this relationship. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
