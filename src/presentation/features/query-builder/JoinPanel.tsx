import { Link2, Plus, X } from 'lucide-react';
import * as React from 'react';

import { Button, Badge, Card, CardContent } from '@/presentation/components/ui';

import { Table, Relationship } from '@domain/data-management/entities';
import { Join, JoinType } from '@domain/query';
import { TableId, RelationshipId } from '@domain/shared';

export interface JoinInfo {
  join: Join;
  relationship: Relationship;
  targetTable: Table;
}

export interface JoinPanelProps {
  joins: JoinInfo[];
  availableRelationships: Relationship[];
  availableTables: Table[];
  sourceTableId: TableId | null;
  onAddJoin: () => void;
  onRemoveJoin: (relationshipId: RelationshipId) => void;
  onChangeJoinType: (relationshipId: RelationshipId, joinType: JoinType) => void;
}

/**
 * Get badge variant for join type
 */
function getJoinTypeBadgeVariant(type: JoinType): 'default' | 'secondary' | 'outline' {
  switch (type) {
    case JoinType.INNER:
      return 'default';
    case JoinType.LEFT:
      return 'secondary';
    case JoinType.RIGHT:
      return 'outline';
    default:
      return 'secondary';
  }
}

/**
 * JoinPanel Component
 *
 * Displays current joins and allows adding/removing joins.
 */
export function JoinPanel({
  joins,
  availableRelationships,
  sourceTableId,
  onAddJoin,
  onRemoveJoin,
}: JoinPanelProps): React.ReactElement {
  // Check if there are relationships available to add
  const canAddJoin =
    sourceTableId !== null &&
    availableRelationships.some(
      (r) =>
        (r.sourceTableId === sourceTableId || r.targetTableId === sourceTableId) &&
        !joins.some((j) => j.relationship.id === r.id)
    );

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium">Joins</h4>
        <Button
          variant="ghost"
          size="sm"
          onClick={onAddJoin}
          disabled={!canAddJoin}
          className="h-8"
        >
          <Plus className="mr-1 h-4 w-4" />
          Add Join
        </Button>
      </div>

      {joins.length === 0 ? (
        <div className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
          {sourceTableId ? (
            canAddJoin ? (
              <div className="flex flex-col items-center gap-2">
                <Link2 className="h-8 w-8 opacity-50" />
                <span>No joins added. Click "Add Join" to include related tables.</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <Link2 className="h-8 w-8 opacity-50" />
                <span>No relationships available for this table.</span>
              </div>
            )
          ) : (
            <span>Select a source table first</span>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {joins.map(({ join, relationship, targetTable }) => (
            <Card key={join.relationshipId} className="relative">
              <CardContent className="flex items-center justify-between py-3 px-4">
                <div className="flex items-center gap-3">
                  <Badge variant={getJoinTypeBadgeVariant(join.joinType)}>{join.joinType}</Badge>
                  <div className="flex flex-col">
                    <span className="font-medium">{targetTable.name.value}</span>
                    <span className="text-xs text-muted-foreground">
                      on {relationship.sourceColumnName.value} ={' '}
                      {relationship.targetColumnName.value}
                    </span>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onRemoveJoin(join.relationshipId)}
                  className="h-8 w-8"
                >
                  <X className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
