import { HelpCircle, X } from 'lucide-react';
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
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/presentation/components/ui';

import { DataType } from '@domain/data-management/value-objects';
import {
  Aggregation,
  AggregateFunction,
  ColumnReference,
  getFunctionsGroupedByCategory,
  getAggregateFunctionLabel,
  functionRequiresColumn,
  AggregateFunctionCategory,
} from '@domain/query';

import { ColumnWithTable } from './ColumnSelector';

/**
 * Help text descriptions for each aggregate function
 */
const FUNCTION_HELP: Record<AggregateFunction, { description: string; example: string }> = {
  [AggregateFunction.COUNT]: {
    description: 'Count the number of rows',
    example: 'COUNT(*) counts all rows including nulls',
  },
  [AggregateFunction.COUNT_DISTINCT]: {
    description: 'Count unique values only',
    example: 'COUNT(DISTINCT country) counts unique countries',
  },
  [AggregateFunction.APPROX_COUNT_DISTINCT]: {
    description: 'Fast approximate count of unique values (~1% error)',
    example: 'Use for large datasets where exact count is not critical',
  },
  [AggregateFunction.SUM]: {
    description: 'Add up all values in a column',
    example: 'SUM(revenue) gives total revenue',
  },
  [AggregateFunction.AVG]: {
    description: 'Calculate the arithmetic mean',
    example: 'AVG(price) gives average price',
  },
  [AggregateFunction.MIN]: {
    description: 'Find the smallest value',
    example: 'MIN(date) gives the earliest date',
  },
  [AggregateFunction.MAX]: {
    description: 'Find the largest value',
    example: 'MAX(score) gives the highest score',
  },
  [AggregateFunction.MEDIAN]: {
    description: 'The middle value (50th percentile)',
    example: 'MEDIAN(salary) - half earn more, half earn less',
  },
  [AggregateFunction.PERCENTILE_50]: {
    description: 'Same as median - 50% of values are below this',
    example: 'Use for understanding typical values',
  },
  [AggregateFunction.PERCENTILE_75]: {
    description: '75% of values are below this value',
    example: 'P75(response_time) shows typical slow performance',
  },
  [AggregateFunction.PERCENTILE_90]: {
    description: '90% of values are below this value',
    example: 'P90 is common for SLA metrics',
  },
  [AggregateFunction.PERCENTILE_95]: {
    description: '95% of values are below this value',
    example: 'P95 shows worst-case performance excluding outliers',
  },
  [AggregateFunction.PERCENTILE_99]: {
    description: '99% of values are below this value',
    example: 'P99 captures extreme cases',
  },
  [AggregateFunction.APPROX_PERCENTILE_95]: {
    description: 'Fast approximate P95 for large datasets',
    example: 'Use when exact percentile is not critical',
  },
  [AggregateFunction.STDDEV]: {
    description: 'Measure of how spread out values are',
    example: 'Higher stddev = more variability in data',
  },
  [AggregateFunction.VARIANCE]: {
    description: 'Square of standard deviation',
    example: 'Statistical measure of data dispersion',
  },
};

export interface AggregationRowProps {
  aggregation: Aggregation;
  columns: ColumnWithTable[];
  onUpdateAggregation: (aggregation: Aggregation) => void;
  onRemoveAggregation: () => void;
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
function getCategoryLabel(category: AggregateFunctionCategory): string {
  switch (category) {
    case 'basic':
      return 'Basic';
    case 'percentile':
      return 'Percentiles';
    case 'statistical':
      return 'Statistical';
    default:
      return category;
  }
}

/**
 * AggregationRow Component
 *
 * Individual aggregation row with function, column, and alias inputs.
 */
export function AggregationRow({
  aggregation,
  columns,
  onUpdateAggregation,
  onRemoveAggregation,
}: AggregationRowProps): React.ReactElement {
  const functionGroups = useMemo(() => getFunctionsGroupedByCategory(), []);

  const requiresColumn = functionRequiresColumn(aggregation.function);

  // Filter columns to numeric if required by function
  const availableColumns = useMemo(() => {
    // For now, show all columns - validation happens at create time
    return columns;
  }, [columns]);

  const handleFunctionChange = (fn: AggregateFunction) => {
    try {
      // If the new function requires a column but current doesn't have one, pick the first
      let column = aggregation.column;
      if (functionRequiresColumn(fn) && !column && columns.length > 0) {
        const firstCol = columns[0];
        column = ColumnReference.create(firstCol.tableId, firstCol.column.name.value);
      }

      const newAgg = Aggregation.create({
        id: aggregation.id,
        function: fn,
        column: functionRequiresColumn(fn) ? column : null,
        alias: aggregation.alias,
      });
      onUpdateAggregation(newAgg);
    } catch {
      // If validation fails, just change the function
      const newAgg = Aggregation.create({
        id: aggregation.id,
        function: fn,
        column: null,
        alias: aggregation.alias,
      });
      onUpdateAggregation(newAgg);
    }
  };

  const handleColumnChange = (value: string) => {
    if (value === 'all') {
      const newAgg = Aggregation.create({
        id: aggregation.id,
        function: aggregation.function,
        column: null,
        alias: aggregation.alias,
      });
      onUpdateAggregation(newAgg);
      return;
    }

    const [tableId, columnName] = value.split('::');
    const col = columns.find((c) => c.tableId === tableId && c.column.name.value === columnName);

    if (col) {
      const newAgg = Aggregation.create({
        id: aggregation.id,
        function: aggregation.function,
        column: ColumnReference.create(col.tableId, col.column.name.value),
        alias: aggregation.alias,
        columnDataType: col.column.dataType,
      });
      onUpdateAggregation(newAgg);
    }
  };

  const handleAliasChange = (alias: string) => {
    try {
      const newAgg = Aggregation.create({
        id: aggregation.id,
        function: aggregation.function,
        column: aggregation.column,
        alias: alias || undefined, // Will auto-generate if empty
      });
      onUpdateAggregation(newAgg);
    } catch {
      // Invalid alias - ignore
    }
  };

  const columnValue = aggregation.column
    ? `${aggregation.column.tableId}::${aggregation.column.columnName}`
    : 'all';

  return (
    <div className="rounded-md border p-3 space-y-2">
      <div className="flex items-center gap-2">
        {/* Function Selector */}
        <Select
          value={aggregation.function}
          onValueChange={(v) => handleFunctionChange(v as AggregateFunction)}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(functionGroups).map(([category, functions]) => (
              <SelectGroup key={category}>
                <SelectLabel>{getCategoryLabel(category as AggregateFunctionCategory)}</SelectLabel>
                {functions.map((fn) => {
                  const help = FUNCTION_HELP[fn];
                  return (
                    <SelectItem key={fn} value={fn}>
                      <div className="flex items-center gap-2">
                        <span>{getAggregateFunctionLabel(fn)}</span>
                        {help && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <HelpCircle className="h-3 w-3 text-muted-foreground" />
                            </TooltipTrigger>
                            <TooltipContent side="right" className="max-w-[250px]">
                              <div className="space-y-1">
                                <p className="font-medium">{help.description}</p>
                                <p className="text-xs text-muted-foreground">{help.example}</p>
                              </div>
                            </TooltipContent>
                          </Tooltip>
                        )}
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>

        <span className="text-sm text-muted-foreground">of</span>

        {/* Column Selector */}
        <Select
          value={columnValue}
          onValueChange={handleColumnChange}
          disabled={!requiresColumn && aggregation.function === AggregateFunction.COUNT}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Select column..." />
          </SelectTrigger>
          <SelectContent>
            {aggregation.function === AggregateFunction.COUNT && (
              <SelectItem value="all">
                <span className="font-medium">All rows (*)</span>
              </SelectItem>
            )}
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

        {/* Remove Button */}
        <Button variant="ghost" size="icon" onClick={onRemoveAggregation} className="ml-auto">
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">Alias:</span>
        <Input
          className="flex-1"
          placeholder="Auto-generated..."
          value={aggregation.alias}
          onChange={(e) => handleAliasChange(e.target.value)}
        />
      </div>

      <div className="text-xs text-muted-foreground">
        Preview: <code className="bg-muted px-1 rounded">{aggregation.getPreview()}</code>
      </div>
    </div>
  );
}
