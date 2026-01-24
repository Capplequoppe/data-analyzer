import { Search } from 'lucide-react';
import * as React from 'react';
import { useState, useMemo } from 'react';

import { ScrollArea, Input, Checkbox, Badge, Button } from '@/presentation/components/ui';

import { Table } from '@domain/data-management/entities';
import { Column, DataType } from '@domain/data-management/value-objects';
import { TableId } from '@domain/shared';

/**
 * Column with table context
 */
export interface ColumnWithTable {
  column: Column;
  tableId: TableId;
  tableName: string;
}

export interface ColumnSelectorProps {
  tables: Table[];
  selectedColumns: ColumnWithTable[];
  onToggleColumn: (column: ColumnWithTable) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
}

/**
 * Get badge color for a data type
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
 * ColumnSelector Component
 *
 * Multi-select list of columns from one or more tables.
 * Groups columns by table when multiple tables are present.
 */
export function ColumnSelector({
  tables,
  selectedColumns,
  onToggleColumn,
  onSelectAll,
  onClearAll,
}: ColumnSelectorProps): React.ReactElement {
  const [searchValue, setSearchValue] = useState('');

  const allColumns = useMemo(() => {
    const columns: ColumnWithTable[] = [];
    for (const table of tables) {
      for (const column of table.columns) {
        columns.push({
          column,
          tableId: table.id,
          tableName: table.name.value,
        });
      }
    }
    return columns;
  }, [tables]);

  const filteredColumns = useMemo(() => {
    if (!searchValue.trim()) return allColumns;
    const search = searchValue.toLowerCase();
    return allColumns.filter(
      (c) =>
        c.column.name.value.toLowerCase().includes(search) ||
        c.column.displayName?.toLowerCase().includes(search) ||
        c.tableName.toLowerCase().includes(search)
    );
  }, [allColumns, searchValue]);

  const groupedColumns = useMemo(() => {
    const groups = new Map<string, ColumnWithTable[]>();
    for (const col of filteredColumns) {
      const existing = groups.get(col.tableName) ?? [];
      existing.push(col);
      groups.set(col.tableName, existing);
    }
    return groups;
  }, [filteredColumns]);

  const isColumnSelected = (col: ColumnWithTable): boolean => {
    return selectedColumns.some(
      (s) => s.column.name.value === col.column.name.value && s.tableId === col.tableId
    );
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search columns..."
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            className="pl-8"
          />
        </div>
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={onSelectAll}>
            All
          </Button>
          <Button variant="ghost" size="sm" onClick={onClearAll}>
            Clear
          </Button>
        </div>
      </div>

      <ScrollArea className="h-[300px] rounded-md border p-2">
        {Array.from(groupedColumns.entries()).map(([tableName, columns]) => (
          <div key={tableName} className="mb-4">
            {tables.length > 1 && (
              <div className="mb-2 border-b pb-1 text-xs font-semibold text-muted-foreground">
                {tableName}
              </div>
            )}
            <div className="space-y-1">
              {columns.map((col) => {
                const selected = isColumnSelected(col);
                return (
                  <div
                    key={`${col.tableId}-${col.column.name.value}`}
                    className={`flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 hover:bg-accent ${
                      selected ? 'bg-accent/50' : ''
                    }`}
                    onClick={() => onToggleColumn(col)}
                  >
                    <div className="flex items-center gap-2">
                      <Checkbox checked={selected} />
                      <span className="text-sm">
                        {col.column.displayName || col.column.name.value}
                      </span>
                    </div>
                    <Badge variant={getTypeBadgeVariant(col.column.dataType)} className="text-xs">
                      {col.column.dataType}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        {filteredColumns.length === 0 && (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            No columns found
          </div>
        )}
      </ScrollArea>

      <div className="text-xs text-muted-foreground">
        {selectedColumns.length} of {allColumns.length} columns selected
      </div>
    </div>
  );
}
