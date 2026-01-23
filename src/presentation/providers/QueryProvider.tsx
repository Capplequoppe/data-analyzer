import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useState } from 'react';

interface QueryProviderProps {
  children: React.ReactNode;
}

/**
 * Creates a QueryClient with default options optimized for browser-only app.
 */
function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Data is considered fresh for 1 minute
        staleTime: 1000 * 60,
        // Cache data for 5 minutes after becoming unused
        gcTime: 1000 * 60 * 5,
        // Don't refetch on window focus for browser-only app
        refetchOnWindowFocus: false,
        // Retry once on failure
        retry: 1,
        // Don't refetch on reconnect for browser-only app
        refetchOnReconnect: false,
      },
      mutations: {
        // Retry once on mutation failure
        retry: 1,
      },
    },
  });
}

/**
 * QueryProvider wraps the app with TanStack Query context.
 * Provides data fetching, caching, and state management for async operations.
 *
 * Usage:
 * - All DuckDB interactions should go through TanStack Query
 * - Use Zustand stores for UI state only
 */
export function QueryProvider({ children }: QueryProviderProps): React.ReactElement {
  // Create QueryClient once per app instance
  const [queryClient] = useState(() => createQueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />
    </QueryClientProvider>
  );
}
