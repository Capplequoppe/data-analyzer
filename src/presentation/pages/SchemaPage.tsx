import { FileImage } from 'lucide-react';
import { useState, useEffect } from 'react';

import type { Table, Relationship } from '@domain/data-management/entities';

import { getDuckDBRelationshipRepository } from '@infrastructure/persistence';
import { getDuckDBService } from '@infrastructure/persistence/DuckDBService';

import { Card, CardContent, Skeleton } from '@presentation/components/ui';
import { SchemaDiagram } from '@presentation/features/visualization';
import { useDatabaseContext } from '@presentation/providers/DatabaseProvider';

// ============================================================================
// Component
// ============================================================================

export function SchemaPage(): React.ReactElement {
  const { tableRepository, isReady } = useDatabaseContext();

  // State
  const [tables, setTables] = useState<Table[]>([]);
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load data
  useEffect(() => {
    const loadData = async (): Promise<void> => {
      if (!isReady || !tableRepository) {
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        // Load all tables
        const allTables = await tableRepository.findAll();
        setTables(allTables);

        // Load all relationships
        const db = getDuckDBService();
        const relationshipRepository = getDuckDBRelationshipRepository(db);
        const allRelationships = await relationshipRepository.findAll();
        setRelationships(allRelationships);
      } catch (err) {
        console.error('Failed to load schema data:', err);
        setError(err instanceof Error ? err.message : 'Failed to load schema data');
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [isReady, tableRepository]);

  // Loading state
  if (!isReady || isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Schema Diagram</h1>
          <p className="text-muted-foreground">Visual overview of your database schema</p>
        </div>

        <Skeleton className="h-[600px] w-full rounded-lg" />
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Schema Diagram</h1>
          <p className="text-muted-foreground">Visual overview of your database schema</p>
        </div>

        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-destructive">{error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Empty state
  if (tables.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Schema Diagram</h1>
          <p className="text-muted-foreground">Visual overview of your database schema</p>
        </div>

        <Card>
          <CardContent className="py-16 text-center">
            <FileImage className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No Tables Yet</h3>
            <p className="text-muted-foreground text-sm mb-4">
              Import data to see your schema diagram. The diagram will show all tables and their
              relationships.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Schema Diagram</h1>
          <p className="text-muted-foreground">
            {tables.length} table{tables.length !== 1 ? 's' : ''}
            {relationships.length > 0 && (
              <span>
                {' '}
                &middot; {relationships.length} relationship{relationships.length !== 1 ? 's' : ''}
              </span>
            )}
          </p>
        </div>
      </div>

      <SchemaDiagram
        tables={tables}
        relationships={relationships}
        className="h-[calc(100vh-200px)]"
      />
    </div>
  );
}
