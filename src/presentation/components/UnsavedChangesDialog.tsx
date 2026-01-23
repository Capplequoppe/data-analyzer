/**
 * Unsaved Changes Dialog
 *
 * Modal dialog shown when user tries to navigate away with unsaved changes.
 * Provides options to save, leave without saving, or cancel.
 */

import { AlertTriangle } from 'lucide-react';

import { Button } from '@presentation/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@presentation/components/ui/dialog';

interface UnsavedChangesDialogProps {
  /** Whether the dialog is open */
  open: boolean;
  /** Callback when user wants to save and leave */
  onSaveAndLeave: () => void;
  /** Callback when user wants to leave without saving */
  onLeave: () => void;
  /** Callback when user wants to stay */
  onStay: () => void;
  /** Whether a save is in progress */
  isSaving?: boolean;
}

/**
 * Dialog shown when navigating away with unsaved changes
 */
export function UnsavedChangesDialog({
  open,
  onSaveAndLeave,
  onLeave,
  onStay,
  isSaving = false,
}: UnsavedChangesDialogProps): JSX.Element {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onStay()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            Unsaved Changes
          </DialogTitle>
          <DialogDescription>
            You have unsaved changes that will be lost if you leave this page. What would you like
            to do?
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-col gap-2 sm:flex-row">
          <Button variant="outline" onClick={onStay} disabled={isSaving}>
            Stay on Page
          </Button>
          <Button variant="ghost" onClick={onLeave} disabled={isSaving}>
            Leave Without Saving
          </Button>
          <Button onClick={onSaveAndLeave} disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save and Leave'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
