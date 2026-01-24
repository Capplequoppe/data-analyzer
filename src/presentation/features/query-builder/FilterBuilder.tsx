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
import { Filter as FilterIcon, GripVertical, Plus } from 'lucide-react';
import * as React from 'react';

import { Button, RadioGroup, RadioGroupItem, Label } from '@/presentation/components/ui';

import {
  Filter,
  LogicalOperator,
  FilterOperator,
  createSingleValue,
  ColumnReference,
} from '@domain/query';

import { ColumnWithTable } from './ColumnSelector';
import { FilterRow } from './FilterRow';
import { FilterTemplates } from './FilterTemplates';

export interface FilterBuilderProps {
  filters: Filter[];
  columns: ColumnWithTable[];
  logicalOperator: LogicalOperator;
  onAddFilter: (filter: Filter) => void;
  onUpdateFilter: (filterId: string, filter: Filter) => void;
  onRemoveFilter: (filterId: string) => void;
  onChangeLogicalOperator: (operator: LogicalOperator) => void;
  onReorderFilters?: (fromIndex: number, toIndex: number) => void;
}

/**
 * Sortable wrapper for FilterRow
 */
interface SortableFilterRowProps {
  filter: Filter;
  columns: ColumnWithTable[];
  onUpdateFilter: (filter: Filter) => void;
  onRemoveFilter: () => void;
  showDragHandle: boolean;
}

function SortableFilterRow({
  filter,
  columns,
  onUpdateFilter,
  onRemoveFilter,
  showDragHandle,
}: SortableFilterRowProps): React.ReactElement {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: filter.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="flex items-start gap-2">
      {showDragHandle && (
        <button
          {...attributes}
          {...listeners}
          className="mt-2 cursor-grab active:cursor-grabbing touch-none p-1 rounded hover:bg-muted"
          aria-label="Drag to reorder"
        >
          <GripVertical className="h-4 w-4 text-muted-foreground" />
        </button>
      )}
      <div className="flex-1">
        <FilterRow
          filter={filter}
          columns={columns}
          onUpdateFilter={onUpdateFilter}
          onRemoveFilter={onRemoveFilter}
        />
      </div>
    </div>
  );
}

/**
 * FilterBuilder Component
 *
 * Allows users to build and manage query filters.
 * Supports multiple filters with AND/OR logic and drag-to-reorder.
 */
export function FilterBuilder({
  filters,
  columns,
  logicalOperator,
  onAddFilter,
  onUpdateFilter,
  onRemoveFilter,
  onChangeLogicalOperator,
  onReorderFilters,
}: FilterBuilderProps): React.ReactElement {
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

  const handleAddFilter = () => {
    if (columns.length === 0) return;

    const firstColumn = columns[0];
    const newFilter = Filter.create({
      column: ColumnReference.create(firstColumn.tableId, firstColumn.column.name.value),
      operator: FilterOperator.EQUALS,
      value: createSingleValue(''),
      logicalOperator,
    });

    onAddFilter(newFilter);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id && onReorderFilters) {
      const oldIndex = filters.findIndex((f) => f.id === active.id);
      const newIndex = filters.findIndex((f) => f.id === over.id);

      if (oldIndex !== -1 && newIndex !== -1) {
        onReorderFilters(oldIndex, newIndex);
      }
    }
  };

  const canAddFilter = columns.length > 0;
  const showDragHandles = filters.length > 1 && !!onReorderFilters;
  const filterIds = filters.map((f) => f.id);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium">Filters</h4>
        <div className="flex items-center gap-2">
          <FilterTemplates columns={columns} onApplyTemplate={onAddFilter} />
          <Button
            variant="ghost"
            size="sm"
            onClick={handleAddFilter}
            disabled={!canAddFilter}
            className="h-8"
          >
            <Plus className="mr-1 h-4 w-4" />
            Add Filter
          </Button>
        </div>
      </div>

      {filters.length > 0 && (
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">Match:</span>
          <RadioGroup
            value={logicalOperator}
            onValueChange={(value) => onChangeLogicalOperator(value as LogicalOperator)}
            className="flex gap-4"
          >
            <div className="flex items-center gap-2">
              <RadioGroupItem value={LogicalOperator.AND} id="filter-and" />
              <Label htmlFor="filter-and" className="text-sm cursor-pointer">
                All (AND)
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <RadioGroupItem value={LogicalOperator.OR} id="filter-or" />
              <Label htmlFor="filter-or" className="text-sm cursor-pointer">
                Any (OR)
              </Label>
            </div>
          </RadioGroup>
        </div>
      )}

      {filters.length === 0 ? (
        <div className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
          <div className="flex flex-col items-center gap-2">
            <FilterIcon className="h-8 w-8 opacity-50" />
            <span>No filters applied. All rows will be included.</span>
            {canAddFilter && (
              <Button variant="outline" size="sm" onClick={handleAddFilter}>
                <Plus className="mr-1 h-4 w-4" />
                Add Filter
              </Button>
            )}
          </div>
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={filterIds} strategy={verticalListSortingStrategy}>
            <div className="space-y-2">
              {filters.map((filter, index) => (
                <React.Fragment key={filter.id}>
                  {index > 0 && (
                    <div className={`flex justify-center ${showDragHandles ? 'ml-8' : ''}`}>
                      <span className="text-xs font-medium text-muted-foreground px-2">
                        {logicalOperator}
                      </span>
                    </div>
                  )}
                  <SortableFilterRow
                    filter={filter}
                    columns={columns}
                    onUpdateFilter={(updatedFilter) => onUpdateFilter(filter.id, updatedFilter)}
                    onRemoveFilter={() => onRemoveFilter(filter.id)}
                    showDragHandle={showDragHandles}
                  />
                </React.Fragment>
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {filters.length > 0 && (
        <>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {filters.length} filter{filters.length !== 1 ? 's' : ''} applied
            </span>
            {showDragHandles && <span>Drag to reorder</span>}
          </div>
          {/* Filter summary */}
          <div className="rounded-md bg-muted/50 p-2 text-xs">
            <span className="font-medium">Summary: </span>
            <span className="text-muted-foreground">
              {filters.map((f, i) => (
                <React.Fragment key={f.id}>
                  {i > 0 && <span className="font-medium"> {logicalOperator} </span>}
                  {f.getDescription()}
                </React.Fragment>
              ))}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
