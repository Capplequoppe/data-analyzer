import { HelpCircle } from 'lucide-react';
import * as React from 'react';

import { cn } from '@/shared/utils/index';

import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

export interface HelpTooltipProps {
  /** The help text to display */
  content: string | React.ReactNode;
  /** Optional additional content below main text */
  details?: string;
  /** Size of the help icon */
  size?: 'sm' | 'md';
  /** Additional className for the icon */
  className?: string;
  /** Side for tooltip placement */
  side?: 'top' | 'right' | 'bottom' | 'left';
}

/**
 * Contextual help tooltip component.
 * Displays a help icon that shows additional information on hover.
 */
export function HelpTooltip({
  content,
  details,
  size = 'sm',
  className,
  side = 'top',
}: HelpTooltipProps): React.ReactElement {
  const iconSize = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className={cn(
            'inline-flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors',
            className
          )}
          aria-label="Help"
        >
          <HelpCircle className={iconSize} />
        </button>
      </TooltipTrigger>
      <TooltipContent side={side} className="max-w-[300px]">
        <div className="text-sm">
          {typeof content === 'string' ? <p>{content}</p> : content}
          {details && <p className="mt-1 text-xs text-muted-foreground">{details}</p>}
        </div>
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * Common help texts for schema-related features
 */
export const SCHEMA_HELP = {
  columnName:
    'The internal name used in queries and code. Must start with a letter and contain only letters, numbers, and underscores.',
  displayName: 'A human-readable name shown in the UI. Can contain spaces and special characters.',
  dataType:
    'The type of data stored in this column. Changing types may cause data loss if values cannot be converted.',
  nullable:
    'Whether this column can contain NULL (empty) values. Non-nullable columns require a value for every row.',
  description: 'Optional notes about the purpose or content of this column.',
  typeConversion:
    'When changing column types, some values may not convert successfully. These will become NULL.',
  removeColumn:
    'Removing a column permanently deletes all data in that column. This cannot be undone.',
};

/**
 * Common help texts for relationship features
 */
export const RELATIONSHIP_HELP = {
  sourceTable: 'The table that contains the foreign key column referencing another table.',
  targetTable: 'The table being referenced. Usually contains a primary key or unique identifier.',
  sourceColumn: 'The column in the source table that holds the reference value.',
  targetColumn:
    'The column in the target table that the source column references. Usually a primary key.',
  relationshipType: {
    oneToOne: 'Each row in the source table relates to exactly one row in the target table.',
    oneToMany: 'Each row in the source table can relate to multiple rows in the target table.',
    manyToOne: 'Multiple rows in the source table can relate to one row in the target table.',
  },
};

/**
 * Common help texts for diagram features
 */
export const DIAGRAM_HELP = {
  zoom: 'Use mouse wheel or +/- buttons to zoom in and out.',
  pan: 'Click and drag on the background to pan the view.',
  select: 'Click on a table to select it and view its details.',
  search: 'Search for tables by name. Press Ctrl+F to focus the search.',
  layout: 'Automatically arrange tables in a readable layout.',
  export: 'Save the current view as a PNG image.',
};

/**
 * Common help texts for query builder features
 */
export const QUERY_BUILDER_HELP = {
  sourceTable: 'The main table to query data from. This is the FROM clause in SQL.',
  joins:
    'Connect related tables to include their data in your query. Tables must have defined relationships.',
  columns: 'Select which columns to include in the results. Leave empty to select all columns (*)',
  filters:
    'Add conditions to filter which rows are included. Multiple filters can be combined with AND/OR.',
  aggregations: 'Calculate metrics like SUM, AVG, COUNT across groups of rows.',
  groupBy: 'When using aggregations, specify which columns to group the results by.',
  orderBy: 'Sort the results by one or more columns in ascending or descending order.',
  limit: 'Limit the number of rows returned. Useful for previewing large datasets.',
  shortcuts: {
    run: 'Cmd/Ctrl+Enter: Run the query',
    save: 'Cmd/Ctrl+S: Save the query',
    copySql: 'Cmd/Ctrl+Shift+C: Copy SQL to clipboard',
  },
};
