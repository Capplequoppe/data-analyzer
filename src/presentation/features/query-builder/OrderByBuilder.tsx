import { ArrowDown, ArrowUp, ArrowUpDown, Plus, X } from 'lucide-react';
import * as React from 'react';
import { useMemo } from 'react';

import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Badge,
} from '@/presentation/components/ui';

import { DataType } from '@domain/data-management/value-objects';
import { OrderBy, ColumnReference, Aggregation, type SortDirection } from '@domain/query';

import { ColumnWithTable } from './ColumnSelector';

export interface OrderByBuilderProps {
  orderByItems: OrderBy[];
  columns: ColumnWithTable[];
  aggregations: Aggregation[];
  onAddOrderBy: (orderBy: OrderBy) => void;
  onUpdateOrderBy: (index: number, orderBy: OrderBy) => void;
  onRemoveOrderBy: (index: number) => void;
  onReorderOrderBy: (fromIndex: number, toIndex: number) => void;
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

interface OrderByOption {
  value: string;
  label: string;
  type: 'column' | 'aggregation';
  dataType?: DataType;
  column?: ColumnReference;
  alias?: string;
}

/**
 * OrderByBuilder Component
 *
 * Allows users to configure ORDER BY clauses for their query.
 * Supports ordering by columns and aggregation aliases.
 */
export function OrderByBuilder({
  orderByItems,
  columns,
  aggregations,
  onAddOrderBy,
  onUpdateOrderBy,
  onRemoveOrderBy,
}: OrderByBuilderProps): React.ReactElement {
  // Build list of orderable options (columns + aggregation aliases)
  const orderableOptions = useMemo<OrderByOption[]>(() => {
    const options: OrderByOption[] = [];

    // Add columns
    for (const col of columns) {
      options.push({
        value: `col::${col.tableId}::${col.column.name.value}`,
        label: col.column.displayName || col.column.name.value,
        type: 'column',
        dataType: col.column.dataType,
        column: ColumnReference.create(col.tableId, col.column.name.value),
      });
    }

    // Add aggregation aliases
    for (const agg of aggregations) {
      options.push({
        value: `agg::${agg.alias}`,
        label: agg.alias,
        type: 'aggregation',
        alias: agg.alias,
      });
    }

    return options;
  }, [columns, aggregations]);

  const handleAddOrderBy = () => {
    if (orderableOptions.length === 0) return;

    const firstOption = orderableOptions[0];
    let newOrderBy: OrderBy;

    if (firstOption.type === 'column' && firstOption.column) {
      newOrderBy = OrderBy.createWithColumn(firstOption.column, 'ASC');
    } else if (firstOption.alias) {
      newOrderBy = OrderBy.createWithAlias(firstOption.alias, 'ASC');
    } else {
      return;
    }

    onAddOrderBy(newOrderBy);
  };

  const handleTargetChange = (index: number, value: string) => {
    const option = orderableOptions.find((o) => o.value === value);
    if (!option) return;

    const currentDirection = orderByItems[index]?.direction ?? 'ASC';
    let newOrderBy: OrderBy;

    if (option.type === 'column' && option.column) {
      newOrderBy = OrderBy.createWithColumn(option.column, currentDirection);
    } else if (option.alias) {
      newOrderBy = OrderBy.createWithAlias(option.alias, currentDirection);
    } else {
      return;
    }

    onUpdateOrderBy(index, newOrderBy);
  };

  const handleDirectionChange = (index: number, direction: SortDirection) => {
    const current = orderByItems[index];
    if (!current) return;

    let newOrderBy: OrderBy;
    if (current.isAlias) {
      newOrderBy = OrderBy.createWithAlias(current.getTargetString(), direction);
    } else {
      newOrderBy = OrderBy.createWithColumn(current.target as ColumnReference, direction);
    }

    onUpdateOrderBy(index, newOrderBy);
  };

  const getSelectedValue = (orderBy: OrderBy): string => {
    if (orderBy.isAlias) {
      return `agg::${orderBy.getTargetString()}`;
    }
    const col = orderBy.target as ColumnReference;
    return `col::${col.tableId}::${col.columnName}`;
  };

  const canAddOrderBy = orderableOptions.length > 0;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium">Sort Order</h4>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleAddOrderBy}
          disabled={!canAddOrderBy}
          className="h-8"
        >
          <Plus className="mr-1 h-4 w-4" />
          Add Sort
        </Button>
      </div>

      {orderByItems.length === 0 ? (
        <div className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
          <div className="flex flex-col items-center gap-2">
            <ArrowUpDown className="h-8 w-8 opacity-50" />
            <span>No sort order. Results will be returned in default order.</span>
            {canAddOrderBy && (
              <Button variant="outline" size="sm" onClick={handleAddOrderBy}>
                <Plus className="mr-1 h-4 w-4" />
                Add Sort
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {orderByItems.map((orderBy, index) => (
            <div key={index} className="flex items-center gap-2 rounded-md border p-2">
              <span className="text-xs text-muted-foreground w-6">{index + 1}.</span>

              {/* Target Selector */}
              <Select
                value={getSelectedValue(orderBy)}
                onValueChange={(value) => handleTargetChange(index, value)}
              >
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="Select column or metric..." />
                </SelectTrigger>
                <SelectContent>
                  {columns.length > 0 && (
                    <>
                      <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
                        Columns
                      </div>
                      {columns.map((col) => (
                        <SelectItem
                          key={`col::${col.tableId}::${col.column.name.value}`}
                          value={`col::${col.tableId}::${col.column.name.value}`}
                        >
                          <div className="flex items-center gap-2">
                            <span>{col.column.displayName || col.column.name.value}</span>
                            <Badge
                              variant={getTypeBadgeVariant(col.column.dataType)}
                              className="text-xs"
                            >
                              {col.column.dataType}
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </>
                  )}
                  {aggregations.length > 0 && (
                    <>
                      <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
                        Metrics
                      </div>
                      {aggregations.map((agg) => (
                        <SelectItem key={`agg::${agg.alias}`} value={`agg::${agg.alias}`}>
                          <div className="flex items-center gap-2">
                            <span>{agg.alias}</span>
                            <Badge variant="outline" className="text-xs">
                              {agg.getPreview()}
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </>
                  )}
                </SelectContent>
              </Select>

              {/* Direction Toggle */}
              <div className="flex gap-1">
                <Button
                  variant={orderBy.direction === 'ASC' ? 'default' : 'ghost'}
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => handleDirectionChange(index, 'ASC')}
                  title="Ascending (A-Z, 0-9)"
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button
                  variant={orderBy.direction === 'DESC' ? 'default' : 'ghost'}
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => handleDirectionChange(index, 'DESC')}
                  title="Descending (Z-A, 9-0)"
                >
                  <ArrowDown className="h-4 w-4" />
                </Button>
              </div>

              {/* Remove Button */}
              <Button variant="ghost" size="icon" onClick={() => onRemoveOrderBy(index)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {orderByItems.length > 0 && (
        <div className="text-xs text-muted-foreground">
          Results will be sorted by {orderByItems.length} field
          {orderByItems.length !== 1 ? 's' : ''}
        </div>
      )}
    </div>
  );
}
