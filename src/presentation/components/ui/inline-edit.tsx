import { Check, X, Pencil } from 'lucide-react';
import * as React from 'react';
import { useState } from 'react';

import { cn } from '@/shared/utils/index';

import { Button } from './button';
import { Input } from './input';
import { Textarea } from './textarea';

export interface InlineEditProps {
  value: string;
  onSave: (value: string) => void | Promise<void>;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  multiline?: boolean;
  disabled?: boolean;
  variant?: 'title' | 'subtitle' | 'default';
  maxLength?: number;
}

export function InlineEdit({
  value,
  onSave,
  placeholder = 'Click to edit',
  className,
  inputClassName,
  multiline = false,
  disabled = false,
  variant = 'default',
  maxLength,
}: InlineEditProps): React.ReactElement {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(value);
  const [isSaving, setIsSaving] = useState(false);
  const inputRef = React.useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  // Sync editValue when value prop changes
  React.useEffect(() => {
    if (!isEditing) {
      setEditValue(value);
    }
  }, [value, isEditing]);

  // Focus input when entering edit mode
  React.useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleStartEdit = (): void => {
    if (disabled) return;
    setEditValue(value);
    setIsEditing(true);
  };

  const handleSave = async (): Promise<void> => {
    if (editValue.trim() === value) {
      setIsEditing(false);
      return;
    }

    setIsSaving(true);
    try {
      await onSave(editValue.trim());
      setIsEditing(false);
    } catch (err) {
      console.error('Failed to save:', err);
      // Keep editing mode on error
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = (): void => {
    setEditValue(value);
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent): void => {
    if (e.key === 'Enter' && !multiline) {
      e.preventDefault();
      handleSave();
    } else if (e.key === 'Escape') {
      handleCancel();
    }
  };

  const displayClass = cn(
    'group inline-flex items-center gap-2 cursor-pointer hover:bg-muted/50 rounded-md px-2 py-1 -mx-2 -my-1 transition-colors',
    disabled && 'cursor-default hover:bg-transparent',
    className
  );

  const textClass = cn(
    variant === 'title' && 'text-3xl font-bold tracking-tight',
    variant === 'subtitle' && 'text-muted-foreground',
    variant === 'default' && 'text-sm'
  );

  const editInputClass = cn(
    variant === 'title' && 'text-3xl font-bold tracking-tight h-auto py-1',
    variant === 'subtitle' && 'text-muted-foreground',
    variant === 'default' && 'text-sm',
    inputClassName
  );

  if (isEditing) {
    return (
      <div className={cn('flex items-center gap-2', className)}>
        {multiline ? (
          <Textarea
            ref={inputRef as React.RefObject<HTMLTextAreaElement>}
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onKeyDown={handleKeyDown}
            className={cn('min-h-[60px] resize-none', editInputClass)}
            placeholder={placeholder}
            maxLength={maxLength}
            disabled={isSaving}
          />
        ) : (
          <Input
            ref={inputRef as React.RefObject<HTMLInputElement>}
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onKeyDown={handleKeyDown}
            className={editInputClass}
            placeholder={placeholder}
            maxLength={maxLength}
            disabled={isSaving}
          />
        )}
        <div className="flex items-center gap-1">
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8"
            onClick={handleSave}
            disabled={isSaving}
          >
            <Check className="h-4 w-4 text-green-600" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8"
            onClick={handleCancel}
            disabled={isSaving}
          >
            <X className="h-4 w-4 text-red-600" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      className={displayClass}
      onClick={handleStartEdit}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleStartEdit();
        }
      }}
    >
      <span className={textClass}>
        {value || <span className="text-muted-foreground italic">{placeholder}</span>}
      </span>
      {!disabled && (
        <Pencil className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
      )}
    </div>
  );
}
