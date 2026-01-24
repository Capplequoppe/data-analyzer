'use client';

import { format } from 'date-fns';
import { CalendarIcon, Clock } from 'lucide-react';
import * as React from 'react';
import { useState } from 'react';

import { Button } from '@/presentation/components/ui/button';
import { Calendar } from '@/presentation/components/ui/calendar';
import { Input } from '@/presentation/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/presentation/components/ui/popover';
import { cn } from '@/shared/utils/index';

export interface DatePickerProps {
  value: Date | null;
  onChange: (date: Date | null) => void;
  placeholder?: string;
  includeTime?: boolean;
  disabled?: boolean;
  className?: string;
}

/**
 * DatePicker Component
 *
 * A date picker with optional time selection.
 */
export function DatePicker({
  value,
  onChange,
  placeholder = 'Pick a date',
  includeTime = false,
  disabled = false,
  className,
}: DatePickerProps): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const [time, setTime] = useState<string>(value ? format(value, 'HH:mm') : '00:00');

  const handleDateSelect = (date: Date | undefined): void => {
    if (!date) {
      onChange(null);
      return;
    }

    if (includeTime) {
      const [hours, minutes] = time.split(':').map(Number);
      date.setHours(hours, minutes, 0, 0);
    }

    onChange(date);
    if (!includeTime) {
      setIsOpen(false);
    }
  };

  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const newTime = e.target.value;
    setTime(newTime);

    if (value) {
      const [hours, minutes] = newTime.split(':').map(Number);
      const newDate = new Date(value);
      newDate.setHours(hours, minutes, 0, 0);
      onChange(newDate);
    }
  };

  const displayValue = value
    ? includeTime
      ? format(value, 'PPP HH:mm')
      : format(value, 'PPP')
    : null;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          disabled={disabled}
          className={cn(
            'w-full justify-start text-left font-normal',
            !value && 'text-muted-foreground',
            className
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {displayValue ?? <span>{placeholder}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={value ?? undefined}
          onSelect={handleDateSelect}
          initialFocus
        />
        {includeTime && (
          <div className="border-t px-4 py-3">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <Input type="time" value={time} onChange={handleTimeChange} className="w-full" />
            </div>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

export interface DateRangePickerProps {
  fromValue: Date | null;
  toValue: Date | null;
  onFromChange: (date: Date | null) => void;
  onToChange: (date: Date | null) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * DateRangePicker Component
 *
 * A picker for selecting a date range (from-to).
 */
export function DateRangePicker({
  fromValue,
  toValue,
  onFromChange,
  onToChange,
  placeholder = 'Pick a date range',
  disabled = false,
  className,
}: DateRangePickerProps): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);

  const handleRangeSelect = (range: { from?: Date; to?: Date } | undefined): void => {
    if (!range) {
      onFromChange(null);
      onToChange(null);
      return;
    }

    if (range.from) {
      onFromChange(range.from);
    }
    if (range.to) {
      onToChange(range.to);
      setIsOpen(false);
    }
  };

  const displayValue =
    fromValue && toValue
      ? `${format(fromValue, 'PP')} - ${format(toValue, 'PP')}`
      : fromValue
        ? `${format(fromValue, 'PP')} - ...`
        : null;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          disabled={disabled}
          className={cn(
            'w-full justify-start text-left font-normal',
            !fromValue && 'text-muted-foreground',
            className
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {displayValue ?? <span>{placeholder}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="range"
          selected={
            fromValue || toValue
              ? { from: fromValue ?? undefined, to: toValue ?? undefined }
              : undefined
          }
          onSelect={handleRangeSelect}
          numberOfMonths={2}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  );
}

/**
 * Relative date presets for quick selection
 */
export interface RelativeDatePreset {
  label: string;
  getValue: () => Date;
}

export const RELATIVE_DATE_PRESETS: RelativeDatePreset[] = [
  { label: 'Today', getValue: () => new Date() },
  {
    label: 'Yesterday',
    getValue: () => {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      return d;
    },
  },
  {
    label: 'Last 7 days',
    getValue: () => {
      const d = new Date();
      d.setDate(d.getDate() - 7);
      return d;
    },
  },
  {
    label: 'Last 30 days',
    getValue: () => {
      const d = new Date();
      d.setDate(d.getDate() - 30);
      return d;
    },
  },
  {
    label: 'Last 90 days',
    getValue: () => {
      const d = new Date();
      d.setDate(d.getDate() - 90);
      return d;
    },
  },
  {
    label: 'This month',
    getValue: () => {
      const d = new Date();
      d.setDate(1);
      return d;
    },
  },
  {
    label: 'Last month',
    getValue: () => {
      const d = new Date();
      d.setMonth(d.getMonth() - 1, 1);
      return d;
    },
  },
  {
    label: 'This year',
    getValue: () => {
      const d = new Date();
      d.setMonth(0, 1);
      return d;
    },
  },
];
