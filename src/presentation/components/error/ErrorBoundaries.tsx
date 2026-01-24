/**
 * Error Boundary Components
 *
 * Hierarchical error boundaries for catching and displaying errors gracefully.
 * - AppErrorBoundary: Top-level, catches catastrophic errors
 * - PageErrorBoundary: Per-page, allows other pages to work
 * - ComponentErrorBoundary: Per-component, isolates failures
 */

import { AlertCircle, Home, RefreshCcw } from 'lucide-react';
import * as React from 'react';
import { Component, ErrorInfo, ReactNode } from 'react';

import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Card,
  CardContent,
} from '@presentation/components/ui';

// ============================================================================
// Types
// ============================================================================

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
  errorId?: string;
}

// Generate a short error ID for support reference
function generateErrorId(): string {
  return `err_${Math.random().toString(36).substring(2, 8)}`;
}

// ============================================================================
// App Error Boundary - Top Level
// ============================================================================

interface AppErrorFallbackProps {
  error?: Error;
  errorId?: string;
  onReload: () => void;
  onGoHome: () => void;
}

function AppErrorFallback({
  error,
  errorId,
  onReload,
  onGoHome,
}: AppErrorFallbackProps): React.ReactElement {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="max-w-md w-full">
        <CardContent className="pt-6">
          <div className="flex flex-col items-center text-center">
            <div className="rounded-full bg-destructive/10 p-4 mb-4">
              <AlertCircle className="h-8 w-8 text-destructive" />
            </div>
            <h1 className="text-xl font-semibold mb-2">Something went wrong</h1>
            <p className="text-muted-foreground mb-6">
              We encountered an unexpected error. This has been logged and we'll look into it.
            </p>
            {process.env.NODE_ENV === 'development' && error && (
              <div className="w-full mb-4 p-3 bg-muted rounded-md text-left">
                <p className="text-sm font-mono text-destructive break-all">{error.message}</p>
              </div>
            )}
            <div className="flex gap-3">
              <Button onClick={onReload} variant="outline">
                <RefreshCcw className="mr-2 h-4 w-4" />
                Reload Page
              </Button>
              <Button onClick={onGoHome}>
                <Home className="mr-2 h-4 w-4" />
                Go to Dashboards
              </Button>
            </div>
            {errorId && <p className="text-xs text-muted-foreground mt-4">Error ID: {errorId}</p>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export class AppErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error, errorId: generateErrorId() };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('App Error Boundary caught error:', error, errorInfo);
    this.props.onError?.(error, errorInfo);
  }

  handleReload = (): void => {
    window.location.reload();
  };

  handleGoHome = (): void => {
    window.location.href = '/';
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <AppErrorFallback
            error={this.state.error}
            errorId={this.state.errorId}
            onReload={this.handleReload}
            onGoHome={this.handleGoHome}
          />
        )
      );
    }

    return this.props.children;
  }
}

// ============================================================================
// Page Error Boundary - Per Page
// ============================================================================

interface PageErrorFallbackProps {
  error?: Error;
  errorId?: string;
  onRetry: () => void;
  onGoBack: () => void;
  onGoHome: () => void;
}

function PageErrorFallback({
  error,
  errorId,
  onRetry,
  onGoBack,
  onGoHome,
}: PageErrorFallbackProps): React.ReactElement {
  return (
    <div className="container mx-auto py-12 px-4">
      <Card className="max-w-lg mx-auto">
        <CardContent className="pt-6">
          <div className="flex flex-col items-center text-center">
            <div className="rounded-full bg-destructive/10 p-3 mb-4">
              <AlertCircle className="h-6 w-6 text-destructive" />
            </div>
            <h2 className="text-lg font-semibold mb-2">Page Error</h2>
            <p className="text-muted-foreground mb-4">
              This page encountered an error. You can try again or navigate elsewhere.
            </p>
            {process.env.NODE_ENV === 'development' && error && (
              <div className="w-full mb-4 p-3 bg-muted rounded-md text-left">
                <p className="text-sm font-mono text-destructive break-all">{error.message}</p>
              </div>
            )}
            <div className="flex flex-wrap gap-2 justify-center">
              <Button onClick={onRetry} variant="outline" size="sm">
                <RefreshCcw className="mr-2 h-4 w-4" />
                Try Again
              </Button>
              <Button onClick={onGoBack} variant="outline" size="sm">
                Go Back
              </Button>
              <Button onClick={onGoHome} size="sm">
                <Home className="mr-2 h-4 w-4" />
                Home
              </Button>
            </div>
            {errorId && <p className="text-xs text-muted-foreground mt-4">Error ID: {errorId}</p>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export class PageErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error, errorId: generateErrorId() };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Page Error Boundary caught error:', error, errorInfo);
    this.props.onError?.(error, errorInfo);
  }

  handleRetry = (): void => {
    this.setState({ hasError: false, error: undefined, errorId: undefined });
  };

  handleGoBack = (): void => {
    window.history.back();
  };

  handleGoHome = (): void => {
    window.location.href = '/';
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <PageErrorFallback
            error={this.state.error}
            errorId={this.state.errorId}
            onRetry={this.handleRetry}
            onGoBack={this.handleGoBack}
            onGoHome={this.handleGoHome}
          />
        )
      );
    }

    return this.props.children;
  }
}

// ============================================================================
// Component Error Boundary - Per Component
// ============================================================================

interface ComponentErrorBoundaryProps extends ErrorBoundaryProps {
  componentName?: string;
}

interface ComponentErrorFallbackProps {
  componentName?: string;
  error?: Error;
  onRetry: () => void;
}

function ComponentErrorFallback({
  componentName,
  error,
  onRetry,
}: ComponentErrorFallbackProps): React.ReactElement {
  return (
    <Alert variant="destructive" className="m-2">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>{componentName ? `${componentName} Error` : 'Component Error'}</AlertTitle>
      <AlertDescription>
        <p className="mt-1 text-sm">
          Failed to load {componentName ?? 'component'}.{' '}
          {process.env.NODE_ENV === 'development' && error?.message}
        </p>
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-3">
          <RefreshCcw className="mr-2 h-4 w-4" />
          Try Again
        </Button>
      </AlertDescription>
    </Alert>
  );
}

export class ComponentErrorBoundary extends Component<
  ComponentErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ComponentErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error(
      `Component Error Boundary (${this.props.componentName ?? 'unknown'}):`,
      error,
      errorInfo
    );
    this.props.onError?.(error, errorInfo);
  }

  handleRetry = (): void => {
    this.setState({ hasError: false, error: undefined });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <ComponentErrorFallback
            componentName={this.props.componentName}
            error={this.state.error}
            onRetry={this.handleRetry}
          />
        )
      );
    }

    return this.props.children;
  }
}

// ============================================================================
// Exports
// ============================================================================

export default {
  AppErrorBoundary,
  PageErrorBoundary,
  ComponentErrorBoundary,
};
