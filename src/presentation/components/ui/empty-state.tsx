/**
 * EmptyState Component
 *
 * Displays helpful messages and actions when no data is available.
 * Used for list views, search results, and empty data displays.
 */

import { LucideIcon } from 'lucide-react';
import * as React from 'react';

import { cn } from '@/shared/utils/index';

import { Button } from './button';

interface EmptyStateAction {
  label: string;
  onClick: () => void;
  variant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'link';
}

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: EmptyStateAction;
  secondaryAction?: EmptyStateAction;
  className?: string;
  children?: React.ReactNode;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  secondaryAction,
  className,
  children,
}: EmptyStateProps): React.ReactElement {
  return (
    <div
      className={cn('flex flex-col items-center justify-center py-12 px-4 text-center', className)}
    >
      {Icon && (
        <div className="mb-4 rounded-full bg-muted p-4">
          <Icon className="h-8 w-8 text-muted-foreground" />
        </div>
      )}
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-muted-foreground max-w-md mb-6">{description}</p>
      {(action || secondaryAction) && (
        <div className="flex flex-wrap gap-3 justify-center">
          {action && (
            <Button onClick={action.onClick} variant={action.variant ?? 'default'}>
              {action.label}
            </Button>
          )}
          {secondaryAction && (
            <Button
              onClick={secondaryAction.onClick}
              variant={secondaryAction.variant ?? 'outline'}
            >
              {secondaryAction.label}
            </Button>
          )}
        </div>
      )}
      {children}
    </div>
  );
}

// ============================================================================
// Preset Empty States
// ============================================================================

interface PresetEmptyStateProps {
  onAction?: () => void;
  className?: string;
}

/**
 * Empty state for tables list
 */
export function NoTablesEmptyState({
  onAction,
  className,
}: PresetEmptyStateProps): React.ReactElement {
  return (
    <EmptyState
      title="No tables yet"
      description="Import your first CSV file to start analyzing your data. Data Lens will automatically detect the schema and help you explore your data."
      action={onAction ? { label: 'Import CSV File', onClick: onAction } : undefined}
      className={className}
    />
  );
}

/**
 * Empty state for queries list
 */
export function NoQueriesEmptyState({
  onAction,
  className,
}: PresetEmptyStateProps): React.ReactElement {
  return (
    <EmptyState
      title="No saved queries"
      description="Queries let you filter, aggregate, and analyze your data. Create a query to start exploring!"
      action={onAction ? { label: 'Create Your First Query', onClick: onAction } : undefined}
      className={className}
    />
  );
}

/**
 * Empty state for charts list
 */
export function NoChartsEmptyState({
  onAction,
  className,
}: PresetEmptyStateProps): React.ReactElement {
  return (
    <EmptyState
      title="No charts yet"
      description="Create visualizations to make your data easier to understand. Charts can be added to dashboards for comprehensive views."
      action={onAction ? { label: 'Create Your First Chart', onClick: onAction } : undefined}
      className={className}
    />
  );
}

/**
 * Empty state for dashboards list
 */
export function NoDashboardsEmptyState({
  onAction,
  className,
}: PresetEmptyStateProps): React.ReactElement {
  return (
    <EmptyState
      title="No dashboards yet"
      description="Dashboards combine multiple charts into a single view. Create a dashboard to visualize your data at a glance."
      action={onAction ? { label: 'Create Your First Dashboard', onClick: onAction } : undefined}
      className={className}
    />
  );
}

/**
 * Empty state for no query results
 */
export function NoResultsEmptyState({
  onAction,
  className,
}: PresetEmptyStateProps): React.ReactElement {
  return (
    <EmptyState
      title="No results found"
      description="Your query executed successfully but returned 0 rows. Try adjusting your filters to broaden the search."
      action={onAction ? { label: 'Edit Filters', onClick: onAction } : undefined}
      className={className}
    />
  );
}

/**
 * Empty state for no search results
 */
interface NoSearchResultsProps extends PresetEmptyStateProps {
  searchTerm: string;
}

export function NoSearchResultsEmptyState({
  searchTerm,
  onAction,
  className,
}: NoSearchResultsProps): React.ReactElement {
  return (
    <EmptyState
      title={`No results for "${searchTerm}"`}
      description="We couldn't find any items matching your search. Try a different search term or clear the filter."
      action={onAction ? { label: 'Clear Search', onClick: onAction } : undefined}
      className={className}
    />
  );
}

/**
 * Empty state for dashboard builder with no charts
 */
export function NoDashboardChartsEmptyState({
  onAction,
  className,
}: PresetEmptyStateProps): React.ReactElement {
  return (
    <EmptyState
      title="Add charts to your dashboard"
      description="Drag charts from the sidebar or click '+ Add' to add visualizations to your dashboard."
      action={onAction ? { label: 'Create a Chart', onClick: onAction } : undefined}
      className={className}
    />
  );
}

/**
 * Empty state for relationships
 */
export function NoRelationshipsEmptyState({
  onAction,
  className,
}: PresetEmptyStateProps): React.ReactElement {
  return (
    <EmptyState
      title="No relationships defined"
      description="Relationships connect this table to other tables, enabling powerful cross-table queries."
      action={onAction ? { label: 'Add Relationship', onClick: onAction } : undefined}
      className={className}
    />
  );
}
