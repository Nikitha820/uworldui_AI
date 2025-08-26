import React, { useState, useEffect } from 'react';
import { Calendar, ChevronDown, ChevronLeft, ChevronUp, HelpCircle,  Plus, X } from '../icons';
import DatePicker from './DatePicker';
import CatchUpDays from './CatchUpDays';
import { savePlannerConfig } from '../utils/plan';
import { createMaxFlexSchedule } from '../api/actions';
import { format, parse, subMonths, addMonths, startOfMonth, isSameMonth } from 'date-fns';

interface MaxFlexSetupProps {
  onNavigate: (screen: string) => void;
  selectedPlan?: {
    id: string;
    planName: string;
    planDescription: string;
    hoursNeeded: number;
  };
}

const MaxFlexSetup: React.FC<MaxFlexSetupProps> = ({ onNavigate, selectedPlan }) => {
  const [startDateIso, setStartDateIso] = useState<string | undefined>(undefined);
  const [endDateIso, setEndDateIso] = useState<string | undefined>(undefined);
  const [unavailableDates, setUnavailableDates] = useState<string[]>([]);
  const [minutesPerQuestion, setMinutesPerQuestion] = useState<number>(3);
  const [flashcardsPerMinute, setFlashcardsPerMinute] = useState<number>(1);
  const [videoPlaybackSpeed, setVideoPlaybackSpeed] = useState<number>(1.25);
  const [catchUpFrequency, setCatchUpFrequency] = useState<string>('Every');
  const [catchUpDayType, setCatchUpDayType] = useState<string[]>(["Sunday", "Tuesday", "Thursday"]);
  const [isCreatingSchedule, setIsCreatingSchedule] = useState(false);
  const [showMarkOffCalendar, setShowMarkOffCalendar] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  // Debug logging for selectedPlan prop
  useEffect(() => {
    console.log('MaxFlexSetup mounted/updated with selectedPlan:', selectedPlan);
    if (selectedPlan) {
      console.log('Plan details:', {
        id: selectedPlan.id,
        name: selectedPlan.planName,
        description: selectedPlan.planDescription,
        hoursNeeded: selectedPlan.hoursNeeded
      });
    }
  }, [selectedPlan]);

  return (
    <div className="p-6 max-w-4xl mx-auto text-[rgb(var(--fg))]">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-2">
          <Calendar className="text-brand-primary" size={20} />
          <h1 className="text-xl font-heading">Study Planner</h1>
        </div>
        <div className="text-sm text-slate-500">Keep Needed to Complete Plan</div>
      </div>

      <div className="card p-8">
        <h2 className="text-xl font-heading mb-8 text-center">Getting Started</h2>

        {/* Step 1: Choose dates */}
        <div className="mb-8">
          <div className="flex items-center space-x-2 mb-4">
            <div className="w-6 h-6 rounded-full bg-brand-primary text-white text-sm flex items-center justify-center">1</div>
            <h3 className="font-heading">Choose your start and end dates</h3>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 ml-8">
            Based on your selections, we'll create a flexible study schedule that adapts to your availability.
          </p>
          <div className="ml-8 grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl">
            <DatePicker 
              id="startDate-max" 
              label="Start Date" 
              value={startDateIso} 
              onChange={setStartDateIso}
              minDate={new Date()} // Disable dates before today
            />
            <DatePicker 
              id="endDate-max" 
              label="End Date" 
              value={endDateIso} 
              onChange={setEndDateIso}
              minDate={new Date()} // Disable dates before today
            />
          </div>
        </div>

        {/* Step 2: Set study pace */}
        <div className="mb-8">
          <div className="flex items-center space-x-2 mb-4">
            <div className="w-6 h-6 rounded-full bg-brand-primary text-white text-sm flex items-center justify-center">2</div>
            <h3 className="font-heading">Set your study pace</h3>
          </div>
          <div className="ml-8 grid grid-cols-1 gap-4 max-w-md">
            <div className="flex items-center gap-4">
              <div className="relative">
                <input
                  type="text"
                  readOnly
                  value={String(minutesPerQuestion)}
                  className="w-24 px-4 py-3 rounded-lg bg-[rgb(var(--surface))] border border-slate-300 dark:border-slate-700 text-[rgb(var(--fg))] focus:outline-none"
                />
                <div className="absolute right-1 top-1/2 -translate-y-1/2 flex flex-col">
                  <button aria-label="inc" className="h-5 w-6 flex items-center justify-center rounded hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setMinutesPerQuestion((v) => Math.min(60, v + 1))}>
                    <ChevronUp size={14} />
                  </button>
                  <button aria-label="dec" className="h-5 w-6 flex items-center justify-center rounded hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setMinutesPerQuestion((v) => Math.max(1, v - 1))}>
                    <ChevronDown size={14} />
                  </button>
                </div>
              </div>
              <span className="text-sm">Minutes per question</span>
              <HelpCircle size={16} className="text-slate-400" />
            </div>

            <div className="flex items-center gap-4">
              <div className="relative">
                <input
                  type="text"
                  readOnly
                  value={String(flashcardsPerMinute)}
                  className="w-24 px-4 py-3 rounded-lg bg-[rgb(var(--surface))] border border-slate-300 dark:border-slate-700 text-[rgb(var(--fg))] focus:outline-none"
                />
                <div className="absolute right-1 top-1/2 -translate-y-1/2 flex flex-col">
                  <button aria-label="inc" className="h-5 w-6 flex items-center justify-center rounded hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setFlashcardsPerMinute((v) => Math.min(60, v + 1))}>
                    <ChevronUp size={14} />
                  </button>
                  <button aria-label="dec" className="h-5 w-6 flex items-center justify-center rounded hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setFlashcardsPerMinute((v) => Math.max(1, v - 1))}>
                    <ChevronDown size={14} />
                  </button>
                </div>
              </div>
              <span className="text-sm">Flashcards per Minute</span>
            </div>

            <div className="flex items-center gap-4">
              <div className="relative">
                <input
                  type="text"
                  readOnly
                  value={`${videoPlaybackSpeed}x`}
                  className="w-24 px-4 py-3 rounded-lg bg-[rgb(var(--surface))] border border-slate-300 dark:border-slate-700 text-[rgb(var(--fg))] focus:outline-none"
                />
                <div className="absolute right-1 top-1/2 -translate-y-1/2 flex flex-col">
                  <button aria-label="inc" className="h-5 w-6 flex items-center justify-center rounded hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setVideoPlaybackSpeed((v) => Math.min(3, Math.round((v + 0.25) * 100) / 100))}>
                    <ChevronUp size={14} />
                  </button>
                  <button aria-label="dec" className="h-5 w-6 flex items-center justify-center rounded hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setVideoPlaybackSpeed((v) => Math.max(0.5, Math.round((v - 0.25) * 100) / 100))}>
                    <ChevronDown size={14} />
                  </button>
                </div>
              </div>
              <span className="text-sm">Video playback speed</span>
            </div>

            <button
              type="button"
              onClick={() => { setMinutesPerQuestion(3); setFlashcardsPerMinute(1); setVideoPlaybackSpeed(1.25); }}
              className="text-brand-primary hover:opacity-90 text-sm mt-2 w-fit"
            >
              Reset to Default
            </button>
          </div>
        </div>

        {/* Step 3: Unavailable days */}
        <div className="mb-8">
          <div className="flex items-center space-x-2 mb-4">
            <div className="w-6 h-6 rounded-full bg-brand-primary text-white text-sm flex items-center justify-center">5</div>
            <h3 className="font-heading">Mark off days not available to study</h3>
          </div>
          <div className="ml-8">
            <div className="space-y-4">
              {/* Selected dates display */}
              {unavailableDates.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {unavailableDates.map((date) => (
                    <div
                      key={date}
                      className="flex items-center space-x-2 px-3 py-2 bg-red-100 dark:bg-red-900/20 text-red-800 dark:text-red-200 rounded-lg"
                    >
                      <span className="text-sm">{format(parse(date, 'yyyy-MM-dd', new Date()), 'MMM dd, yyyy')}</span>
                      <button
                        onClick={() => setUnavailableDates(prev => prev.filter(d => d !== date))}
                        className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-200"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              
              {/* Calendar for selecting dates */}
              <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-4 bg-white dark:bg-slate-800">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-medium text-slate-900 dark:text-slate-100">Select dates to mark off</h4>
                  <button
                    onClick={() => setShowMarkOffCalendar(prev => !prev)}
                    className="flex items-center space-x-2 px-3 py-2 bg-brand-primary text-white rounded-lg hover:opacity-90 transition-opacity"
                  >
                    <Plus size={16} />
                    <span className="text-sm">Add dates</span>
                  </button>
                </div>
                
                {showMarkOffCalendar && (
                  <div className="mt-4">
                    <div className="flex items-center justify-between mb-4">
                      <button
                        onClick={() => setCurrentMonth(prev => subMonths(prev, 1))}
                        className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <h5 className="text-lg font-medium text-slate-900 dark:text-slate-100">
                        {format(currentMonth, 'MMMM yyyy')}
                      </h5>
                      <button
                        onClick={() => setCurrentMonth(prev => addMonths(prev, 1))}
                        className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                      >
                        <ChevronLeft size={16} className="rotate-180" />
                      </button>
                    </div>
                    
                    {/* Day headers */}
                    <div className="grid grid-cols-7 gap-1 mb-2">
                      {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
                        <div key={day} className="text-center text-sm font-medium text-slate-600 dark:text-slate-400 py-2">
                          {day}
                        </div>
                      ))}
                    </div>
                    
                    {/* Calendar grid */}
                    <div className="grid grid-cols-7 gap-1">
                      {(() => {
                        const monthStart = startOfMonth(currentMonth);
                        const startDate = new Date(monthStart);
                        startDate.setDate(startDate.getDate() - monthStart.getDay());
                        
                        const days = [];
                        for (let i = 0; i < 42; i++) {
                          const date = new Date(startDate);
                          date.setDate(startDate.getDate() + i);
                          
                          const isCurrentMonth = isSameMonth(date, currentMonth);
                          const isSelected = unavailableDates.includes(format(date, 'yyyy-MM-dd'));
                          const isDisabled = date < new Date() || !isCurrentMonth;
                          
                          days.push(
                            <button
                              key={i}
                              onClick={() => {
                                if (isDisabled) return;
                                
                                const dateStr = format(date, 'yyyy-MM-dd');
                                if (isSelected) {
                                  setUnavailableDates(prev => prev.filter(d => d !== dateStr));
                                } else {
                                  setUnavailableDates(prev => [...prev, dateStr]);
                                }
                              }}
                              disabled={isDisabled}
                              className={`
                                w-10 h-10 text-sm rounded-lg transition-colors flex items-center justify-center
                                ${isDisabled 
                                  ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed' 
                                  : isSelected
                                    ? 'bg-red-500 text-white hover:bg-red-600'
                                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                                }
                                ${!isCurrentMonth ? 'opacity-30' : ''}
                              `}
                            >
                              {date.getDate()}
                            </button>
                          );
                        }
                        return days;
                      })()}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Step 4: Catch-up days */}
        <div className="mb-8">
          <div className="flex items-center space-x-2 mb-4">
            <div className="w-6 h-6 rounded-full bg-brand-primary text-white text-sm flex items-center justify-center">4</div>
            <h3 className="font-heading">Add catch-up days</h3>
          </div>
          <CatchUpDays 
            frequency={catchUpFrequency}
            dayType={catchUpDayType}
            onFrequencyChange={setCatchUpFrequency}
            onDayTypeChange={setCatchUpDayType}
          />
        </div>

        {/* Action Buttons */}
        <div className="flex justify-between items-center pt-8 border-t border-slate-200 dark:border-slate-800">
          <button
            onClick={() => onNavigate('study-planner')}
            className="px-6 py-2 text-slate-600 hover:text-slate-700 dark:text-slate-300 dark:hover:text-slate-200"
          >
            Cancel
          </button>
          <button
            className={`px-6 py-2 rounded-lg font-medium transition-colors ${
              startDateIso && endDateIso && !isCreatingSchedule
                ? 'btn-primary text-white hover:opacity-90'
                : 'bg-slate-300 text-slate-600 cursor-not-allowed opacity-50'
            }`}
            disabled={!startDateIso || !endDateIso || isCreatingSchedule}
            onClick={async () => {
              if (!startDateIso || !endDateIso || !selectedPlan) return;
              
              setIsCreatingSchedule(true);
              try {
                // Create max flex schedule
                const maxFlexScheduleData = {
                  planId: selectedPlan.id,
                  startDate: startDateIso,
                  endDate: endDateIso,
                  minutesPerQuestion,
                  flashcardsPerMinute,
                  videoPlaybackSpeed,
                  markOffDays: JSON.stringify(unavailableDates),
                  catchUpFrequency,
                  catchUpDayType: JSON.stringify(catchUpDayType)
                };

                console.log('Creating max flex schedule with data:', maxFlexScheduleData);
                const response = await createMaxFlexSchedule(maxFlexScheduleData);
                console.log('Max flex schedule created:', response);

                // Save planner config for local storage
                const studyDays = { sun: false, mon: true, tue: true, wed: true, thu: true, fri: true, sat: false };
                savePlannerConfig({
                  startDateIso,
                  endDateIso,
                  studyDays,
                  unavailableDates,
                  subjects: [],
                });

                // Store the created schedule ID in localStorage for CalendarView to use
                if (response.id) {
                  localStorage.setItem('currentScheduleId', response.id);
                }

                // Navigate to calendar view
                onNavigate('max-flex-calendar');
              } catch (error) {
                console.error('Failed to create max flex schedule:', error);
                alert('Failed to create max flex schedule. Please try again.');
              } finally {
                setIsCreatingSchedule(false);
              }
            }}
          >
            {isCreatingSchedule ? 'Creating Schedule...' : 'Continue →'}
          </button>
        </div>
      </div>

      <footer className="mt-8 text-center text-xs text-slate-500">
        Copyright © EnsarEdu. All rights reserved.
      </footer>
    </div>
  );
};

export default MaxFlexSetup;
 