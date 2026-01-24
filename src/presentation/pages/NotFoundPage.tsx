/**
 * NotFoundPage (404)
 *
 * Displayed when a user navigates to a non-existent route.
 * Provides helpful navigation options.
 */

import { BarChart3, FileQuestion, Home, LayoutDashboard, Search, Table2 } from 'lucide-react';
import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@presentation/components/ui';

export function NotFoundPage(): React.ReactElement {
  const navigate = useNavigate();

  return (
    <div className="flex items-center justify-center min-h-[60vh] p-4">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-muted flex items-center justify-center">
            <FileQuestion className="h-8 w-8 text-muted-foreground" />
          </div>
          <CardTitle className="text-2xl">Page Not Found</CardTitle>
          <CardDescription>
            The page you&apos;re looking for doesn&apos;t exist or has been moved.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-3 justify-center">
            <Button asChild>
              <Link to="/">
                <Home className="mr-2 h-4 w-4" />
                Go Home
              </Link>
            </Button>
            <Button variant="outline" onClick={() => navigate(-1)}>
              Go Back
            </Button>
          </div>
          <div className="border-t pt-4">
            <p className="text-sm text-muted-foreground text-center mb-3">
              Here are some helpful links:
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="ghost" size="sm" className="justify-start" asChild>
                <Link to="/dashboards">
                  <LayoutDashboard className="mr-2 h-4 w-4" />
                  Dashboards
                </Link>
              </Button>
              <Button variant="ghost" size="sm" className="justify-start" asChild>
                <Link to="/tables">
                  <Table2 className="mr-2 h-4 w-4" />
                  Tables
                </Link>
              </Button>
              <Button variant="ghost" size="sm" className="justify-start" asChild>
                <Link to="/queries">
                  <Search className="mr-2 h-4 w-4" />
                  Queries
                </Link>
              </Button>
              <Button variant="ghost" size="sm" className="justify-start" asChild>
                <Link to="/charts">
                  <BarChart3 className="mr-2 h-4 w-4" />
                  Charts
                </Link>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default NotFoundPage;
