import { Table2 } from 'lucide-react';
import { useParams } from 'react-router-dom';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@presentation/components/ui';

export function TableViewPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Table: {id}</h1>
        <p className="text-muted-foreground">View and edit table data</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Table2 className="h-5 w-5" />
            Table View
          </CardTitle>
          <CardDescription>Table ID: {id}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Table viewing and editing will be implemented in Phase 3 and Phase 5.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
