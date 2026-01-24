/**
 * KeyboardShortcutsDialog
 *
 * Modal displaying all available keyboard shortcuts organized by context.
 * Triggered by pressing "?" key.
 */

import { Keyboard } from 'lucide-react';
import * as React from 'react';
import { useCallback, useEffect, useState } from 'react';

import {
  Badge,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  ScrollArea,
} from '@presentation/components/ui';

interface ShortcutItem {
  keys: string[];
  description: string;
}

interface ShortcutSection {
  title: string;
  shortcuts: ShortcutItem[];
}

const SHORTCUT_SECTIONS: ShortcutSection[] = [
  {
    title: 'Global',
    shortcuts: [
      { keys: ['Ctrl', 'K'], description: 'Open command palette' },
      { keys: ['Ctrl', 'S'], description: 'Save current item' },
      { keys: ['?'], description: 'Show keyboard shortcuts' },
      { keys: ['Esc'], description: 'Close modal / Cancel action' },
    ],
  },
  {
    title: 'Navigation',
    shortcuts: [
      { keys: ['Tab'], description: 'Move to next element' },
      { keys: ['Shift', 'Tab'], description: 'Move to previous element' },
      { keys: ['Enter'], description: 'Activate button / link' },
      { keys: ['Space'], description: 'Toggle checkbox / Activate button' },
    ],
  },
  {
    title: 'Query Builder',
    shortcuts: [
      { keys: ['Ctrl', 'Enter'], description: 'Execute query' },
      { keys: ['Ctrl', 'Z'], description: 'Undo last change' },
      { keys: ['Ctrl', 'Shift', 'Z'], description: 'Redo' },
    ],
  },
  {
    title: 'Dashboard Builder',
    shortcuts: [
      { keys: ['Tab'], description: 'Select next chart' },
      { keys: ['Arrow Keys'], description: 'Move selected chart' },
      { keys: ['Shift', 'Arrow Keys'], description: 'Resize selected chart' },
      { keys: ['Delete'], description: 'Remove selected chart' },
      { keys: ['Ctrl', 'C'], description: 'Copy selected chart' },
      { keys: ['Ctrl', 'V'], description: 'Paste chart' },
      { keys: ['L'], description: 'Toggle layout lock' },
    ],
  },
  {
    title: 'Schema Diagram',
    shortcuts: [
      { keys: ['Tab'], description: 'Move to next table' },
      { keys: ['Arrow Keys'], description: 'Pan diagram' },
      { keys: ['+', '-'], description: 'Zoom in / out' },
      { keys: ['0'], description: 'Fit to view' },
      { keys: ['/'], description: 'Focus search' },
    ],
  },
];

function ShortcutKey({ keyName }: { keyName: string }): React.ReactElement {
  return (
    <Badge variant="outline" className="font-mono text-xs px-1.5 py-0.5">
      {keyName}
    </Badge>
  );
}

function ShortcutRow({ shortcut }: { shortcut: ShortcutItem }): React.ReactElement {
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-sm text-muted-foreground">{shortcut.description}</span>
      <div className="flex items-center gap-1">
        {shortcut.keys.map((key, index) => (
          <React.Fragment key={key}>
            <ShortcutKey keyName={key} />
            {index < shortcut.keys.length - 1 && (
              <span className="text-muted-foreground text-xs">+</span>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

interface KeyboardShortcutsDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function KeyboardShortcutsDialog({
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
}: KeyboardShortcutsDialogProps): React.ReactElement {
  const [internalOpen, setInternalOpen] = useState(false);

  // Use controlled or uncontrolled state
  const isOpen = controlledOpen ?? internalOpen;
  const setIsOpen = controlledOnOpenChange ?? setInternalOpen;

  // Listen for "?" key to open dialog
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      const target = event.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return;
      }

      if (event.key === '?' && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        setIsOpen(true);
      }
    },
    [setIsOpen]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="h-5 w-5" />
            Keyboard Shortcuts
          </DialogTitle>
          <DialogDescription>
            Quick reference for all available keyboard shortcuts
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh]">
          <div className="space-y-6 pr-4">
            {SHORTCUT_SECTIONS.map((section) => (
              <div key={section.title}>
                <h3 className="text-sm font-semibold mb-2">{section.title}</h3>
                <div className="divide-y">
                  {section.shortcuts.map((shortcut, index) => (
                    <ShortcutRow key={index} shortcut={shortcut} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        <div className="text-center text-xs text-muted-foreground pt-2 border-t">
          Press <ShortcutKey keyName="?" /> anywhere to show this dialog
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default KeyboardShortcutsDialog;
