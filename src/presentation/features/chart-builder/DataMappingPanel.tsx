/**
 * DataMappingPanel Component
 *
 * UI for mapping query result columns to chart dimensions.
 * Shows available columns and mapping targets based on chart type.
 */

import { GripVertical, Plus, X, Lightbulb, ChevronDown, Table2 } from 'lucide-react';
import * as React from 'react';
import { useCallback, useMemo, useState } from 'react';

import { DataType } from '@domain/data-management/value-objects';
import { ChartType, DataMapping, getChartTypeInfo } from '@domain/visualization';

import {
  Alert,
  AlertDescription,
  Badge,
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@presentation/components/ui';

/**
 * Column information from query results
 */
export interface QueryColumn {
  name: string;
  dataType: DataType;
  isAggregation?: boolean;
}

/**
 * Sample data for preview
 */
export interface SampleData {
  columns: string[];
  rows: Record<string, unknown>[];
}

export interface DataMappingPanelProps {
  chartType: ChartType;
  mapping: DataMapping;
  columns: QueryColumn[];
  onMappingChange: (mapping: DataMapping) => void;
  /** Optional sample data for preview (first 5 rows recommended) */
  sampleData?: SampleData;
  className?: string;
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
 * DataMappingPanel Component
 */
export function DataMappingPanel({
  chartType,
  mapping,
  columns,
  onMappingChange,
  sampleData,
  className = '',
}: DataMappingPanelProps): React.ReactElement {
  const chartInfo = getChartTypeInfo(chartType);
  const [isDataPreviewOpen, setIsDataPreviewOpen] = useState(false);

  // Columns suitable for category field (typically text, date)
  const categoryColumns = useMemo(
    () =>
      columns.filter(
        (c) =>
          c.dataType === DataType.TEXT ||
          c.dataType === DataType.DATE ||
          c.dataType === DataType.TIMESTAMP ||
          !c.isAggregation
      ),
    [columns]
  );

  // Columns suitable for value fields (numeric)
  const valueColumns = useMemo(
    () =>
      columns.filter(
        (c) => c.dataType === DataType.INTEGER || c.dataType === DataType.DECIMAL || c.isAggregation
      ),
    [columns]
  );

  // Available columns for adding new value fields
  const availableValueColumns = useMemo(() => {
    const usedFields = mapping.valueFields.map((vf) => vf.field);
    return valueColumns.filter((c) => !usedFields.includes(c.name));
  }, [valueColumns, mapping.valueFields]);

  // Auto-suggestions
  const suggestions = useMemo(() => {
    // Only show if no mapping is set
    if (mapping.categoryField || mapping.valueFields.length > 0) return null;

    const suggestedCategory = categoryColumns[0];
    const suggestedValue = valueColumns[0];

    if (!suggestedCategory || !suggestedValue) return null;

    return {
      category: suggestedCategory,
      value: suggestedValue,
    };
  }, [categoryColumns, valueColumns, mapping]);

  // Handlers
  const handleCategoryChange = useCallback(
    (value: string) => {
      onMappingChange(mapping.withCategoryField(value === '__none__' ? null : value));
    },
    [mapping, onMappingChange]
  );

  const handleAddValueField = useCallback(
    (fieldName: string) => {
      const column = columns.find((c) => c.name === fieldName);
      if (column) {
        onMappingChange(mapping.addValueField(fieldName, column.name));
      }
    },
    [columns, mapping, onMappingChange]
  );

  const handleRemoveValueField = useCallback(
    (fieldName: string) => {
      onMappingChange(mapping.removeValueField(fieldName));
    },
    [mapping, onMappingChange]
  );

  const handleValueFieldLabelChange = useCallback(
    (fieldName: string, label: string) => {
      onMappingChange(mapping.updateValueField(fieldName, { label }));
    },
    [mapping, onMappingChange]
  );

  const handleSeriesChange = useCallback(
    (value: string) => {
      onMappingChange(mapping.withSeriesField(value === '__none__' ? null : value));
    },
    [mapping, onMappingChange]
  );

  const handleSizeChange = useCallback(
    (value: string) => {
      onMappingChange(mapping.withSizeField(value === '__none__' ? null : value));
    },
    [mapping, onMappingChange]
  );

  const handleApplySuggestion = useCallback(() => {
    if (suggestions) {
      const newMapping = mapping
        .withCategoryField(suggestions.category.name)
        .addValueField(suggestions.value.name, suggestions.value.name);
      onMappingChange(newMapping);
    }
  }, [suggestions, mapping, onMappingChange]);

  // Validation
  const validation = mapping.validateForChartType(chartType);

  return (
    <div className={`space-y-4 ${className}`}>
      <h3 className="text-sm font-medium">Data Mapping</h3>

      {/* Auto-suggestion */}
      {suggestions && (
        <Alert className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
          <Lightbulb className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <AlertDescription className="flex items-center justify-between">
            <span className="text-sm text-blue-800 dark:text-blue-200">
              Suggested: Use <strong>{suggestions.category.name}</strong> for category and{' '}
              <strong>{suggestions.value.name}</strong> for value
            </span>
            <Button variant="secondary" size="sm" onClick={handleApplySuggestion}>
              Apply
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Validation errors */}
      {!validation.valid && validation.errors.length > 0 && (
        <Alert variant="destructive">
          <AlertDescription>
            {validation.errors.map((error, idx) => (
              <p key={idx} className="text-sm">
                {error}
              </p>
            ))}
          </AlertDescription>
        </Alert>
      )}

      {/* Data Preview */}
      {sampleData && sampleData.rows.length > 0 && (
        <Collapsible open={isDataPreviewOpen} onOpenChange={setIsDataPreviewOpen}>
          <CollapsibleTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-between border border-dashed"
            >
              <div className="flex items-center gap-2">
                <Table2 className="h-4 w-4" />
                <span className="text-sm">Data Preview ({sampleData.rows.length} rows)</span>
              </div>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${isDataPreviewOpen ? 'rotate-180' : ''}`}
              />
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-2">
            <div className="rounded-md border overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    {sampleData.columns.map((col) => (
                      <th
                        key={col}
                        className="px-3 py-2 text-left font-medium text-muted-foreground whitespace-nowrap"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sampleData.rows.map((row, rowIdx) => (
                    <tr key={rowIdx} className="border-t hover:bg-muted/30 transition-colors">
                      {sampleData.columns.map((col) => (
                        <td
                          key={col}
                          className="px-3 py-1.5 whitespace-nowrap max-w-[150px] truncate"
                          title={String(row[col] ?? '')}
                        >
                          {row[col] === null || row[col] === undefined ? (
                            <span className="text-muted-foreground italic">null</span>
                          ) : (
                            String(row[col])
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CollapsibleContent>
        </Collapsible>
      )}

      {/* Available Columns */}
      <div className="space-y-2">
        <Label className="text-xs text-muted-foreground">Available Columns</Label>
        <div className="flex flex-wrap gap-2 rounded-md border border-dashed p-2">
          {columns.map((col) => (
            <div
              key={col.name}
              className="flex items-center gap-1 rounded-md bg-muted/50 px-2 py-1"
            >
              <GripVertical className="h-3 w-3 text-muted-foreground" />
              <span className="text-sm">{col.name}</span>
              <Badge variant={getTypeBadgeVariant(col.dataType)} className="text-xs">
                {col.dataType}
              </Badge>
              {col.isAggregation && (
                <Badge variant="outline" className="text-xs">
                  agg
                </Badge>
              )}
            </div>
          ))}
          {columns.length === 0 && (
            <p className="text-sm text-muted-foreground">No columns available</p>
          )}
        </div>
      </div>

      {/* Category Field */}
      {chartInfo.requiresCategory && (
        <div className="space-y-2">
          <Label htmlFor="category-field">
            Category {chartInfo.requiresCategory && <span className="text-red-500">*</span>}
          </Label>
          <Select value={mapping.categoryField ?? '__none__'} onValueChange={handleCategoryChange}>
            <SelectTrigger id="category-field">
              <SelectValue placeholder="Select category column..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none__">None</SelectItem>
              {categoryColumns.map((col) => (
                <SelectItem key={col.name} value={col.name}>
                  <div className="flex items-center gap-2">
                    <span>{col.name}</span>
                    <Badge variant={getTypeBadgeVariant(col.dataType)} className="text-xs">
                      {col.dataType}
                    </Badge>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            {chartType === ChartType.SCATTER ? 'X-axis categories' : 'Categories for the X-axis'}
          </p>
        </div>
      )}

      {/* Value Fields */}
      <div className="space-y-2">
        <Label>
          Values{' '}
          {chartInfo.minValueFields > 0 && (
            <span className="text-red-500">* (min {chartInfo.minValueFields})</span>
          )}
        </Label>
        <div className="space-y-2">
          {mapping.valueFields.map((vf) => (
            <div key={vf.field} className="flex items-center gap-2 rounded-md border p-2">
              <span className="text-sm font-medium">{vf.field}</span>
              <Input
                className="flex-1"
                placeholder="Display label..."
                value={vf.label}
                onChange={(e) => handleValueFieldLabelChange(vf.field, e.target.value)}
              />
              <Button variant="ghost" size="icon" onClick={() => handleRemoveValueField(vf.field)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
          {availableValueColumns.length > 0 && (
            <Select onValueChange={handleAddValueField}>
              <SelectTrigger className="w-full">
                <div className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  <span>Add Value Field</span>
                </div>
              </SelectTrigger>
              <SelectContent>
                {availableValueColumns.map((col) => (
                  <SelectItem key={col.name} value={col.name}>
                    <div className="flex items-center gap-2">
                      <span>{col.name}</span>
                      <Badge variant={getTypeBadgeVariant(col.dataType)} className="text-xs">
                        {col.dataType}
                      </Badge>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          {chartType === ChartType.SCATTER
            ? 'First field = X-axis, Second field = Y-axis'
            : 'Numeric columns to display as chart values'}
        </p>
      </div>

      {/* Series Field (for supported charts) */}
      {chartInfo.supportsSeries && (
        <div className="space-y-2">
          <Label htmlFor="series-field">Series (Optional)</Label>
          <Select value={mapping.seriesField ?? '__none__'} onValueChange={handleSeriesChange}>
            <SelectTrigger id="series-field">
              <SelectValue placeholder="Select series column..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none__">None</SelectItem>
              {categoryColumns.map((col) => (
                <SelectItem key={col.name} value={col.name}>
                  <div className="flex items-center gap-2">
                    <span>{col.name}</span>
                    <Badge variant={getTypeBadgeVariant(col.dataType)} className="text-xs">
                      {col.dataType}
                    </Badge>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Split data into multiple series by this column
          </p>
        </div>
      )}

      {/* Size Field (for scatter, treemap) */}
      {chartInfo.supportsSize && (
        <div className="space-y-2">
          <Label htmlFor="size-field">Size (Optional)</Label>
          <Select value={mapping.sizeField ?? '__none__'} onValueChange={handleSizeChange}>
            <SelectTrigger id="size-field">
              <SelectValue placeholder="Select size column..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none__">None</SelectItem>
              {valueColumns.map((col) => (
                <SelectItem key={col.name} value={col.name}>
                  <div className="flex items-center gap-2">
                    <span>{col.name}</span>
                    <Badge variant={getTypeBadgeVariant(col.dataType)} className="text-xs">
                      {col.dataType}
                    </Badge>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">Use this column to control point size</p>
        </div>
      )}
    </div>
  );
}

export default DataMappingPanel;
