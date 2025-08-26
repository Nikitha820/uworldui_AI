import React, { useState } from 'react';
import { format, parse, isBefore, startOfDay } from 'date-fns';
import { DayPicker } from 'react-day-picker';
import 'react-day-picker/dist/style.css';
import { Calendar } from '../icons';

type Props = {
  id: string;
  label: string;
  value?: string; // ISO yyyy-MM-dd
  onChange: (value: string) => void; // ISO yyyy-MM-dd
  disabledDates?: Date[]; // Array of dates to disable
  minDate?: Date; // Minimum selectable date
};

export default function DatePicker({ id, label, value, onChange, disabledDates = [], minDate }: Props) {
  const [open, setOpen] = useState(false);
  // Parse yyyy-MM-dd in LOCAL time to avoid timezone shift
  const selected = value ? parse(value, 'yyyy-MM-dd', new Date()) : undefined;

  // Function to check if a date should be disabled
  const isDateDisabled = (date: Date) => {
    // Check if date is before minimum date
    if (minDate && isBefore(date, startOfDay(minDate))) {
      return true;
    }
    
    // Check if date is in disabled dates array
    return disabledDates.some(disabledDate => 
      format(disabledDate, 'yyyy-MM-dd') === format(date, 'yyyy-MM-dd')
    );
  };

  return (
    <div className="space-y-2 relative">
      <label htmlFor={id} className="text-sm font-medium text-[rgb(var(--fg))]">{label}</label>
      <div className="relative">
        <input
          id={id}
          type="text"
          readOnly
          value={selected ? format(selected, 'MM/dd/yyyy') : ''}
          placeholder="MM/DD/YYYY"
          className="w-full px-4 py-2.5 rounded-premium bg-[rgb(var(--bg))] border border-[rgb(var(--border))]/30 text-[rgb(var(--fg))] placeholder:text-[rgb(var(--muted))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--primary))]/20 focus:border-[rgb(var(--primary))] transition-all shadow-premium-sm hover:shadow-premium-md"
          onClick={() => setOpen((v) => !v)}
        />
        <Calendar 
          className="absolute right-4 top-1/2 -translate-y-1/2 text-[rgb(var(--primary))] cursor-pointer" 
          size={18} 
          weight="duotone"
          onClick={() => setOpen((v) => !v)} 
        />
      </div>
      {open && (
        <div className="absolute z-20 mt-2 p-4 rounded-premium border border-[rgb(var(--border))]/30 bg-[rgb(var(--bg))] shadow-premium-lg animate-fade-in">
          <div className="bg-[rgb(var(--surface))]/50 p-3 rounded-premium border border-[rgb(var(--border))]/20 shadow-premium-sm">
            <DayPicker
              mode="single"
              selected={selected}
              onSelect={(d) => {
                if (d) {
                  const isoLocal = format(d, 'yyyy-MM-dd');
                  onChange(isoLocal);
                  setOpen(false);
                }
              }}
              disabled={isDateDisabled}
              className="custom-calendar"
            />
          </div>
        </div>
      )}
    </div>
  );
}

