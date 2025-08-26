import React, { useState, useEffect, useCallback } from 'react';
import { Calendar, HelpCircle, ChevronUp, ChevronDown, Info, X, Plus, ChevronLeft } from '../icons';
import { format, parse, startOfMonth, isSameMonth, addMonths, subMonths } from 'date-fns';
import DatePicker from './DatePicker';
import CatchUpDays from './CatchUpDays';
import { savePlannerConfig, loadPlannerConfig } from '../utils/plan';
import { calculateSelectStudyFeasibility, fetchSubjects, SubjectDto, StudyScheduleCalculationResponse, createSelectStudySchedule } from '../api/actions';

interface SelectStudySetupProps {
  onNavigate: (screen: string) => void;
  selectedPlan?: {
    id: string;
    planName: string;
    planDescription: string;
    hoursNeeded: number;
  };
}

const SelectStudySetup: React.FC<SelectStudySetupProps> = ({ onNavigate, selectedPlan }) => {
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  
  const [studyDays, setStudyDays] = useState({
    sun: false,
    mon: true,
    tue: true,
    wed: true,
    thu: true,
    fri: true,
    sat: false
  });
  const [studyDayHours, setStudyDayHours] = useState({
    sun: 8,
    mon: 8,
    tue: 8,
    wed: 8,
    thu: 8,
    fri: 8,
    sat: 8
  });
  const [startDateIso, setStartDateIso] = useState<string | undefined>(undefined);
  const [endDateIso, setEndDateIso] = useState<string | undefined>(undefined);
  const [unavailableDates, setUnavailableDates] = useState<string[]>([]);
  const [minutesPerQuestion, setMinutesPerQuestion] = useState<number>(3);
  const [flashcardsPerMinute, setFlashcardsPerMinute] = useState<number>(1);
  const [videoPlaybackSpeed, setVideoPlaybackSpeed] = useState<number>(1.25);
  const [feasibilityData, setFeasibilityData] = useState<StudyScheduleCalculationResponse | null>(null);
  const [catchUpFrequency, setCatchUpFrequency] = useState<string>('Every');
  const [catchUpDayType, setCatchUpDayType] = useState<string[]>(["Sunday", "Tuesday", "Thursday"]);
  const [isCreatingSchedule, setIsCreatingSchedule] = useState(false);
  const [showMarkOffCalendar, setShowMarkOffCalendar] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  // Debug logging for selectedPlan prop
  useEffect(() => {
    console.log('SelectStudySetup mounted/updated with selectedPlan:', selectedPlan);
    if (selectedPlan) {
      console.log('Plan details:', {
        id: selectedPlan.id,
        name: selectedPlan.planName,
        description: selectedPlan.planDescription,
        hoursNeeded: selectedPlan.hoursNeeded
      });
    }
  }, [selectedPlan]);

  // Load subjects on mount
  useEffect(() => {
    const loadSubjects = async () => {
      try {
        const fetchedSubjects = await fetchSubjects();
        setSubjects(fetchedSubjects);
        // Select all subjects by default
        setSelectedSubjectIds(fetchedSubjects.map(subject => subject.id));
      } catch (error) {
        console.error('Failed to load subjects:', error);
      }
    };
    loadSubjects();
  }, []);

  // Calculate feasibility whenever relevant inputs change
  const calculateFeasibility = useCallback(async () => {
    if (!selectedPlan) {
      console.log('No plan selected, cannot calculate feasibility');
      return;
    }
    
    if (!startDateIso || !endDateIso || selectedSubjectIds.length === 0) {
      console.log('Missing required data for feasibility calculation:', {
        startDateIso,
        endDateIso,
        selectedPlan: !!selectedPlan,
        selectedSubjectIds: selectedSubjectIds.length
      });
      return;
    }

    try {
      console.log('Calculating select study feasibility with:', {
        planId: selectedPlan.id,
        subjectIds: selectedSubjectIds,
        startDate: startDateIso,
        endDate: endDateIso
      });
      
      // Convert study days to the format expected by the API
      const studyDaysFormatted: { [key: string]: number } = {};
      Object.entries(studyDays).forEach(([day, checked]) => {
        if (checked) {
          const dayMap: { [key: string]: string } = {
            sun: 'Sun', mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat'
          };
          studyDaysFormatted[dayMap[day]] = studyDayHours[day as keyof typeof studyDayHours];
        }
      });

      const request = {
        planId: selectedPlan.id,
        subjectIds: selectedSubjectIds,
        startDate: startDateIso,
        endDate: endDateIso,
        minutesPerQuestion,
        flashcardsPerMinute,
        videoPlaybackSpeed,
        studyDays: JSON.stringify(studyDaysFormatted),
        markOffDays: JSON.stringify(unavailableDates),
        catchUpFrequency,
        catchUpDayType: JSON.stringify(catchUpDayType)
      };

      console.log('Calculating select study feasibility with:', request);
      const response = await calculateSelectStudyFeasibility(request);
      setFeasibilityData(response);
      console.log('Feasibility response:', response);
    } catch (error) {
      console.error('Failed to calculate feasibility:', error);
    }
  }, [selectedPlan, startDateIso, endDateIso, selectedSubjectIds, studyDays, studyDayHours, minutesPerQuestion, flashcardsPerMinute, videoPlaybackSpeed, unavailableDates, catchUpFrequency, catchUpDayType]);

  // Trigger feasibility calculation when inputs change
  useEffect(() => {
    calculateFeasibility();
  }, [calculateFeasibility]);

  // Save planner config whenever unavailable dates change
  useEffect(() => {
    if (startDateIso && endDateIso) {
      const currentConfig = loadPlannerConfig();
      const updatedConfig = {
        ...currentConfig,
        startDateIso,
        endDateIso,
        studyDays,
        unavailableDates,
        subjects: subjects.filter(subject => selectedSubjectIds.includes(subject.id)).map(subject => subject.name)
      };
      savePlannerConfig(updatedConfig);
      console.log('Saved planner config with unavailable dates:', updatedConfig);
    }
  }, [startDateIso, endDateIso, studyDays, unavailableDates, selectedSubjectIds, subjects]);



  const handleStudyDayToggle = (day: string, checked: boolean) => {
    setStudyDays(prev => ({ ...prev, [day]: checked }));
  };

  return (
    <div className="p-6 max-w-4xl mx-auto text-[rgb(var(--fg))]">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-2">
          <Calendar className="text-brand-primary" size={20} />
          <h1 className="text-xl font-heading">Study Planner</h1>
        </div>
        <div className="text-sm text-slate-500">Keep Needed to Complete Plan</div>
      </div>

      {/* Progress Bar Section */}
      <div className="card p-6 mb-6">
        <div className="flex items-center space-x-2 mb-3">
          <h3 className="font-heading">Time Needed to Complete Plan</h3>
          <Info size={16} className="text-blue-500" />
        </div>
        
        {feasibilityData ? (
          <>
            <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-3 mb-2">
              <div 
                className={`h-3 rounded-full transition-all duration-300 ${
                  feasibilityData.completionPercentage >= 100 
                    ? 'bg-green-500' 
                    : 'bg-red-500'
                }`}
                style={{ width: `${Math.min(feasibilityData.completionPercentage, 100)}%` }}
              ></div>
            </div>
            
            <div className="text-sm text-slate-600 dark:text-slate-400 mb-3">
              {feasibilityData.message || `${feasibilityData.completionPercentage}% complete`}
              {feasibilityData.completionPercentage && feasibilityData.completionPercentage >= 100 && (
                <span className="ml-2 text-green-600 font-medium">✓ Plan is feasible!</span>
              )}
            </div>
            
            {feasibilityData.recommendations && feasibilityData.recommendations.length > 0 && (
              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                {/* <div className="text-sm font-medium text-blue-800 dark:text-blue-200 mb-2">Recommendations:</div>
                <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
                  {feasibilityData.recommendations.map((rec: string, index: number) => (
                    <li key={index} className="flex items-start space-x-2">
                      <span className="text-blue-500">•</span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul> */}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-3 mb-2">
              <div className="bg-slate-300 dark:bg-slate-600 h-3 rounded-full"></div>
            </div>
            
            <div className="text-sm text-slate-600 dark:text-slate-400 mb-3">
              {startDateIso && endDateIso && selectedSubjectIds.length > 0 
                ? 'Calculating feasibility...' 
                : 'Select dates and subjects to calculate feasibility'
              }
            </div>
          </>
        )}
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
            Based on your selections, we'll evenly distribute tasks across your plan.
          </p>
          <div className="ml-8 grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl">
            <DatePicker 
              id="startDate-select" 
              label="Start Date" 
              value={startDateIso} 
              onChange={setStartDateIso}
              minDate={new Date()} // Disable dates before today
            />
            <DatePicker 
              id="endDate-select" 
              label="End Date" 
              value={endDateIso} 
              onChange={setEndDateIso}
              minDate={new Date()} // Disable dates before today
            />
          </div>
        </div>

        {/* Step 2: Select subjects */}
        {/* <div className="mb-8">
          <div className="flex items-center space-x-2 mb-4">
            <div className="w-6 h-6 rounded-full bg-brand-primary text-white text-sm flex items-center justify-center">2</div>
            <h3 className="font-heading">Select and arrange subjects to include in your study plan</h3>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 ml-8">
            Select the subjects you'd like to include in your study plan. Also, choose the order of your
            preferences - we'll prioritize the topics at the top of the list.
          </p>
         
          <div className="ml-8 space-y-2">
            <div className="text-sm font-medium mb-2">All Subjects</div>
            {subjects.map((subject) => (
              <label key={subject.id} className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={selectedSubjectIds.includes(subject.id)}
                  onChange={() => handleSubjectToggle(subject.id)}
                  className="rounded accent-brand-primary"
                />
                <span className="text-sm">{subject.name}</span>
              </label>
            ))}
          </div>
        </div> */}

        {/* Step 3: Study pace */}
        <div className="mb-8">
          <div className="flex items-center space-x-2 mb-4">
            <div className="w-6 h-6 rounded-full bg-brand-primary text-white text-sm flex items-center justify-center">3</div>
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

        {/* Step 4: Study days */}
        <div className="mb-8">
          <div className="flex items-center space-x-2 mb-4">
            <div className="w-6 h-6 rounded-full bg-brand-primary text-white text-sm flex items-center justify-center">4</div>
            <h3 className="font-heading">Select your study days and how many hours to dedicate to your plan</h3>
          </div>
         
          <div className="ml-8">
            <div className="grid grid-cols-7 gap-4 mb-4">
              {Object.entries(studyDays).map(([day, checked]) => {
                const dayLabels: { [key: string]: string } = {
                  sun: 'Sun',
                  mon: 'Mon',
                  tue: 'Tue',
                  wed: 'Wed',
                  thu: 'Thu',
                  fri: 'Fri',
                  sat: 'Sat'
                };
               
                return (
                  <div key={day} className="text-center">
                    <label className="flex flex-col items-center space-y-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => handleStudyDayToggle(day, e.target.checked)}
                        className="rounded accent-brand-primary"
                      />
                      <span className="text-sm">{dayLabels[day]}</span>
                      <input
                        type="number"
                        placeholder="hrs"
                        value={studyDayHours[day as keyof typeof studyDayHours]}
                        onChange={(e) => {
                          const hours = parseInt(e.target.value) || 0;
                          setStudyDayHours(prev => ({ ...prev, [day]: hours }));
                        }}
                        className="w-12 px-1 py-1 text-xs rounded text-center bg-[rgb(var(--surface))] border border-slate-300 dark:border-slate-700 text-[rgb(var(--fg))] placeholder:text-slate-400"
                        disabled={!checked}
                      />
                    </label>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Step 5: Unavailable days */}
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

        {/* Step 6: Catch-up days */}
        <div className="mb-8">
          <div className="flex items-center space-x-2 mb-4">
            <div className="w-6 h-6 rounded-full bg-brand-primary text-white text-sm flex items-center justify-center">6</div>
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
              feasibilityData?.completionPercentage && feasibilityData.completionPercentage >= 100 && !isCreatingSchedule
                ? 'btn-primary text-white hover:opacity-90'
                : 'bg-slate-300 text-slate-600 cursor-not-allowed opacity-50'
            }`}
            disabled={!feasibilityData || !feasibilityData.completionPercentage || feasibilityData.completionPercentage < 100 || isCreatingSchedule}
            onClick={async () => {
              if (!startDateIso || !endDateIso || !selectedPlan || !feasibilityData) return;
              
              setIsCreatingSchedule(true);
              try {
                // Prepare study days data
                const studyDaysFormatted: { [key: string]: number } = {};
                Object.entries(studyDays).forEach(([day, checked]) => {
                  if (checked) {
                    const dayMap: { [key: string]: string } = {
                      sun: 'Sun', mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat'
                    };
                    studyDaysFormatted[dayMap[day]] = studyDayHours[day as keyof typeof studyDayHours];
                  }
                });

                // Get selected subject names
                const selectedSubjects = subjects
                  .filter(subject => selectedSubjectIds.includes(subject.id))
                  .map(subject => subject.name);

                // Create select study schedule
                const selectStudyScheduleData = {
                  planId: selectedPlan.id,
                  planName: selectedPlan.planName,
                  totalHours: selectedPlan.hoursNeeded,
                  subjectIds: selectedSubjectIds,
                  subjectNames: selectedSubjects,
                  startDate: startDateIso,
                  endDate: endDateIso,
                  minutesPerQuestion,
                  flashcardsPerMinute,
                  videoPlaybackSpeed,
                  studyDays: JSON.stringify(studyDaysFormatted),
                  markOffDays: JSON.stringify(unavailableDates),
                  catchUpFrequency,
                  catchUpDayType: JSON.stringify(catchUpDayType)
                };

                console.log('Creating select study schedule with data:', selectStudyScheduleData);
                const response = await createSelectStudySchedule(selectStudyScheduleData);
                console.log('Select study schedule created:', response);

                // Save planner config for local storage
                savePlannerConfig({
                  startDateIso,
                  endDateIso,
                  studyDays,
                  unavailableDates,
                  subjects: selectedSubjects,
                });

                // Store the created schedule ID in localStorage for CalendarView to use
                if (response.id) {
                  localStorage.setItem('currentScheduleId', response.id);
                  localStorage.setItem('currentPlanId', selectedPlan.id);
                }

                // Navigate to select study calendar view
                onNavigate('select-study-calendar');
              } catch (error) {
                console.error('Failed to create select study schedule:', error);
                alert('Failed to create select study schedule. Please try again.');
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

export default SelectStudySetup;
 