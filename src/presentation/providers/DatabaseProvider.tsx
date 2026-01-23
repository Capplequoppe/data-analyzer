import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  type ReactNode,
} from 'react';

import type { DatabaseService } from '@application/ports/DatabaseService';
import type { TableRepository } from '@application/ports/TableRepository';

import { getDuckDBService, type DuckDBService } from '@infrastructure/persistence/DuckDBService';
import { getDuckDBTableRepository } from '@infrastructure/persistence/DuckDBTableRepository';

/**
 * Database context state
 */
interface DatabaseContextState {
  /** The database service instance */
  service: DatabaseService | null;
  /** The table repository instance */
  tableRepository: TableRepository | null;
  /** Whether the database is currently initializing */
  isInitializing: boolean;
  /** Whether the database is ready for queries */
  isReady: boolean;
  /** Any error that occurred during initialization */
  error: Error | null;
  /** Manually trigger re-initialization */
  reinitialize: () => Promise<void>;
}

const DatabaseContext = createContext<DatabaseContextState | null>(null);

interface DatabaseProviderProps {
  children: ReactNode;
  /** Optional custom database service (useful for testing) */
  service?: DatabaseService;
}

/**
 * Provider component that initializes and provides the database service.
 * Wrap your application with this provider to enable database access.
 *
 * @example
 * ```tsx
 * function App() {
 *   return (
 *     <DatabaseProvider>
 *       <MyApp />
 *     </DatabaseProvider>
 *   );
 * }
 * ```
 */
export function DatabaseProvider({ children, service }: DatabaseProviderProps): JSX.Element {
  const [dbService] = useState<DuckDBService>(
    () => (service as DuckDBService) ?? getDuckDBService()
  );
  const [isInitializing, setIsInitializing] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Create table repository when database is ready
  const tableRepository = useMemo<TableRepository | null>(() => {
    if (!isReady) return null;
    return getDuckDBTableRepository(dbService);
  }, [isReady, dbService]);

  const initialize = useCallback(async () => {
    if (dbService.isInitialized()) {
      setIsReady(true);
      return;
    }

    setIsInitializing(true);
    setError(null);

    try {
      await dbService.initialize();
      setIsReady(true);
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
      setIsReady(false);
    } finally {
      setIsInitializing(false);
    }
  }, [dbService]);

  const reinitialize = useCallback(async () => {
    setIsInitializing(true);
    setError(null);
    setIsReady(false);

    try {
      await dbService.reinitialize();
      setIsReady(true);
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
      setIsReady(false);
    } finally {
      setIsInitializing(false);
    }
  }, [dbService]);

  useEffect(() => {
    initialize();
  }, [initialize]);

  const contextValue: DatabaseContextState = {
    service: isReady ? dbService : null,
    tableRepository,
    isInitializing,
    isReady,
    error,
    reinitialize,
  };

  return <DatabaseContext.Provider value={contextValue}>{children}</DatabaseContext.Provider>;
}

/**
 * Hook to access the database context.
 * Must be used within a DatabaseProvider.
 *
 * @throws Error if used outside of DatabaseProvider
 */
export function useDatabaseContext(): DatabaseContextState {
  const context = useContext(DatabaseContext);
  if (!context) {
    throw new Error('useDatabaseContext must be used within a DatabaseProvider');
  }
  return context;
}

/**
 * Hook to access the database service.
 * Returns the service only when it's ready, otherwise null.
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { service, isReady, error } = useDatabaseService();
 *
 *   if (!isReady) return <div>Loading database...</div>;
 *   if (error) return <div>Error: {error.message}</div>;
 *
 *   // service is guaranteed to be non-null here
 *   return <div>Database ready!</div>;
 * }
 * ```
 */
export function useDatabaseService(): {
  service: DatabaseService | null;
  tableRepository: TableRepository | null;
  isInitializing: boolean;
  isReady: boolean;
  error: Error | null;
  reinitialize: () => Promise<void>;
} {
  const context = useDatabaseContext();
  return {
    service: context.service,
    tableRepository: context.tableRepository,
    isInitializing: context.isInitializing,
    isReady: context.isReady,
    error: context.error,
    reinitialize: context.reinitialize,
  };
}
