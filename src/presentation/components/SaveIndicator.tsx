/**
 * Save Indicator Component
 *
 * Displays the current auto-save status in the UI header.
 * Shows save status, time since last save, and provides manual save option.
 */

import { Check, AlertCircle, RefreshCw, Save, Cloud } from 'lucide-react';

import { cn } from '@/shared/utils/index';

import { Button } from '@presentation/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@presentation/components/ui/tooltip';
import { useAutoSave } from '@presentation/hooks/useAutoSave';

interface SaveIndicatorProps {
  className?: string;
  /** Whether to show the manual save button */
  showSaveButton?: boolean;
  /** Compact mode for smaller UI */
  compact?: boolean;
}

/**
 * Save Indicator Component
 *
 * Displays auto-save status with visual feedback:
 * - Idle: Cloud icon, subtle styling
 * - Saving: Spinning refresh icon
 * - Saved: Checkmark with time since save
 * - Error: Alert icon with retry button
 */
export function SaveIndicator({
  className,
  showSaveButton = false,
  compact = false,
}: SaveIndicatorProps): JSX.Element {
  const {
    status,
    timeSinceLastSave,
    lastSavedAt,
    error,
    hasUnsavedChanges,
    isSaving,
    hasError,
    forceSave,
    clearError,
  } = useAutoSave();

  // Get status icon
  const StatusIcon = () => {
    switch (status) {
      case 'saving':
        return <RefreshCw className="h-4 w-4 animate-spin text-muted-foreground" />;
      case 'saved':
        return <Check className="h-4 w-4 text-green-500" />;
      case 'error':
        return <AlertCircle className="h-4 w-4 text-destructive" />;
      case 'idle':
      default:
        return hasUnsavedChanges ? (
          <Cloud className="h-4 w-4 text-amber-500" />
        ) : (
          <Cloud className="h-4 w-4 text-muted-foreground" />
        );
    }
  };

  // Get status text
  const getStatusText = (): string => {
    switch (status) {
      case 'saving':
        return 'Saving...';
      case 'saved':
        return timeSinceLastSave ? `Saved ${timeSinceLastSave}` : 'Saved';
      case 'error':
        return 'Save failed';
      case 'idle':
      default:
        return hasUnsavedChanges ? 'Unsaved changes' : 'All changes saved';
    }
  };

  // Get tooltip content
  const getTooltipContent = (): string => {
    if (hasError && error) {
      return `Error: ${error}. Click to retry.`;
    }

    if (lastSavedAt) {
      return `Last saved: ${lastSavedAt.toLocaleString()}`;
    }

    if (hasUnsavedChanges) {
      return 'Changes will be saved automatically';
    }

    return 'All changes are saved';
  };

  const handleClick = async () => {
    if (hasError) {
      clearError();
      await forceSave();
    } else if (hasUnsavedChanges) {
      await forceSave();
    }
  };

  return (
    <TooltipProvider>
      <div className={cn('flex items-center gap-2', className)}>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={handleClick}
              disabled={isSaving}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs transition-colors',
                'hover:bg-accent focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
                hasError && 'text-destructive hover:bg-destructive/10',
                hasUnsavedChanges && !hasError && 'text-amber-600 dark:text-amber-500',
                !hasError && !hasUnsavedChanges && 'text-muted-foreground'
              )}
            >
              <StatusIcon />
              {!compact && <span>{getStatusText()}</span>}
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom" align="end">
            <p>{getTooltipContent()}</p>
            {hasError && <p className="mt-1 text-xs text-muted-foreground">Click to retry</p>}
          </TooltipContent>
        </Tooltip>

        {showSaveButton && hasUnsavedChanges && !isSaving && (
          <Button variant="ghost" size="sm" onClick={() => forceSave()} className="h-7 px-2">
            <Save className="mr-1 h-3 w-3" />
            Save
          </Button>
        )}

        {hasError && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleClick}
            className="h-7 px-2 text-destructive hover:text-destructive"
          >
            <RefreshCw className="mr-1 h-3 w-3" />
            Retry
          </Button>
        )}
      </div>
    </TooltipProvider>
  );
}
