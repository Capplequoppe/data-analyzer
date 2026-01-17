import { Search } from 'lucide-react';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@presentation/components/ui';

export function QueriesPage(): React.ReactElement {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Queries</h1>
        <p className="text-muted-foreground">Build and manage your saved queries</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            No Saved Queries
          </CardTitle>
          <CardDescription>Create queries to analyze your data</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Query management will be implemented in Phase 6. You&apos;ll be able to build queries
            visually, save them, and use them in dashboards.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
