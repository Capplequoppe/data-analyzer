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
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, X, Edit2, Check } from 'lucide-react';
import * as React from 'react';
import { useState } from 'react';

import { Button, Input, Badge, ScrollArea } from '@/presentation/components/ui';

import { DataType } from '@domain/data-management/value-objects';

import { ColumnWithTable } from './ColumnSelector';

export interface SelectedColumnWithAlias extends ColumnWithTable {
  alias?: string;
}

export interface SelectedColumnsListProps {
  columns: SelectedColumnWithAlias[];
  onRemoveColumn: (column: SelectedColumnWithAlias) => void;
  onUpdateAlias: (column: SelectedColumnWithAlias, alias: string | undefined) => void;
  onReorderColumns?: (fromIndex: number, toIndex: number) => void;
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
 * Get unique key for a column
 */
function getColumnKey(col: SelectedColumnWithAlias): string {
  return `${col.tableId}::${col.column.name.value}`;
}

/**
 * Sortable column item component
 */
interface SortableColumnItemProps {
  column: SelectedColumnWithAlias;
  index: number;
  isEditing: boolean;
  editValue: string;
  onStartEdit: () => void;
  onSaveAlias: () => void;
  onCancelEdit: () => void;
  onEditValueChange: (value: string) => void;
  onRemove: () => void;
}

function SortableColumnItem({
  column,
  index,
  isEditing,
  editValue,
  onStartEdit,
  onSaveAlias,
  onCancelEdit,
  onEditValueChange,
  onRemove,
}: SortableColumnItemProps): React.ReactElement {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: getColumnKey(column),
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const displayName = column.column.displayName || column.column.name.value;

  const handleKeyDown = (e: React.KeyboardEvent): void => {
    if (e.key === 'Enter') {
      onSaveAlias();
    } else if (e.key === 'Escape') {
      onCancelEdit();
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-2 rounded-md border bg-background p-2"
    >
      <button
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing touch-none"
        aria-label="Drag to reorder"
      >
        <GripVertical className="h-4 w-4 text-muted-foreground" />
      </button>
      <span className="text-xs text-muted-foreground w-4">{index + 1}.</span>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm truncate">{displayName}</span>
          <Badge variant={getTypeBadgeVariant(column.column.dataType)} className="text-xs shrink-0">
            {column.column.dataType}
          </Badge>
        </div>

        {isEditing ? (
          <div className="mt-1 flex items-center gap-1">
            <Input
              value={editValue}
              onChange={(e) => onEditValueChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Column alias..."
              className="h-7 text-xs"
              autoFocus
            />
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onSaveAlias}>
              <Check className="h-3 w-3" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onCancelEdit}>
              <X className="h-3 w-3" />
            </Button>
          </div>
        ) : column.alias ? (
          <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
            <span>as</span>
            <span className="font-mono">{column.alias}</span>
            <Button variant="ghost" size="icon" className="h-5 w-5" onClick={onStartEdit}>
              <Edit2 className="h-3 w-3" />
            </Button>
          </div>
        ) : (
          <Button
            variant="link"
            size="sm"
            className="h-5 p-0 text-xs text-muted-foreground"
            onClick={onStartEdit}
          >
            + Add alias
          </Button>
        )}
      </div>

      <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={onRemove}>
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}

/**
 * SelectedColumnsList Component
 *
 * Displays selected columns with alias editing capability and drag-to-reorder.
 */
export function SelectedColumnsList({
  columns,
  onRemoveColumn,
  onUpdateAlias,
  onReorderColumns,
}: SelectedColumnsListProps): React.ReactElement {
  const [editingColumn, setEditingColumn] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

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

  const handleStartEdit = (col: SelectedColumnWithAlias): void => {
    setEditingColumn(getColumnKey(col));
    setEditValue(col.alias ?? '');
  };

  const handleSaveAlias = (col: SelectedColumnWithAlias): void => {
    onUpdateAlias(col, editValue.trim() || undefined);
    setEditingColumn(null);
    setEditValue('');
  };

  const handleCancelEdit = (): void => {
    setEditingColumn(null);
    setEditValue('');
  };

  const handleDragEnd = (event: DragEndEvent): void => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = columns.findIndex((col) => getColumnKey(col) === active.id);
      const newIndex = columns.findIndex((col) => getColumnKey(col) === over.id);

      if (oldIndex !== -1 && newIndex !== -1 && onReorderColumns) {
        onReorderColumns(oldIndex, newIndex);
      }
    }
  };

  if (columns.length === 0) {
    return (
      <div className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
        No columns selected. Click on columns above to select them.
      </div>
    );
  }

  const columnIds = columns.map(getColumnKey);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">
          {columns.length} column{columns.length !== 1 ? 's' : ''} selected
        </span>
        {onReorderColumns && <span className="text-xs text-muted-foreground">Drag to reorder</span>}
      </div>
      <ScrollArea className="h-[200px] rounded-md border">
        <div className="p-2 space-y-1">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={columnIds} strategy={verticalListSortingStrategy}>
              {columns.map((col, index) => {
                const key = getColumnKey(col);
                return (
                  <SortableColumnItem
                    key={key}
                    column={col}
                    index={index}
                    isEditing={editingColumn === key}
                    editValue={editValue}
                    onStartEdit={() => handleStartEdit(col)}
                    onSaveAlias={() => handleSaveAlias(col)}
                    onCancelEdit={handleCancelEdit}
                    onEditValueChange={setEditValue}
                    onRemove={() => onRemoveColumn(col)}
                  />
                );
              })}
            </SortableContext>
          </DndContext>
        </div>
      </ScrollArea>
    </div>
  );
}
