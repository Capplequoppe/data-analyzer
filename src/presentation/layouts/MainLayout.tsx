import { useCallback, useState } from 'react';
import { Outlet } from 'react-router-dom';

import { SkipLink } from '@presentation/components/accessibility';
import { TooltipProvider } from '@presentation/components/ui';
import { useCommandPalette, useRecentItems, useSidebarState, useTheme } from '@presentation/hooks';

import { cn } from '@shared/utils/cn';

import { CommandPalette } from './CommandPalette';
import { Header } from './Header';
import { MobileNav } from './MobileNav';
import { Sidebar } from './Sidebar';

export function MainLayout(): React.ReactElement {
  // Theme state using the useTheme hook
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  // Sidebar state
  const { isCollapsed, toggle: toggleSidebar } = useSidebarState();

  // Mobile nav state
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const handleMobileMenuToggle = useCallback(() => {
    setIsMobileNavOpen((prev) => !prev);
  }, []);

  const handleMobileNavClose = useCallback(() => {
    setIsMobileNavOpen(false);
  }, []);

  // Command palette state
  const {
    isOpen: isCommandPaletteOpen,
    open: openCommandPalette,
    close: closeCommandPalette,
  } = useCommandPalette();

  // Recent items
  const { recentItems } = useRecentItems();

  return (
    <TooltipProvider delayDuration={300}>
      <div className="min-h-screen bg-background text-foreground">
        <SkipLink targetId="main-content" />

        <Header
          isDark={isDark}
          onThemeToggle={toggleTheme}
          onCommandPaletteOpen={openCommandPalette}
          onMobileMenuToggle={handleMobileMenuToggle}
        />

        <Sidebar isCollapsed={isCollapsed} onToggle={toggleSidebar} recentItems={recentItems} />

        <MobileNav
          isOpen={isMobileNavOpen}
          onClose={handleMobileNavClose}
          recentItems={recentItems}
        />

        <CommandPalette
          isOpen={isCommandPaletteOpen}
          onClose={closeCommandPalette}
          recentItems={recentItems}
        />

        <main
          id="main-content"
          className={cn(
            'min-h-[calc(100vh-3.5rem)] pt-14 transition-all duration-300',
            'md:pl-56',
            isCollapsed && 'md:pl-16'
          )}
        >
          <div className="container mx-auto p-6">
            <Outlet />
          </div>
        </main>
      </div>
    </TooltipProvider>
  );
}
