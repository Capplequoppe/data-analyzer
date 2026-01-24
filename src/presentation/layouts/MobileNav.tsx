import { LayoutDashboard, Search, Settings, Table2, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

import {
  Button,
  Separator,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@presentation/components/ui';
import type { RecentItem } from '@presentation/hooks';

import { cn } from '@shared/utils/cn';

import { RecentItems } from './RecentItems';

interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
  recentItems: RecentItem[];
}

interface NavItem {
  path: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const navItems: NavItem[] = [
  { path: '/dashboards', label: 'Dashboards', icon: LayoutDashboard },
  { path: '/tables', label: 'Tables', icon: Table2 },
  { path: '/queries', label: 'Queries', icon: Search },
  { path: '/settings', label: 'Settings', icon: Settings },
];

export function MobileNav({ isOpen, onClose, recentItems }: MobileNavProps): React.ReactElement {
  const location = useLocation();

  const isActive = (path: string): boolean => {
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const handleNavClick = (): void => {
    onClose();
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="left" className="w-72 p-0">
        <SheetHeader className="border-b border-border p-4">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-xl font-bold">Data Lens</SheetTitle>
            <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close menu">
              <X className="h-5 w-5" />
            </Button>
          </div>
        </SheetHeader>

        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          {navItems.map((item) => {
            const active = isActive(item.path);

            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={handleNavClick}
                className={cn(
                  'flex items-center gap-3 rounded-md px-3 py-3 text-base font-medium',
                  'transition-colors touch-target touch-feedback',
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                )}
              >
                <item.icon className="h-5 w-5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {/* Recent Items Section */}
          {recentItems.length > 0 && (
            <>
              <Separator className="my-4" />
              <RecentItems items={recentItems} />
            </>
          )}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
