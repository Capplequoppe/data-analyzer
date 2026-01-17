import { Clock, LayoutDashboard, Search, Table2 } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Tooltip, TooltipContent, TooltipTrigger } from '@presentation/components/ui';
import type { RecentItem } from '@presentation/hooks';

import { cn } from '@shared/utils/cn';

interface RecentItemsProps {
  items: RecentItem[];
  isCollapsed?: boolean;
}

const typeIcons = {
  table: Table2,
  query: Search,
  dashboard: LayoutDashboard,
} as const;

const typeLabels = {
  table: 'Table',
  query: 'Query',
  dashboard: 'Dashboard',
} as const;

export function RecentItems({
  items,
  isCollapsed = false,
}: RecentItemsProps): React.ReactElement | null {
  if (items.length === 0) {
    return null;
  }

  return (
    <div className="space-y-1">
      <div
        className={cn(
          'px-3 py-2 text-xs font-medium text-muted-foreground uppercase tracking-wider',
          isCollapsed && 'sr-only'
        )}
      >
        Recent
      </div>
      {isCollapsed && (
        <div className="flex justify-center py-2">
          <Clock className="h-4 w-4 text-muted-foreground" />
        </div>
      )}
      <nav className="space-y-1">
        {items.map((item) => {
          const Icon = typeIcons[item.type];

          if (isCollapsed) {
            return (
              <Tooltip key={item.id} delayDuration={0}>
                <TooltipTrigger asChild>
                  <Link
                    to={item.path}
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-md mx-auto',
                      'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                      'transition-colors'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="sr-only">{item.name}</span>
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right" className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">{typeLabels[item.type]}:</span>
                  {item.name}
                </TooltipContent>
              </Tooltip>
            );
          }

          return (
            <Link
              key={item.id}
              to={item.path}
              className={cn(
                'flex items-center gap-2 rounded-md px-3 py-2 text-sm',
                'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                'transition-colors'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.name}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
