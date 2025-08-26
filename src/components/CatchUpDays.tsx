import React, { useState, useEffect } from 'react';
import { ChevronDown, X } from '../icons';

type FrequencyOption = 'Every' | 'Every Other' | 'Every 3rd' | 'Every 4th';
type DayOption = 'Sunday' | 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';

interface CatchUpDaysProps {
  frequency?: string;
  dayType?: string[];
  onFrequencyChange?: (frequency: string) => void;
  onDayTypeChange?: (dayType: string[]) => void;
}

export default function CatchUpDays({ 
  frequency: externalFrequency, 
  dayType: externalDayType, 
  onFrequencyChange, 
  onDayTypeChange 
}: CatchUpDaysProps) {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [frequency, setFrequency] = useState<FrequencyOption | undefined>(externalFrequency as FrequencyOption);
  const [day, setDay] = useState<DayOption | undefined>(externalDayType?.[0] as DayOption);
  const [openMenu, setOpenMenu] = useState<'freq' | 'day' | null>(null);

  // Update internal state when external props change
  useEffect(() => {
    if (externalFrequency) {
      setFrequency(externalFrequency as FrequencyOption);
    }
    if (externalDayType && externalDayType.length > 0) {
      setDay(externalDayType[0] as DayOption);
    }
  }, [externalFrequency, externalDayType]);

  // Notify parent when internal state changes
  const handleFrequencyChange = (newFrequency: FrequencyOption) => {
    setFrequency(newFrequency);
    setOpenMenu(null);
    if (onFrequencyChange) {
      onFrequencyChange(newFrequency);
    }
  };

  const handleDayChange = (newDay: DayOption) => {
    setDay(newDay);
    setOpenMenu(null);
    if (onDayTypeChange) {
      onDayTypeChange([newDay]);
    }
  };

  const freqOptions: FrequencyOption[] = ['Every', 'Every Other', 'Every 3rd', 'Every 4th'];
  const dayOptions: DayOption[] = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  return (
    <div className="ml-8">
      {!isOpen ? (
        <button
          type="button"
          className="text-brand-primary hover:opacity-90 text-sm"
          onClick={() => setIsOpen(true)}
        >
          Add Catch-up Day
        </button>
      ) : (
        <div className="flex items-start gap-4 relative">
          <div>
            <button
              type="button"
              className={`w-40 h-11 px-4 text-left rounded-lg border border-slate-300 dark:border-slate-700 bg-[rgb(var(--input))] relative ${!frequency ? 'text-slate-400' : 'text-[rgb(var(--fg))]'}`}
              onClick={() => setOpenMenu(openMenu === 'freq' ? null : 'freq')}
            >
              {frequency ?? 'Frequency'}
              <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" />
            </button>
            {openMenu === 'freq' && (
              <div className="absolute z-20 mt-1 w-40 rounded-lg border border-slate-200 dark:border-slate-800 bg-[rgb(var(--card))] shadow">
                {freqOptions.map((opt) => (
                  <button
                    key={opt}
                    className={`w-full text-left px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 ${opt === frequency ? 'text-[rgb(var(--primary))]' : ''}`}
                    onClick={() => handleFrequencyChange(opt)}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <button
              type="button"
              className={`w-44 h-11 px-4 text-left rounded-lg border border-slate-300 dark:border-slate-700 bg-[rgb(var(--input))] relative ${!day ? 'text-slate-400' : 'text-[rgb(var(--fg))]'}`}
              onClick={() => setOpenMenu(openMenu === 'day' ? null : 'day')}
            >
              {day ?? 'Weekday'}
              <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" />
            </button>
            {openMenu === 'day' && (
              <div className="absolute z-20 mt-1 w-44 rounded-lg border border-slate-200 dark:border-slate-800 bg-[rgb(var(--card))] shadow">
                {dayOptions.map((opt) => (
                  <button
                    key={opt}
                    className={`w-full text-left px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 ${opt === day ? 'text-[rgb(var(--primary))]' : ''}`}
                    onClick={() => handleDayChange(opt)}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            aria-label="clear"
            className="mt-2.5 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            onClick={() => { setFrequency(undefined); setDay(undefined); setIsOpen(false); setOpenMenu(null); }}
          >
            <X size={18} />
          </button>
        </div>
      )}
    </div>
  );
}


