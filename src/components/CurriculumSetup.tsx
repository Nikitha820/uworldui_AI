import React, { useState, useEffect, useCallback } from 'react';
import { Calendar, HelpCircle, ChevronUp, ChevronDown, Info, Plus, X, ChevronLeft } from '../icons';
import CatchUpDays from './CatchUpDays';
import DatePicker from './DatePicker';
import { savePlannerConfig } from '../utils/plan';
import { calculateScheduleFeasibility, fetchSubjects, PlanDto, SubjectDto, StudyScheduleCalculationResponse, createStudySchedule, fetchSchedulesByPlan } from '../api/actions';
import { format, parse, startOfMonth, isSameMonth, addMonths, subMonths } from 'date-fns';

interface CurriculumSetupProps {
  onNavigate: (screen: string) => void;
  selectedPlan?: PlanDto;
}

const CurriculumSetup: React.FC<CurriculumSetupProps> = ({ onNavigate, selectedPlan }) => {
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
  const [catchUpFrequency, setCatchUpFrequency] = useState<string>("Every");
  const [catchUpDayType, setCatchUpDayType] = useState<string[]>(["Sunday", "Tuesday", "Thursday"]);
  const [isCreatingSchedule, setIsCreatingSchedule] = useState(false);
  const [feasibilityError, setFeasibilityError] = useState<string | null>(null);
  const [showMarkOffCalendar, setShowMarkOffCalendar] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  // Debug logging for selectedPlan prop
  useEffect(() => {
    console.log('CurriculumSetup mounted/updated with selectedPlan:', selectedPlan);
    if (selectedPlan) {
      console.log('Plan details:', {
        id: selectedPlan.id,
        name: selectedPlan.planName,
        description: selectedPlan.planDescription,
        hoursNeeded: selectedPlan.hoursNeeded
      });
    }
  }, [selectedPlan]);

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

    // Clear any previous errors
    setFeasibilityError(null);

    try {
      console.log('=== STARTING FEASIBILITY CALCULATION ===');
      console.log('Plan details:', {
        planId: selectedPlan.id,
        planName: selectedPlan.planName,
        hoursNeeded: selectedPlan.hoursNeeded
      });
      console.log('Selected subjects:', selectedSubjectIds);
      console.log('Date range:', { startDate: startDateIso, endDate: endDateIso });
      console.log('Study days:', studyDays);
      console.log('Study day hours:', studyDayHours);
      console.log('Pace settings:', { minutesPerQuestion, flashcardsPerMinute, videoPlaybackSpeed });
      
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
        catchUpFrequency: catchUpFrequency,
        catchUpDayType: JSON.stringify(catchUpDayType)
      };

      console.log('=== SENDING API REQUEST ===');
      console.log('Request payload:', request);
      console.log('API endpoint: /api/study-schedules/calculate-feasibility');
      
      const response = await calculateScheduleFeasibility(request);
      console.log('=== API RESPONSE RECEIVED ===');
      console.log('Response:', response);
      setFeasibilityData(response);
    } catch (error) {
      console.error('=== FEASIBILITY CALCULATION FAILED ===');
      console.error('Error details:', error);
      console.error('Error message:', error instanceof Error ? error.message : 'Unknown error');
      console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace');
      
      // Set error state for user display
      const errorMessage = error instanceof Error ? error.message : 'Failed to calculate feasibility. Please check your connection and try again.';
      setFeasibilityError(errorMessage);
    }
  }, [selectedPlan, startDateIso, endDateIso, selectedSubjectIds, studyDays, studyDayHours, minutesPerQuestion, flashcardsPerMinute, videoPlaybackSpeed, unavailableDates, catchUpFrequency, catchUpDayType]);

  // Separate useEffect to trigger feasibility calculation when key fields change
  useEffect(() => {
    if (selectedPlan && startDateIso && endDateIso && selectedSubjectIds.length > 0) {
      console.log('Key fields changed, calculating feasibility...');
      calculateFeasibility();
    }
  }, [selectedPlan?.id, startDateIso, endDateIso, selectedSubjectIds.length]);

  // Additional useEffect to trigger when study day hours change
  useEffect(() => {
    if (selectedPlan && startDateIso && endDateIso && selectedSubjectIds.length > 0) {
      console.log('Study day hours changed, recalculating feasibility...');
      calculateFeasibility();
    }
  }, [studyDayHours]);

  // Additional useEffect to trigger when study days selection changes
  useEffect(() => {
    if (selectedPlan && startDateIso && endDateIso && selectedSubjectIds.length > 0) {
      console.log('Study days selection changed, recalculating feasibility...');
      calculateFeasibility();
    }
  }, [studyDays]);

  // Additional useEffect to trigger when pace settings change
  useEffect(() => {
    if (selectedPlan && startDateIso && endDateIso && selectedSubjectIds.length > 0) {
      console.log('Pace settings changed, recalculating feasibility...');
      calculateFeasibility();
    }
  }, [minutesPerQuestion, flashcardsPerMinute, videoPlaybackSpeed]);

  // Additional useEffect to trigger when unavailable dates or catch-up settings change
  useEffect(() => {
    if (selectedPlan && startDateIso && endDateIso && selectedSubjectIds.length > 0) {
      console.log('Unavailable dates or catch-up settings changed, recalculating feasibility...');
      calculateFeasibility();
    }
  }, [unavailableDates, catchUpFrequency, catchUpDayType]);

  const handleSubjectToggle = (subjectId: string) => {
    console.log('Subject toggle:', subjectId);
    setSelectedSubjectIds(prev => {
      const newSelection = prev.includes(subjectId) 
        ? prev.filter(id => id !== subjectId)
        : [...prev, subjectId];
      console.log('New subject selection:', newSelection);
      return newSelection;
    });
  };

  const handleStudyDayToggle = (day: string, checked: boolean) => {
    console.log('Study day toggle:', day, checked);
    setStudyDays(prev => ({ ...prev, [day]: checked }));
  };

  // Debug logging for state changes
  useEffect(() => {
    console.log('State changed - startDateIso:', startDateIso);
  }, [startDateIso]);

  useEffect(() => {
    console.log('State changed - endDateIso:', endDateIso);
  }, [endDateIso]);

  useEffect(() => {
    console.log('State changed - selectedSubjectIds:', selectedSubjectIds);
  }, [selectedSubjectIds]);

  useEffect(() => {
    console.log('State changed - studyDays:', studyDays);
  }, [studyDays]);

  useEffect(() => {
    console.log('State changed - minutesPerQuestion:', minutesPerQuestion);
  }, [minutesPerQuestion]);

  useEffect(() => {
    console.log('State changed - flashcardsPerMinute:', flashcardsPerMinute);
  }, [flashcardsPerMinute]);

  useEffect(() => {
    console.log('State changed - videoPlaybackSpeed:', videoPlaybackSpeed);
  }, [videoPlaybackSpeed]);

  useEffect(() => {
    console.log('State changed - unavailableDates:', unavailableDates);
  }, [unavailableDates]);

  return (
    <div className="p-6 max-w-4xl mx-auto text-[rgb(var(--fg))]">
      <div className="flex items-center space-x-2 mb-6">
        <Calendar className="text-brand-primary" size={20} />
        <h1 className="text-xl font-heading">Study Planner</h1>
      </div>

      {/* Progress Bar Section - Always visible */}
      <div className="card p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Time Needed to Complete Plan
            </span>
            <Info size={16} className="text-blue-500" />
          </div>
          {startDateIso && endDateIso && selectedSubjectIds.length > 0 && (
            <button
              onClick={() => calculateFeasibility()}
              className="px-3 py-1 text-xs bg-blue-100 hover:bg-blue-200 dark:bg-blue-800 dark:hover:bg-blue-700 text-blue-800 dark:text-blue-200 rounded transition-colors"
            >
              Calculate Feasibility
            </button>
          )}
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
        ) : feasibilityError ? (
          <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
            <div className="text-sm font-medium text-red-800 dark:text-red-200 mb-2">Error calculating feasibility:</div>
            <div className="text-sm text-red-700 dark:text-red-300">{feasibilityError}</div>
            <button 
              onClick={() => calculateFeasibility()}
              className="mt-2 px-3 py-1 text-xs bg-red-100 hover:bg-red-200 dark:bg-red-800 dark:hover:bg-red-700 text-red-800 dark:text-red-200 rounded transition-colors"
            >
              Retry
            </button>
          </div>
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
              id="startDate" 
              label="Start Date" 
              value={startDateIso} 
              onChange={setStartDateIso}
              minDate={new Date()} // Disable dates before today
            />
            <DatePicker 
              id="endDate" 
              label="End Date" 
              value={endDateIso} 
              onChange={setEndDateIso}
              minDate={new Date()} // Disable dates before today
            />
          </div>
        </div>

        {/* Step 2: Select subjects */}
        <div className="mb-8">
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
        </div>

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

                // Create study schedule
                const studyScheduleData = {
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
                  catchUpFrequency: catchUpFrequency,
                  catchUpDayType: JSON.stringify(catchUpDayType)
                };

                console.log('Creating study schedule with data:', studyScheduleData);
                const response = await createStudySchedule(studyScheduleData);
                console.log('Study schedule created:', response);

                // Save planner config for local storage
                savePlannerConfig({
                  startDateIso,
                  endDateIso,
                  studyDays,
                  unavailableDates,
                  subjects: selectedSubjects,
                });

                // Store the created schedule ID in localStorage for CalendarView to use
                // Persist identifiers for downstream views
                if (selectedPlan?.id) {
                  localStorage.setItem('currentPlanId', selectedPlan.id);
                }
                if (response.id) {
                  localStorage.setItem('currentScheduleId', response.id);
                } else if (selectedPlan?.id) {
                  // Fallback: fetch schedules by plan and persist the most recent one
                  try {
                    const schedules = await fetchSchedulesByPlan(selectedPlan.id);
                    if (schedules && schedules.length > 0) {
                      const latest = schedules[schedules.length - 1];
                      if (latest.id) {
                        localStorage.setItem('currentScheduleId', latest.id);
                      }
                    }
                  } catch (e) {
                    console.warn('Failed to fetch schedules by plan for fallback schedule id:', e);
                  }
                }

                // Navigate to calendar view
                onNavigate('calendar-view');
              } catch (error) {
                console.error('Failed to create study schedule:', error);
                alert('Failed to create study schedule. Please try again.');
              } finally {
                setIsCreatingSchedule(false);
              }
            }}
            disabled={!feasibilityData || !feasibilityData.completionPercentage || feasibilityData.completionPercentage < 100 || isCreatingSchedule}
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

export default CurriculumSetup;
 