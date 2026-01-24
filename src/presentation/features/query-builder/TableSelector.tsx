import { Search, Table2 } from 'lucide-react';
import * as React from 'react';
import { useState, useMemo } from 'react';

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Button,
  Badge,
} from '@/presentation/components/ui';

import { Table } from '@domain/data-management/entities';
import { TableId } from '@domain/shared';

export interface TableSelectorProps {
  tables: Table[];
  selectedTableId: TableId | null;
  onSelectTable: (tableId: TableId, tableName: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

/**
 * TableSelector Component
 *
 * Dropdown to select a source table for a query.
 * Shows table name, column count, and row count.
 */
export function TableSelector({
  tables,
  selectedTableId,
  onSelectTable,
  disabled = false,
  placeholder = 'Select a table...',
}: TableSelectorProps): React.ReactElement {
  const [open, setOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');

  const selectedTable = useMemo(
    () => tables.find((t) => t.id === selectedTableId),
    [tables, selectedTableId]
  );

  const filteredTables = useMemo(() => {
    if (!searchValue.trim()) return tables;
    const search = searchValue.toLowerCase();
    return tables.filter(
      (t) =>
        t.name.value.toLowerCase().includes(search) || t.description?.toLowerCase().includes(search)
    );
  }, [tables, searchValue]);

  const handleSelect = (table: Table) => {
    onSelectTable(table.id, table.name.value);
    setOpen(false);
    setSearchValue('');
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className="w-full justify-between"
        >
          {selectedTable ? (
            <div className="flex items-center gap-2">
              <Table2 className="h-4 w-4 text-muted-foreground" />
              <span>{selectedTable.name.value}</span>
              <Badge variant="secondary" className="ml-2 text-xs">
                {selectedTable.columns.length} cols
              </Badge>
            </div>
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
          <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[400px] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search tables..."
            value={searchValue}
            onValueChange={setSearchValue}
          />
          <CommandList>
            <CommandEmpty>No tables found.</CommandEmpty>
            <CommandGroup>
              {filteredTables.map((table) => (
                <CommandItem
                  key={table.id}
                  value={table.id}
                  onSelect={() => handleSelect(table)}
                  className="flex items-center justify-between py-3"
                >
                  <div className="flex items-center gap-3">
                    <Table2 className="h-4 w-4 text-muted-foreground" />
                    <div className="flex flex-col">
                      <span className="font-medium">{table.name.value}</span>
                      {table.description && (
                        <span className="text-xs text-muted-foreground line-clamp-1">
                          {table.description}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="outline">{table.columns.length} columns</Badge>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
