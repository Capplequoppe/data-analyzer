import { Bell, ChevronDown, Download, Menu, Moon, Search, Sun, Upload } from 'lucide-react';
import { useState } from 'react';

import { SaveIndicator } from '@presentation/components/SaveIndicator';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@presentation/components/ui';

interface HeaderProps {
  isDark: boolean;
  onThemeToggle: () => void;
  onCommandPaletteOpen: () => void;
  onMobileMenuToggle: () => void;
  onExport?: (format: 'parquet' | 'csv') => void;
  onImport?: () => void;
}

export function Header({
  isDark,
  onThemeToggle,
  onCommandPaletteOpen,
  onMobileMenuToggle,
  onExport,
  onImport,
}: HeaderProps): React.ReactElement {
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-40 h-14 border-b border-border bg-background">
      <div className="flex h-full items-center justify-between px-4">
        {/* Left section */}
        <div className="flex items-center gap-3">
          {/* Mobile menu button */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={onMobileMenuToggle}
            aria-label="Toggle menu"
          >
            <Menu className="h-5 w-5" />
          </Button>

          {/* Logo */}
          <h1 className="text-xl font-bold">Data Lens</h1>
        </div>

        {/* Right section */}
        <div className="flex items-center gap-2">
          {/* Save indicator */}
          <SaveIndicator className="hidden sm:flex" compact />

          {/* Export dropdown */}
          <DropdownMenu open={exportMenuOpen} onOpenChange={setExportMenuOpen}>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="hidden sm:flex gap-1">
                    <Download className="h-4 w-4" />
                    <span className="hidden md:inline">Export</span>
                    <ChevronDown className="h-3 w-3" />
                  </Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent>Export database</TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onExport?.('parquet')}>
                <Download className="mr-2 h-4 w-4" />
                Export as Parquet
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onExport?.('csv')}>
                <Download className="mr-2 h-4 w-4" />
                Export as CSV
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Import button */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="sm" className="hidden sm:flex gap-1" onClick={onImport}>
                <Upload className="h-4 w-4" />
                <span className="hidden md:inline">Import</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>Import database</TooltipContent>
          </Tooltip>

          {/* Command palette trigger */}
          <Button
            variant="outline"
            size="sm"
            className="hidden sm:flex items-center gap-2 text-muted-foreground"
            onClick={onCommandPaletteOpen}
          >
            <Search className="h-4 w-4" />
            <span>Search...</span>
            <kbd className="pointer-events-none hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:flex">
              <span className="text-xs">⌘</span>K
            </kbd>
          </Button>

          {/* Mobile search button */}
          <Button
            variant="ghost"
            size="icon"
            className="sm:hidden"
            onClick={onCommandPaletteOpen}
            aria-label="Open search"
          >
            <Search className="h-5 w-5" />
          </Button>

          {/* Notifications placeholder */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Notifications">
                <Bell className="h-5 w-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Notifications</TooltipContent>
          </Tooltip>

          {/* Theme toggle */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={onThemeToggle}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </Button>
            </TooltipTrigger>
            <TooltipContent>{isDark ? 'Light mode' : 'Dark mode'}</TooltipContent>
          </Tooltip>
        </div>
      </div>
    </header>
  );
}
