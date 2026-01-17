import { LayoutDashboard } from 'lucide-react';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@presentation/components/ui';

export function DashboardsPage(): React.ReactElement {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboards</h1>
        <p className="text-muted-foreground">View and manage your dashboards</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LayoutDashboard className="h-5 w-5" />
            No Dashboards Yet
          </CardTitle>
          <CardDescription>Create your first dashboard to visualize your data</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Dashboards will be implemented in Phase 8. Import some tables first, then create queries
            to visualize your data.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
