/**
 * ChartErrorBoundary
 *
 * Error boundary specifically for chart components.
 * Catches rendering errors and provides retry functionality.
 */

import { AlertCircle, RefreshCcw } from 'lucide-react';
import * as React from 'react';
import { Component, ErrorInfo, ReactNode } from 'react';

import { Alert, AlertDescription, AlertTitle, Button } from '@presentation/components/ui';

interface ChartErrorBoundaryProps {
  chartType: string;
  fallback?: ReactNode;
  children: ReactNode;
}

interface ChartErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

/**
 * Default error fallback component
 */
function ChartErrorFallback({
  chartType,
  error,
  onRetry,
}: {
  chartType: string;
  error?: Error;
  onRetry: () => void;
}): React.ReactElement {
  return (
    <Alert variant="destructive" className="m-4">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>Chart Rendering Error</AlertTitle>
      <AlertDescription>
        <p className="mt-2 text-sm">
          Failed to render {chartType} chart. {error?.message || 'An unexpected error occurred.'}
        </p>
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
          <RefreshCcw className="mr-2 h-4 w-4" />
          Try Again
        </Button>
      </AlertDescription>
    </Alert>
  );
}

/**
 * Error boundary component for charts
 */
export class ChartErrorBoundary extends Component<
  ChartErrorBoundaryProps,
  ChartErrorBoundaryState
> {
  constructor(props: ChartErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ChartErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(`Chart rendering error (${this.props.chartType}):`, error, info);
  }

  handleRetry = (): void => {
    this.setState({ hasError: false, error: undefined });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <ChartErrorFallback
            chartType={this.props.chartType}
            error={this.state.error}
            onRetry={this.handleRetry}
          />
        )
      );
    }

    return this.props.children;
  }
}

export default ChartErrorBoundary;
