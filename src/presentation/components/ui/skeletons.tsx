/**
 * Reusable Skeleton Components
 *
 * Pre-built skeleton loaders for common UI patterns.
 * Prevents layout shift and provides visual feedback during loading.
 */

import * as React from 'react';

import { cn } from '@/shared/utils/index';

import { Card, CardContent, CardHeader } from './card';
import { Skeleton } from './skeleton';

// ============================================================================
// TableSkeleton - For data tables
// ============================================================================

interface TableSkeletonProps {
  rows?: number;
  columns?: number;
  showHeader?: boolean;
  className?: string;
}

export function TableSkeleton({
  rows = 5,
  columns = 4,
  showHeader = true,
  className,
}: TableSkeletonProps): React.ReactElement {
  return (
    <div className={cn('w-full', className)}>
      <div className="rounded-md border">
        {/* Header */}
        {showHeader && (
          <div className="flex border-b bg-muted/50 p-3 gap-4">
            {Array.from({ length: columns }).map((_, i) => (
              <Skeleton
                key={`header-${i}`}
                className="h-4"
                style={{ width: `${Math.random() * 40 + 60}px` }}
              />
            ))}
          </div>
        )}
        {/* Rows */}
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div
            key={`row-${rowIndex}`}
            className={cn('flex p-3 gap-4', rowIndex < rows - 1 && 'border-b')}
          >
            {Array.from({ length: columns }).map((_, colIndex) => (
              <Skeleton
                key={`cell-${rowIndex}-${colIndex}`}
                className="h-4"
                style={{ width: `${Math.random() * 60 + 40}px` }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// CardSkeleton - For card grids/lists
// ============================================================================

interface CardSkeletonProps {
  showImage?: boolean;
  lines?: number;
  showActions?: boolean;
  className?: string;
}

export function CardSkeleton({
  showImage = false,
  lines = 3,
  showActions = false,
  className,
}: CardSkeletonProps): React.ReactElement {
  return (
    <Card className={cn('overflow-hidden', className)}>
      {showImage && <Skeleton className="h-32 w-full rounded-none" />}
      <CardHeader className="pb-2">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/2 mt-1" />
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {Array.from({ length: lines }).map((_, i) => (
            <Skeleton key={i} className="h-3" style={{ width: `${Math.random() * 30 + 70}%` }} />
          ))}
        </div>
        {showActions && (
          <div className="flex gap-2 mt-4">
            <Skeleton className="h-9 w-20" />
            <Skeleton className="h-9 w-20" />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ============================================================================
// CardListSkeleton - Multiple cards for list views
// ============================================================================

interface CardListSkeletonProps {
  count?: number;
  showImage?: boolean;
  lines?: number;
  className?: string;
}

export function CardListSkeleton({
  count = 3,
  showImage = false,
  lines = 2,
  className,
}: CardListSkeletonProps): React.ReactElement {
  return (
    <div className={cn('space-y-4', className)}>
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} showImage={showImage} lines={lines} />
      ))}
    </div>
  );
}

// ============================================================================
// ChartSkeleton - For chart placeholders
// ============================================================================

interface ChartSkeletonProps {
  showTitle?: boolean;
  height?: number | string;
  className?: string;
}

export function ChartSkeleton({
  showTitle = true,
  height = 300,
  className,
}: ChartSkeletonProps): React.ReactElement {
  return (
    <Card className={cn('overflow-hidden', className)}>
      {showTitle && (
        <CardHeader className="pb-2">
          <Skeleton className="h-5 w-1/3" />
        </CardHeader>
      )}
      <CardContent>
        <div className="flex items-center justify-center bg-muted/30 rounded-md" style={{ height }}>
          <div className="flex flex-col items-center gap-3 text-muted-foreground">
            <div className="relative">
              <Skeleton className="h-12 w-12 rounded-full" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
              </div>
            </div>
            <Skeleton className="h-4 w-24" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================================
// FormSkeleton - For form loading states
// ============================================================================

interface FormSkeletonProps {
  fields?: number;
  showButtons?: boolean;
  className?: string;
}

export function FormSkeleton({
  fields = 4,
  showButtons = true,
  className,
}: FormSkeletonProps): React.ReactElement {
  return (
    <div className={cn('space-y-6', className)}>
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-full" />
        </div>
      ))}
      {showButtons && (
        <div className="flex gap-3 pt-4">
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-24" />
        </div>
      )}
    </div>
  );
}

// ============================================================================
// DashboardGridSkeleton - For dashboard loading
// ============================================================================

interface DashboardGridSkeletonProps {
  charts?: number;
  className?: string;
}

export function DashboardGridSkeleton({
  charts = 4,
  className,
}: DashboardGridSkeletonProps): React.ReactElement {
  const heights = [200, 250, 300, 200, 250, 200];

  return (
    <div className={cn('grid grid-cols-1 md:grid-cols-2 gap-4', className)}>
      {Array.from({ length: charts }).map((_, i) => (
        <ChartSkeleton key={i} height={heights[i % heights.length]} />
      ))}
    </div>
  );
}

// ============================================================================
// PageHeaderSkeleton - For page header loading
// ============================================================================

interface PageHeaderSkeletonProps {
  showDescription?: boolean;
  showActions?: boolean;
  className?: string;
}

export function PageHeaderSkeleton({
  showDescription = true,
  showActions = true,
  className,
}: PageHeaderSkeletonProps): React.ReactElement {
  return (
    <div className={cn('flex justify-between items-start', className)}>
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        {showDescription && <Skeleton className="h-4 w-64" />}
      </div>
      {showActions && (
        <div className="flex gap-2">
          <Skeleton className="h-10 w-32" />
        </div>
      )}
    </div>
  );
}

// ============================================================================
// InlineSpinner - For inline loading states
// ============================================================================

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const spinnerSizes = {
  sm: 'h-4 w-4 border-2',
  md: 'h-6 w-6 border-2',
  lg: 'h-8 w-8 border-3',
};

export function Spinner({ size = 'md', className }: SpinnerProps): React.ReactElement {
  return (
    <div
      className={cn(
        'animate-spin rounded-full border-muted-foreground border-t-transparent',
        spinnerSizes[size],
        className
      )}
    />
  );
}

// ============================================================================
// FullPageLoader - For full page loading states
// ============================================================================

interface FullPageLoaderProps {
  message?: string;
  className?: string;
}

export function FullPageLoader({
  message = 'Loading...',
  className,
}: FullPageLoaderProps): React.ReactElement {
  return (
    <div
      className={cn(
        'fixed inset-0 flex items-center justify-center bg-background/80 backdrop-blur-sm z-50',
        className
      )}
    >
      <div className="flex flex-col items-center gap-4">
        <Spinner size="lg" />
        <p className="text-muted-foreground">{message}</p>
      </div>
    </div>
  );
}
