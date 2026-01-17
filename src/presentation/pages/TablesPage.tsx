import { Table2 } from 'lucide-react';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@presentation/components/ui';

export function TablesPage(): React.ReactElement {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Tables</h1>
        <p className="text-muted-foreground">Manage your data tables</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Table2 className="h-5 w-5" />
            No Tables Yet
          </CardTitle>
          <CardDescription>Import data to get started</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Table management will be implemented in Phase 3. You&apos;ll be able to import CSV
            files, view table schemas, and manage your data.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
