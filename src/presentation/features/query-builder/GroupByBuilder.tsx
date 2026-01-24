import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  horizontalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Layers, Lightbulb, X } from 'lucide-react';
import * as React from 'react';
import { useMemo, useState } from 'react';

import {
  Button,
  Badge,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Alert,
  AlertDescription,
} from '@/presentation/components/ui';

import { DataType } from '@domain/data-management/value-objects';
import { ColumnReference } from '@domain/query';

import { ColumnWithTable } from './ColumnSelector';

export interface GroupByBuilderProps {
  groupByColumns: ColumnReference[];
  columns: ColumnWithTable[];
  selectedColumns?: ColumnWithTable[];
  onAddGroupBy: (column: ColumnReference) => void;
  onRemoveGroupBy: (columnName: string, tableId: string) => void;
  onReorderGroupBy?: (fromIndex: number, toIndex: number) => void;
  hasAggregations: boolean;
}

/**
 * Sortable group by item
 */
interface SortableGroupByItemProps {
  colRef: ColumnReference;
  colInfo: ColumnWithTable | undefined;
  onRemove: () => void;
  showHandle: boolean;
}

function SortableGroupByItem({
  colRef,
  colInfo,
  onRemove,
  showHandle,
}: SortableGroupByItemProps): React.ReactElement {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `${colRef.tableId}::${colRef.columnName}`,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-1 rounded-md border bg-muted/50 px-2 py-1"
    >
      {showHandle && (
        <button
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing touch-none"
          aria-label="Drag to reorder"
        >
          <GripVertical className="h-3 w-3 text-muted-foreground" />
        </button>
      )}
      <span className="text-sm">{colInfo?.column.displayName || colRef.columnName}</span>
      {colInfo && (
        <Badge variant={getTypeBadgeVariant(colInfo.column.dataType)} className="text-xs">
          {colInfo.column.dataType}
        </Badge>
      )}
      <Button variant="ghost" size="icon" className="h-5 w-5 ml-1" onClick={onRemove}>
        <X className="h-3 w-3" />
      </Button>
    </div>
  );
}

/**
 * Get badge variant for data type
 */
function getTypeBadgeVariant(type: DataType): 'default' | 'secondary' | 'outline' | 'destructive' {
  switch (type) {
    case DataType.INTEGER:
    case DataType.DECIMAL:
      return 'default';
    case DataType.TEXT:
      return 'secondary';
    case DataType.BOOLEAN:
      return 'outline';
    case DataType.DATE:
    case DataType.TIMESTAMP:
      return 'destructive';
    default:
      return 'secondary';
  }
}

/**
 * GroupByBuilder Component
 *
 * Allows users to select columns to group by in aggregation queries.
 * Includes auto-suggestions and drag-to-reorder.
 */
export function GroupByBuilder({
  groupByColumns,
  columns,
  selectedColumns = [],
  onAddGroupBy,
  onRemoveGroupBy,
  onReorderGroupBy,
  hasAggregations,
}: GroupByBuilderProps): React.ReactElement {
  const [showSuggestions, setShowSuggestions] = useState(true);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Get columns that aren't already in group by
  const availableColumns = useMemo(() => {
    return columns.filter(
      (col) =>
        !groupByColumns.some(
          (g) => g.columnName === col.column.name.value && g.tableId === col.tableId
        )
    );
  }, [columns, groupByColumns]);

  // Generate suggestions based on selected columns and aggregations
  const suggestions = useMemo(() => {
    if (!hasAggregations || groupByColumns.length > 0) return [];

    // Suggest selected columns that are good for grouping (text, date types)
    const goodForGrouping = selectedColumns.filter((col) => {
      const type = col.column.dataType;
      return (
        type === DataType.TEXT ||
        type === DataType.DATE ||
        type === DataType.TIMESTAMP ||
        type === DataType.BOOLEAN
      );
    });

    // Return top 3 suggestions
    return goodForGrouping.slice(0, 3);
  }, [hasAggregations, groupByColumns.length, selectedColumns]);

  const handleAddColumn = (value: string) => {
    const [tableId, columnName] = value.split('::');
    const col = columns.find((c) => c.tableId === tableId && c.column.name.value === columnName);

    if (col) {
      onAddGroupBy(ColumnReference.create(col.tableId, col.column.name.value));
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id && onReorderGroupBy) {
      const oldIndex = groupByColumns.findIndex(
        (c) => `${c.tableId}::${c.columnName}` === active.id
      );
      const newIndex = groupByColumns.findIndex((c) => `${c.tableId}::${c.columnName}` === over.id);

      if (oldIndex !== -1 && newIndex !== -1) {
        onReorderGroupBy(oldIndex, newIndex);
      }
    }
  };

  const handleApplySuggestion = (col: ColumnWithTable) => {
    onAddGroupBy(ColumnReference.create(col.tableId, col.column.name.value));
    setShowSuggestions(false);
  };

  // Find column info for display
  const getColumnInfo = (colRef: ColumnReference): ColumnWithTable | undefined => {
    return columns.find(
      (c) => c.column.name.value === colRef.columnName && c.tableId === colRef.tableId
    );
  };

  const showDragHandles = groupByColumns.length > 1 && !!onReorderGroupBy;
  const groupByIds = groupByColumns.map((c) => `${c.tableId}::${c.columnName}`);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium">Group By</h4>
        {availableColumns.length > 0 && (
          <Select onValueChange={handleAddColumn}>
            <SelectTrigger className="w-[180px] h-8">
              <SelectValue placeholder="Add column..." />
            </SelectTrigger>
            <SelectContent>
              {availableColumns.map((col) => (
                <SelectItem
                  key={`${col.tableId}::${col.column.name.value}`}
                  value={`${col.tableId}::${col.column.name.value}`}
                >
                  <div className="flex items-center gap-2">
                    <span>{col.column.displayName || col.column.name.value}</span>
                    <Badge variant={getTypeBadgeVariant(col.column.dataType)} className="text-xs">
                      {col.column.dataType}
                    </Badge>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {/* Auto-suggestions */}
      {showSuggestions && suggestions.length > 0 && (
        <Alert className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
          <Lightbulb className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <AlertDescription className="flex items-center justify-between">
            <span className="text-sm text-blue-800 dark:text-blue-200">
              Suggested: Group by{' '}
              {suggestions.map((s, i) => (
                <React.Fragment key={s.column.name.value}>
                  {i > 0 && ', '}
                  <button
                    onClick={() => handleApplySuggestion(s)}
                    className="font-medium underline hover:no-underline"
                  >
                    {s.column.displayName || s.column.name.value}
                  </button>
                </React.Fragment>
              ))}
              ?
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 text-xs"
              onClick={() => setShowSuggestions(false)}
            >
              Dismiss
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {groupByColumns.length === 0 ? (
        <div className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
          <div className="flex flex-col items-center gap-2">
            <Layers className="h-8 w-8 opacity-50" />
            {hasAggregations ? (
              <span>No grouping. The entire table will be aggregated into a single row.</span>
            ) : (
              <span>No grouping configured.</span>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Group results by these columns:</p>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={groupByIds} strategy={horizontalListSortingStrategy}>
              <div className="flex flex-wrap gap-2">
                {groupByColumns.map((colRef) => {
                  const colInfo = getColumnInfo(colRef);
                  return (
                    <SortableGroupByItem
                      key={`${colRef.tableId}-${colRef.columnName}`}
                      colRef={colRef}
                      colInfo={colInfo}
                      onRemove={() => onRemoveGroupBy(colRef.columnName, colRef.tableId)}
                      showHandle={showDragHandles}
                    />
                  );
                })}
              </div>
            </SortableContext>
          </DndContext>
          <p className="text-xs text-muted-foreground">
            Results will show one row per unique combination of{' '}
            {groupByColumns.map((c) => c.columnName).join(' + ')}.
            {showDragHandles && ' Drag to reorder.'}
          </p>
        </div>
      )}
    </div>
  );
}
