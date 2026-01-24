import { X } from 'lucide-react';
import * as React from 'react';
import { useMemo } from 'react';

import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
  Badge,
  DatePicker,
  RELATIVE_DATE_PRESETS,
} from '@/presentation/components/ui';

import { DataType } from '@domain/data-management/value-objects';
import {
  Filter,
  FilterOperator,
  FilterValue,
  getOperatorsGroupedByCategory,
  getOperatorLabel,
  getOperatorValueType,
  createSingleValue,
  createListValue,
  createRangeValue,
  createNoValue,
  isSingleValue,
  isListValue,
  isRangeValue,
  OperatorCategory,
} from '@domain/query';

import { ColumnWithTable } from './ColumnSelector';

export interface FilterRowProps {
  filter: Filter;
  columns: ColumnWithTable[];
  onUpdateFilter: (filter: Filter) => void;
  onRemoveFilter: () => void;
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
 * Get category display name
 */
function getCategoryLabel(category: OperatorCategory): string {
  switch (category) {
    case 'comparison':
      return 'Comparison';
    case 'text':
      return 'Text';
    case 'list':
      return 'List';
    case 'null':
      return 'Empty Check';
    case 'range':
      return 'Range';
    default:
      return category;
  }
}

/**
 * FilterRow Component
 *
 * Individual filter row with column, operator, and value inputs.
 * Value input adapts based on the selected operator.
 */
export function FilterRow({
  filter,
  columns,
  onUpdateFilter,
  onRemoveFilter,
}: FilterRowProps): React.ReactElement {
  // Find the selected column
  const selectedColumn = useMemo(
    () =>
      columns.find(
        (c) =>
          c.column.name.value === filter.column.columnName && c.tableId === filter.column.tableId
      ),
    [columns, filter.column]
  );

  const columnDataType = selectedColumn?.column.dataType ?? DataType.TEXT;

  // Get operators grouped by category for this data type
  const operatorGroups = useMemo(
    () => getOperatorsGroupedByCategory(columnDataType),
    [columnDataType]
  );

  const valueType = getOperatorValueType(filter.operator);

  const handleColumnChange = (value: string) => {
    const [tableId, columnName] = value.split('::');
    const col = columns.find((c) => c.tableId === tableId && c.column.name.value === columnName);
    if (col) {
      try {
        const newFilter = Filter.create({
          id: filter.id,
          column: {
            tableId: col.tableId,
            columnName: col.column.name.value,
            tableAlias: null,
          } as Parameters<typeof Filter.create>[0]['column'],
          operator: filter.operator,
          value: filter.value,
          logicalOperator: filter.logicalOperator,
          columnDataType: col.column.dataType,
        });
        onUpdateFilter(newFilter);
      } catch {
        // If the current operator isn't compatible, reset to EQUALS
        const newFilter = Filter.create({
          id: filter.id,
          column: {
            tableId: col.tableId,
            columnName: col.column.name.value,
            tableAlias: null,
          } as Parameters<typeof Filter.create>[0]['column'],
          operator: FilterOperator.EQUALS,
          value: createSingleValue(''),
          logicalOperator: filter.logicalOperator,
        });
        onUpdateFilter(newFilter);
      }
    }
  };

  const handleOperatorChange = (op: FilterOperator) => {
    const newValueType = getOperatorValueType(op);
    let newValue: FilterValue;

    if (newValueType === 'none') {
      newValue = createNoValue();
    } else if (newValueType === 'list') {
      newValue = createListValue(['']);
    } else if (newValueType === 'range') {
      newValue = createRangeValue('', '');
    } else {
      // Single value
      if (isSingleValue(filter.value)) {
        newValue = filter.value;
      } else {
        newValue = createSingleValue('');
      }
    }

    const newFilter = Filter.create({
      id: filter.id,
      column: filter.column,
      operator: op,
      value: newValue,
      logicalOperator: filter.logicalOperator,
    });
    onUpdateFilter(newFilter);
  };

  const handleValueChange = (value: string) => {
    const newFilter = Filter.create({
      id: filter.id,
      column: filter.column,
      operator: filter.operator,
      value: createSingleValue(parseValue(value, columnDataType)),
      logicalOperator: filter.logicalOperator,
    });
    onUpdateFilter(newFilter);
  };

  const handleListValueChange = (values: string[]) => {
    const parsedValues = values.map((v) => parseValue(v, columnDataType));
    const newFilter = Filter.create({
      id: filter.id,
      column: filter.column,
      operator: filter.operator,
      value: createListValue(parsedValues.length > 0 ? parsedValues : ['']),
      logicalOperator: filter.logicalOperator,
    });
    onUpdateFilter(newFilter);
  };

  const handleRangeValueChange = (from: string, to: string) => {
    const newFilter = Filter.create({
      id: filter.id,
      column: filter.column,
      operator: filter.operator,
      value: createRangeValue(parseValue(from, columnDataType), parseValue(to, columnDataType)),
      logicalOperator: filter.logicalOperator,
    });
    onUpdateFilter(newFilter);
  };

  const handleDateValueChange = (date: Date | null) => {
    const newFilter = Filter.create({
      id: filter.id,
      column: filter.column,
      operator: filter.operator,
      value: createSingleValue(date),
      logicalOperator: filter.logicalOperator,
    });
    onUpdateFilter(newFilter);
  };

  const handleRangeDateChange = (which: 'from' | 'to', date: Date | null) => {
    const currentFrom = isRangeValue(filter.value) ? filter.value.from : null;
    const currentTo = isRangeValue(filter.value) ? filter.value.to : null;

    const newFilter = Filter.create({
      id: filter.id,
      column: filter.column,
      operator: filter.operator,
      value: createRangeValue(
        which === 'from' ? date : currentFrom,
        which === 'to' ? date : currentTo
      ),
      logicalOperator: filter.logicalOperator,
    });
    onUpdateFilter(newFilter);
  };

  return (
    <div className="flex items-center gap-2 rounded-md border p-2">
      {/* Column Selector */}
      <Select
        value={`${filter.column.tableId}::${filter.column.columnName}`}
        onValueChange={handleColumnChange}
      >
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Select column..." />
        </SelectTrigger>
        <SelectContent>
          {columns.map((col) => (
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

      {/* Operator Selector */}
      <Select
        value={filter.operator}
        onValueChange={(v) => handleOperatorChange(v as FilterOperator)}
      >
        <SelectTrigger className="w-[160px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(operatorGroups).map(([category, operators]) => {
            if (operators.length === 0) return null;
            return (
              <SelectGroup key={category}>
                <SelectLabel>{getCategoryLabel(category as OperatorCategory)}</SelectLabel>
                {operators.map((op) => (
                  <SelectItem key={op} value={op}>
                    {getOperatorLabel(op)}
                  </SelectItem>
                ))}
              </SelectGroup>
            );
          })}
        </SelectContent>
      </Select>

      {/* Value Input - adapts to operator type and data type */}
      {valueType === 'single' &&
        (columnDataType === DataType.DATE || columnDataType === DataType.TIMESTAMP) && (
          <div className="flex-1 flex items-center gap-2">
            <DatePicker
              value={
                isSingleValue(filter.value) && filter.value.value instanceof Date
                  ? filter.value.value
                  : null
              }
              onChange={(date) => handleDateValueChange(date)}
              placeholder="Select date..."
              includeTime={columnDataType === DataType.TIMESTAMP}
              className="flex-1"
            />
            {/* Relative date presets */}
            <Select
              onValueChange={(presetLabel) => {
                const preset = RELATIVE_DATE_PRESETS.find((p) => p.label === presetLabel);
                if (preset) {
                  handleDateValueChange(preset.getValue());
                }
              }}
            >
              <SelectTrigger className="w-[120px]">
                <SelectValue placeholder="Quick..." />
              </SelectTrigger>
              <SelectContent>
                {RELATIVE_DATE_PRESETS.map((preset) => (
                  <SelectItem key={preset.label} value={preset.label}>
                    {preset.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

      {valueType === 'single' &&
        columnDataType !== DataType.DATE &&
        columnDataType !== DataType.TIMESTAMP && (
          <Input
            className="flex-1"
            placeholder="Enter value..."
            value={isSingleValue(filter.value) ? String(filter.value.value ?? '') : ''}
            onChange={(e) => handleValueChange(e.target.value)}
            type={
              columnDataType === DataType.INTEGER || columnDataType === DataType.DECIMAL
                ? 'number'
                : 'text'
            }
          />
        )}

      {valueType === 'list' && (
        <Input
          className="flex-1"
          placeholder="Enter comma-separated values..."
          value={isListValue(filter.value) ? filter.value.values.join(', ') : ''}
          onChange={(e) => handleListValueChange(e.target.value.split(',').map((v) => v.trim()))}
        />
      )}

      {valueType === 'range' &&
        (columnDataType === DataType.DATE || columnDataType === DataType.TIMESTAMP) && (
          <div className="flex flex-1 items-center gap-2">
            <DatePicker
              value={
                isRangeValue(filter.value) && filter.value.from instanceof Date
                  ? filter.value.from
                  : null
              }
              onChange={(date) => handleRangeDateChange('from', date)}
              placeholder="From..."
              includeTime={columnDataType === DataType.TIMESTAMP}
            />
            <span className="text-sm text-muted-foreground">to</span>
            <DatePicker
              value={
                isRangeValue(filter.value) && filter.value.to instanceof Date
                  ? filter.value.to
                  : null
              }
              onChange={(date) => handleRangeDateChange('to', date)}
              placeholder="To..."
              includeTime={columnDataType === DataType.TIMESTAMP}
            />
          </div>
        )}

      {valueType === 'range' &&
        columnDataType !== DataType.DATE &&
        columnDataType !== DataType.TIMESTAMP && (
          <div className="flex flex-1 items-center gap-2">
            <Input
              className="flex-1"
              placeholder="From..."
              value={isRangeValue(filter.value) ? String(filter.value.from ?? '') : ''}
              onChange={(e) =>
                handleRangeValueChange(
                  e.target.value,
                  isRangeValue(filter.value) ? String(filter.value.to ?? '') : ''
                )
              }
              type={
                columnDataType === DataType.INTEGER || columnDataType === DataType.DECIMAL
                  ? 'number'
                  : 'text'
              }
            />
            <span className="text-sm text-muted-foreground">to</span>
            <Input
              className="flex-1"
              placeholder="To..."
              value={isRangeValue(filter.value) ? String(filter.value.to ?? '') : ''}
              onChange={(e) =>
                handleRangeValueChange(
                  isRangeValue(filter.value) ? String(filter.value.from ?? '') : '',
                  e.target.value
                )
              }
              type={
                columnDataType === DataType.INTEGER || columnDataType === DataType.DECIMAL
                  ? 'number'
                  : 'text'
              }
            />
          </div>
        )}

      {valueType === 'none' && (
        <div className="flex-1 text-sm text-muted-foreground italic">No value required</div>
      )}

      {/* Remove Button */}
      <Button variant="ghost" size="icon" onClick={onRemoveFilter}>
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}

/**
 * Parse a string value to the appropriate type based on column data type
 */
function parseValue(value: string, dataType: DataType): string | number | boolean | null {
  if (value === '' || value === null) return null;

  switch (dataType) {
    case DataType.INTEGER: {
      const intVal = parseInt(value, 10);
      return isNaN(intVal) ? value : intVal;
    }
    case DataType.DECIMAL: {
      const floatVal = parseFloat(value);
      return isNaN(floatVal) ? value : floatVal;
    }
    case DataType.BOOLEAN:
      return value.toLowerCase() === 'true';
    default:
      return value;
  }
}
