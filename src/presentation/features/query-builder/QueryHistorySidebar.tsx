import { Clock, History, Trash2 } from 'lucide-react';
import * as React from 'react';

import {
  Button,
  ScrollArea,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/presentation/components/ui';

import type { QueryHistoryEntry } from '@presentation/hooks/useQueryBuilderState';

export interface QueryHistorySidebarProps {
  history: QueryHistoryEntry[];
  onRestoreEntry: (entry: QueryHistoryEntry) => void;
  onClearHistory: () => void;
}

/**
 * Format relative time for display
 */
function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

/**
 * QueryHistorySidebar Component
 *
 * Displays a sidebar with recently executed queries that can be restored.
 */
export function QueryHistorySidebar({
  history,
  onRestoreEntry,
  onClearHistory,
}: QueryHistorySidebarProps): React.ReactElement {
  const [isOpen, setIsOpen] = React.useState(false);

  const handleRestore = (entry: QueryHistoryEntry) => {
    onRestoreEntry(entry);
    setIsOpen(false);
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className="h-8" disabled={history.length === 0}>
          <History className="mr-1 h-4 w-4" />
          History
          {history.length > 0 && (
            <span className="ml-1 rounded-full bg-muted px-1.5 text-xs">{history.length}</span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[350px] sm:w-[400px]">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Query History
          </SheetTitle>
          <SheetDescription>Recently executed queries. Click to restore.</SheetDescription>
        </SheetHeader>

        <div className="mt-4">
          {history.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
              <Clock className="h-12 w-12 opacity-50 mb-3" />
              <p>No query history yet</p>
              <p className="text-sm">Run queries to see them here</p>
            </div>
          ) : (
            <>
              <div className="flex justify-end mb-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClearHistory}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="mr-1 h-4 w-4" />
                  Clear All
                </Button>
              </div>
              <ScrollArea className="h-[calc(100vh-200px)]">
                <div className="space-y-2 pr-4">
                  {history.map((entry) => (
                    <button
                      key={entry.id}
                      onClick={() => handleRestore(entry)}
                      className="w-full text-left rounded-lg border p-3 hover:bg-accent transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="font-medium truncate">{entry.sourceTableName}</div>
                          <div className="flex gap-3 mt-1 text-xs text-muted-foreground">
                            {entry.filterCount > 0 && (
                              <span>
                                {entry.filterCount} filter{entry.filterCount !== 1 ? 's' : ''}
                              </span>
                            )}
                            {entry.aggregationCount > 0 && (
                              <span>
                                {entry.aggregationCount} metric
                                {entry.aggregationCount !== 1 ? 's' : ''}
                              </span>
                            )}
                            {entry.filterCount === 0 && entry.aggregationCount === 0 && (
                              <span>Simple query</span>
                            )}
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground shrink-0 ml-2">
                          {formatRelativeTime(entry.timestamp)}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </ScrollArea>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
