/**
 * Route Loading Fallback Component
 *
 * Displayed while lazy-loaded route components are being fetched.
 */

import { Suspense } from 'react';

import { Spinner } from '@presentation/components/ui';

export function RouteLoadingFallback(): React.ReactElement {
  return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <div className="flex flex-col items-center gap-3">
        <Spinner size="lg" />
        <p className="text-sm text-muted-foreground">Loading...</p>
      </div>
    </div>
  );
}

/**
 * Helper to wrap lazy components with Suspense
 */
export function withSuspense(
  Component: React.LazyExoticComponent<React.ComponentType>
): React.ReactElement {
  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <Component />
    </Suspense>
  );
}
