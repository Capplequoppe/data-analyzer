import { Sparkles } from 'lucide-react';
import * as React from 'react';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/presentation/components/ui';

import { DataType } from '@domain/data-management/value-objects';
import {
  Filter,
  FilterOperator,
  ColumnReference,
  createSingleValue,
  createRangeValue,
} from '@domain/query';

import { ColumnWithTable } from './ColumnSelector';

// ============================================================================
// Types
// ============================================================================

export interface FilterTemplate {
  id: string;
  label: string;
  description: string;
  category: 'date' | 'null' | 'value' | 'text';
  /** Function to create filter - returns null if template not applicable */
  createFilter: (column: ColumnWithTable) => Filter | null;
  /** Check if template is applicable to this column type */
  isApplicable: (dataType: DataType) => boolean;
}

export interface FilterTemplatesProps {
  columns: ColumnWithTable[];
  onApplyTemplate: (filter: Filter) => void;
}

// ============================================================================
// Template Definitions
// ============================================================================

const createDateValue = (daysAgo: number): Date => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(0, 0, 0, 0);
  return date;
};

const createStartOfPeriod = (period: 'week' | 'month' | 'quarter' | 'year'): Date => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);

  switch (period) {
    case 'week': {
      const day = date.getDay();
      date.setDate(date.getDate() - day);
      break;
    }
    case 'month':
      date.setDate(1);
      break;
    case 'quarter': {
      const month = date.getMonth();
      const quarterStart = Math.floor(month / 3) * 3;
      date.setMonth(quarterStart, 1);
      break;
    }
    case 'year':
      date.setMonth(0, 1);
      break;
  }

  return date;
};

export const FILTER_TEMPLATES: FilterTemplate[] = [
  // Date templates
  {
    id: 'today',
    label: 'Today',
    description: 'Records from today',
    category: 'date',
    isApplicable: (type) => type === DataType.DATE || type === DataType.TIMESTAMP,
    createFilter: (column) =>
      Filter.create({
        column: ColumnReference.create(column.tableId, column.column.name.value),
        operator: FilterOperator.GREATER_OR_EQUAL,
        value: createSingleValue(createDateValue(0)),
      }),
  },
  {
    id: 'yesterday',
    label: 'Yesterday',
    description: 'Records from yesterday',
    category: 'date',
    isApplicable: (type) => type === DataType.DATE || type === DataType.TIMESTAMP,
    createFilter: (column) => {
      const yesterday = createDateValue(1);
      const today = createDateValue(0);
      return Filter.create({
        column: ColumnReference.create(column.tableId, column.column.name.value),
        operator: FilterOperator.BETWEEN,
        value: createRangeValue(yesterday, today),
      });
    },
  },
  {
    id: 'last7days',
    label: 'Last 7 days',
    description: 'Records from the last 7 days',
    category: 'date',
    isApplicable: (type) => type === DataType.DATE || type === DataType.TIMESTAMP,
    createFilter: (column) =>
      Filter.create({
        column: ColumnReference.create(column.tableId, column.column.name.value),
        operator: FilterOperator.GREATER_OR_EQUAL,
        value: createSingleValue(createDateValue(7)),
      }),
  },
  {
    id: 'last30days',
    label: 'Last 30 days',
    description: 'Records from the last 30 days',
    category: 'date',
    isApplicable: (type) => type === DataType.DATE || type === DataType.TIMESTAMP,
    createFilter: (column) =>
      Filter.create({
        column: ColumnReference.create(column.tableId, column.column.name.value),
        operator: FilterOperator.GREATER_OR_EQUAL,
        value: createSingleValue(createDateValue(30)),
      }),
  },
  {
    id: 'thisWeek',
    label: 'This week',
    description: 'Records from this week (starting Sunday)',
    category: 'date',
    isApplicable: (type) => type === DataType.DATE || type === DataType.TIMESTAMP,
    createFilter: (column) =>
      Filter.create({
        column: ColumnReference.create(column.tableId, column.column.name.value),
        operator: FilterOperator.GREATER_OR_EQUAL,
        value: createSingleValue(createStartOfPeriod('week')),
      }),
  },
  {
    id: 'thisMonth',
    label: 'This month',
    description: 'Records from this month',
    category: 'date',
    isApplicable: (type) => type === DataType.DATE || type === DataType.TIMESTAMP,
    createFilter: (column) =>
      Filter.create({
        column: ColumnReference.create(column.tableId, column.column.name.value),
        operator: FilterOperator.GREATER_OR_EQUAL,
        value: createSingleValue(createStartOfPeriod('month')),
      }),
  },
  {
    id: 'thisQuarter',
    label: 'This quarter',
    description: 'Records from this quarter',
    category: 'date',
    isApplicable: (type) => type === DataType.DATE || type === DataType.TIMESTAMP,
    createFilter: (column) =>
      Filter.create({
        column: ColumnReference.create(column.tableId, column.column.name.value),
        operator: FilterOperator.GREATER_OR_EQUAL,
        value: createSingleValue(createStartOfPeriod('quarter')),
      }),
  },
  {
    id: 'thisYear',
    label: 'This year',
    description: 'Records from this year',
    category: 'date',
    isApplicable: (type) => type === DataType.DATE || type === DataType.TIMESTAMP,
    createFilter: (column) =>
      Filter.create({
        column: ColumnReference.create(column.tableId, column.column.name.value),
        operator: FilterOperator.GREATER_OR_EQUAL,
        value: createSingleValue(createStartOfPeriod('year')),
      }),
  },

  // Null templates
  {
    id: 'notEmpty',
    label: 'Not empty',
    description: 'Records where this field has a value',
    category: 'null',
    isApplicable: () => true,
    createFilter: (column) =>
      Filter.create({
        column: ColumnReference.create(column.tableId, column.column.name.value),
        operator: FilterOperator.IS_NOT_NULL,
        value: { type: 'none' },
      }),
  },
  {
    id: 'isEmpty',
    label: 'Is empty',
    description: 'Records where this field is empty/null',
    category: 'null',
    isApplicable: () => true,
    createFilter: (column) =>
      Filter.create({
        column: ColumnReference.create(column.tableId, column.column.name.value),
        operator: FilterOperator.IS_NULL,
        value: { type: 'none' },
      }),
  },

  // Value templates
  {
    id: 'positive',
    label: 'Positive values',
    description: 'Records where value is greater than 0',
    category: 'value',
    isApplicable: (type) => type === DataType.INTEGER || type === DataType.DECIMAL,
    createFilter: (column) =>
      Filter.create({
        column: ColumnReference.create(column.tableId, column.column.name.value),
        operator: FilterOperator.GREATER_THAN,
        value: createSingleValue(0),
      }),
  },
  {
    id: 'negative',
    label: 'Negative values',
    description: 'Records where value is less than 0',
    category: 'value',
    isApplicable: (type) => type === DataType.INTEGER || type === DataType.DECIMAL,
    createFilter: (column) =>
      Filter.create({
        column: ColumnReference.create(column.tableId, column.column.name.value),
        operator: FilterOperator.LESS_THAN,
        value: createSingleValue(0),
      }),
  },
  {
    id: 'zero',
    label: 'Zero values',
    description: 'Records where value equals 0',
    category: 'value',
    isApplicable: (type) => type === DataType.INTEGER || type === DataType.DECIMAL,
    createFilter: (column) =>
      Filter.create({
        column: ColumnReference.create(column.tableId, column.column.name.value),
        operator: FilterOperator.EQUALS,
        value: createSingleValue(0),
      }),
  },

  // Boolean templates
  {
    id: 'isTrue',
    label: 'Is true',
    description: 'Records where value is true',
    category: 'value',
    isApplicable: (type) => type === DataType.BOOLEAN,
    createFilter: (column) =>
      Filter.create({
        column: ColumnReference.create(column.tableId, column.column.name.value),
        operator: FilterOperator.EQUALS,
        value: createSingleValue(true),
      }),
  },
  {
    id: 'isFalse',
    label: 'Is false',
    description: 'Records where value is false',
    category: 'value',
    isApplicable: (type) => type === DataType.BOOLEAN,
    createFilter: (column) =>
      Filter.create({
        column: ColumnReference.create(column.tableId, column.column.name.value),
        operator: FilterOperator.EQUALS,
        value: createSingleValue(false),
      }),
  },
];

// ============================================================================
// Component
// ============================================================================

/**
 * FilterTemplates Component
 *
 * Dropdown for quickly applying predefined filter templates.
 */
export function FilterTemplates({
  columns,
  onApplyTemplate,
}: FilterTemplatesProps): React.ReactElement {
  // Group templates by category
  const templatesByCategory = React.useMemo(() => {
    const groups: Record<string, FilterTemplate[]> = {
      date: [],
      null: [],
      value: [],
      text: [],
    };

    // Only include templates that have at least one applicable column
    for (const template of FILTER_TEMPLATES) {
      const hasApplicableColumn = columns.some((col) => template.isApplicable(col.column.dataType));
      if (hasApplicableColumn) {
        groups[template.category].push(template);
      }
    }

    return groups;
  }, [columns]);

  // Get applicable columns for a template
  const getApplicableColumns = (template: FilterTemplate): ColumnWithTable[] => {
    return columns.filter((col) => template.isApplicable(col.column.dataType));
  };

  const handleSelectTemplate = (template: FilterTemplate) => {
    const applicableColumns = getApplicableColumns(template);
    if (applicableColumns.length > 0) {
      const filter = template.createFilter(applicableColumns[0]);
      if (filter) {
        onApplyTemplate(filter);
      }
    }
  };

  const hasAnyTemplates = Object.values(templatesByCategory).some(
    (templates) => templates.length > 0
  );

  if (!hasAnyTemplates || columns.length === 0) {
    return <></>;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="h-8">
          <Sparkles className="mr-1 h-4 w-4" />
          Templates
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {templatesByCategory.date.length > 0 && (
          <>
            <DropdownMenuLabel>Date Filters</DropdownMenuLabel>
            {templatesByCategory.date.map((template) => (
              <DropdownMenuItem key={template.id} onClick={() => handleSelectTemplate(template)}>
                <div>
                  <div className="font-medium">{template.label}</div>
                  <div className="text-xs text-muted-foreground">{template.description}</div>
                </div>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
          </>
        )}

        {templatesByCategory.null.length > 0 && (
          <>
            <DropdownMenuLabel>Empty Check</DropdownMenuLabel>
            {templatesByCategory.null.map((template) => (
              <DropdownMenuItem key={template.id} onClick={() => handleSelectTemplate(template)}>
                <div>
                  <div className="font-medium">{template.label}</div>
                  <div className="text-xs text-muted-foreground">{template.description}</div>
                </div>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
          </>
        )}

        {templatesByCategory.value.length > 0 && (
          <>
            <DropdownMenuLabel>Value Filters</DropdownMenuLabel>
            {templatesByCategory.value.map((template) => (
              <DropdownMenuItem key={template.id} onClick={() => handleSelectTemplate(template)}>
                <div>
                  <div className="font-medium">{template.label}</div>
                  <div className="text-xs text-muted-foreground">{template.description}</div>
                </div>
              </DropdownMenuItem>
            ))}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
