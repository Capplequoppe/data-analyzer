import { Link2 } from 'lucide-react';
import * as React from 'react';
import { useState } from 'react';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Label,
} from '@/presentation/components/ui';

import { Table, Relationship } from '@domain/data-management/entities';
import { JoinType, getAllJoinTypes, getJoinTypeDisplayName } from '@domain/query';
import { TableId, RelationshipId } from '@domain/shared';

export interface JoinDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sourceTableId: TableId;
  relationships: Relationship[];
  tables: Table[];
  existingJoinRelationshipIds: RelationshipId[];
  onAddJoin: (relationshipId: RelationshipId, joinType: JoinType) => void;
}

/**
 * JoinDialog Component
 *
 * Dialog for adding a new join to the query.
 * Shows available relationships and join type selection.
 */
export function JoinDialog({
  open,
  onOpenChange,
  sourceTableId,
  relationships,
  tables,
  existingJoinRelationshipIds,
  onAddJoin,
}: JoinDialogProps): React.ReactElement {
  const [selectedRelationshipId, setSelectedRelationshipId] = useState<RelationshipId | null>(null);
  const [joinType, setJoinType] = useState<JoinType>(JoinType.LEFT);

  // Filter relationships that include the source table and aren't already joined
  const availableRelationships = relationships.filter(
    (r) =>
      (r.sourceTableId === sourceTableId || r.targetTableId === sourceTableId) &&
      !existingJoinRelationshipIds.includes(r.id)
  );

  const selectedRelationship = selectedRelationshipId
    ? relationships.find((r) => r.id === selectedRelationshipId)
    : null;

  const getTargetTable = (relationship: Relationship): Table | undefined => {
    const targetTableId =
      relationship.sourceTableId === sourceTableId
        ? relationship.targetTableId
        : relationship.sourceTableId;
    return tables.find((t) => t.id === targetTableId);
  };

  const handleAdd = () => {
    if (selectedRelationshipId) {
      onAddJoin(selectedRelationshipId, joinType);
      setSelectedRelationshipId(null);
      setJoinType(JoinType.LEFT);
      onOpenChange(false);
    }
  };

  const handleCancel = () => {
    setSelectedRelationshipId(null);
    setJoinType(JoinType.LEFT);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link2 className="h-5 w-5" />
            Add Join
          </DialogTitle>
          <DialogDescription>Select a related table to join to your query.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Related Table</Label>
            {availableRelationships.length === 0 ? (
              <div className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
                No available relationships to join.
              </div>
            ) : (
              <Select
                value={selectedRelationshipId ?? ''}
                onValueChange={(value) => setSelectedRelationshipId(value as RelationshipId)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a table to join..." />
                </SelectTrigger>
                <SelectContent>
                  {availableRelationships.map((rel) => {
                    const targetTable = getTargetTable(rel);
                    return (
                      <SelectItem key={rel.id} value={rel.id}>
                        <div className="flex flex-col">
                          <span>{targetTable?.name.value ?? 'Unknown'}</span>
                          <span className="text-xs text-muted-foreground">
                            via {rel.sourceColumnName.value} → {rel.targetColumnName.value}
                          </span>
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            )}
          </div>

          {selectedRelationship && (
            <>
              <div className="rounded-md bg-muted p-3 text-sm">
                <div className="font-medium">Join Condition:</div>
                <div className="mt-1 text-muted-foreground">
                  {selectedRelationship.sourceColumnName.value} ={' '}
                  {selectedRelationship.targetColumnName.value}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Join Type</Label>
                <Select value={joinType} onValueChange={(value) => setJoinType(value as JoinType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {getAllJoinTypes().map((type) => (
                      <SelectItem key={type} value={type}>
                        <div className="flex flex-col">
                          <span>{getJoinTypeDisplayName(type)}</span>
                          <span className="text-xs text-muted-foreground">
                            {type === JoinType.INNER && 'Only matching rows from both tables'}
                            {type === JoinType.LEFT && 'All rows from source, matching from target'}
                            {type === JoinType.RIGHT &&
                              'All rows from target, matching from source'}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleCancel}>
            Cancel
          </Button>
          <Button onClick={handleAdd} disabled={!selectedRelationshipId}>
            Add Join
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
