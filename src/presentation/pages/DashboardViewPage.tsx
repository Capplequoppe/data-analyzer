import { LayoutDashboard } from 'lucide-react';
import { useParams } from 'react-router-dom';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@presentation/components/ui';

export function DashboardViewPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard: {id}</h1>
        <p className="text-muted-foreground">View and edit dashboard</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LayoutDashboard className="h-5 w-5" />
            Dashboard View
          </CardTitle>
          <CardDescription>Dashboard ID: {id}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Dashboard viewing and editing will be implemented in Phase 8.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
