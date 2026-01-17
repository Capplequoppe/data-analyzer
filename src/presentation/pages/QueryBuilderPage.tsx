import { Search } from 'lucide-react';
import { useParams } from 'react-router-dom';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@presentation/components/ui';

export function QueryBuilderPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>();
  const isNew = !id;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          {isNew ? 'New Query' : `Edit Query: ${id}`}
        </h1>
        <p className="text-muted-foreground">
          {isNew ? 'Create a new query' : 'Edit existing query'}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Query Builder
          </CardTitle>
          <CardDescription>{isNew ? 'Build a new query' : `Query ID: ${id}`}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            The visual query builder will be implemented in Phase 6. You&apos;ll be able to select
            tables, add filters, group data, and create aggregations without writing SQL.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
