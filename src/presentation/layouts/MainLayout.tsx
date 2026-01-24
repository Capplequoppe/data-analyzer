import { useCallback, useState, useMemo } from 'react';
import { Outlet } from 'react-router-dom';

import { getExportService } from '@infrastructure/export/DuckDBExportService';
import { getImportDatabaseService } from '@infrastructure/import/DuckDBImportDatabaseService';

import { SkipLink } from '@presentation/components/accessibility';
import { PageErrorBoundary } from '@presentation/components/error';
import { KeyboardShortcutsDialog } from '@presentation/components/help';
import { WelcomeDialog } from '@presentation/components/onboarding';
import { TooltipProvider } from '@presentation/components/ui';
import { ExportDialog } from '@presentation/features/export-import/ExportDialog';
import { ImportDialog } from '@presentation/features/export-import/ImportDialog';
import {
  useCommandPalette,
  useKeyboardShortcuts,
  useRecentItems,
  useSidebarState,
  useTheme,
} from '@presentation/hooks';
import { useDatabaseContext } from '@presentation/providers/DatabaseProvider';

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

  // Export/Import dialog state
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  // Note: exportFormat could be used to pre-select format in ExportDialog in the future
  const [_exportFormat, setExportFormat] = useState<'parquet' | 'csv'>('parquet');

  // Database context for services
  const { service: databaseService, tableRepository, isReady } = useDatabaseContext();

  // Create service instances
  const exportService = useMemo(() => {
    if (!isReady || !databaseService || !tableRepository) return null;
    return getExportService(databaseService, tableRepository);
  }, [isReady, databaseService, tableRepository]);

  const importService = useMemo(() => {
    if (!isReady || !databaseService || !tableRepository) return null;
    return getImportDatabaseService(databaseService, tableRepository);
  }, [isReady, databaseService, tableRepository]);

  const handleMobileMenuToggle = useCallback(() => {
    setIsMobileNavOpen((prev) => !prev);
  }, []);

  const handleMobileNavClose = useCallback(() => {
    setIsMobileNavOpen(false);
  }, []);

  const handleExport = useCallback((format: 'parquet' | 'csv') => {
    setExportFormat(format);
    setIsExportOpen(true);
  }, []);

  const handleImport = useCallback(() => {
    setIsImportOpen(true);
  }, []);

  const handleImportComplete = useCallback(() => {
    // Import complete - stores will auto-refresh via their load functions
  }, []);

  // Command palette state
  const {
    isOpen: isCommandPaletteOpen,
    open: openCommandPalette,
    close: closeCommandPalette,
  } = useCommandPalette();

  // Recent items
  const { recentItems } = useRecentItems();

  // Global keyboard shortcuts
  useKeyboardShortcuts({
    handlers: {
      onCommandPalette: openCommandPalette,
      // Note: onSave is handled by individual pages
    },
  });

  return (
    <TooltipProvider delayDuration={300}>
      <div className="min-h-screen bg-background text-foreground">
        <SkipLink targetId="main-content" />

        <Header
          isDark={isDark}
          onThemeToggle={toggleTheme}
          onCommandPaletteOpen={openCommandPalette}
          onMobileMenuToggle={handleMobileMenuToggle}
          onExport={handleExport}
          onImport={handleImport}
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
            <PageErrorBoundary>
              <Outlet />
            </PageErrorBoundary>
          </div>
        </main>

        {/* Export/Import Dialogs */}
        {exportService && (
          <ExportDialog
            open={isExportOpen}
            onOpenChange={setIsExportOpen}
            exportService={exportService}
          />
        )}

        {importService && (
          <ImportDialog
            open={isImportOpen}
            onOpenChange={setIsImportOpen}
            importService={importService}
            onImportComplete={handleImportComplete}
          />
        )}

        {/* Welcome dialog for first-time users */}
        <WelcomeDialog onImportData={handleImport} />

        {/* Keyboard shortcuts help (press ? to show) */}
        <KeyboardShortcutsDialog />
      </div>
    </TooltipProvider>
  );
}
