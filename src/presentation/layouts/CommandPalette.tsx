import { FileUp, LayoutDashboard, Plus, Search, Settings, Table2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@presentation/components/ui';
import type { RecentItem } from '@presentation/hooks';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  recentItems: RecentItem[];
}

const typeIcons = {
  table: Table2,
  query: Search,
  dashboard: LayoutDashboard,
} as const;

interface ActionItem {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  path: string;
  shortcut?: string;
}

const actions: ActionItem[] = [
  { id: 'new-query', name: 'New Query', icon: Plus, path: '/queries/new', shortcut: 'N' },
  { id: 'import-table', name: 'Import Table', icon: FileUp, path: '/tables' },
  { id: 'dashboards', name: 'Go to Dashboards', icon: LayoutDashboard, path: '/dashboards' },
  { id: 'tables', name: 'Go to Tables', icon: Table2, path: '/tables' },
  { id: 'queries', name: 'Go to Queries', icon: Search, path: '/queries' },
  { id: 'settings', name: 'Go to Settings', icon: Settings, path: '/settings' },
];

export function CommandPalette({
  isOpen,
  onClose,
  recentItems,
}: CommandPaletteProps): React.ReactElement {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  // Reset search when dialog opens
  useEffect(() => {
    if (isOpen) {
      setSearch('');
    }
  }, [isOpen]);

  const handleSelect = useCallback(
    (path: string) => {
      onClose();
      navigate(path);
    },
    [navigate, onClose]
  );

  return (
    <CommandDialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <CommandInput placeholder="Search or jump to..." value={search} onValueChange={setSearch} />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>

        {recentItems.length > 0 && (
          <CommandGroup heading="Recent">
            {recentItems.map((item) => {
              const Icon = typeIcons[item.type];
              return (
                <CommandItem
                  key={item.id}
                  value={item.name}
                  onSelect={() => handleSelect(item.path)}
                >
                  <Icon className="mr-2 h-4 w-4" />
                  <span>{item.name}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>
        )}

        {recentItems.length > 0 && <CommandSeparator />}

        <CommandGroup heading="Actions">
          {actions.map((action) => (
            <CommandItem
              key={action.id}
              value={action.name}
              onSelect={() => handleSelect(action.path)}
            >
              <action.icon className="mr-2 h-4 w-4" />
              <span>{action.name}</span>
              {action.shortcut && (
                <kbd className="pointer-events-none ml-auto inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
                  {action.shortcut}
                </kbd>
              )}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
