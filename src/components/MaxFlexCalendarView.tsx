import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus, X, Settings, ChevronDown, Lock } from '../icons';
import { fetchPlanFeatures, fetchSubjects, SubjectDto, createStudyTask, CreateStudyTaskDto, StudyTaskResponse, fetchCustomTasks } from '../api/actions';
import { loadPlannerConfig, generateScheduleWeeks } from '../utils/plan';

interface MaxFlexCalendarViewProps {
  onNavigate: (screen: string) => void;
}

interface PlanFeature {
  id: string;
  planId: string;
  name: string;
}

const MaxFlexCalendarView: React.FC<MaxFlexCalendarViewProps> = () => {
  const { planId } = useParams<{ planId: string }>();
  const navigate = useNavigate();
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [viewMenuOpen, setViewMenuOpen] = useState(false);
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [currentView, setCurrentView] = useState<'Day' | 'Week' | 'Month'>('Month');
  const [taskName, setTaskName] = useState('');
  const [selectedTaskType, setSelectedTaskType] = useState('Practice Questions');
  const [selectedSubjectName, setSelectedSubjectName] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [estimatedTime, setEstimatedTime] = useState(30);
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const [selectedQuestionModes, setSelectedQuestionModes] = useState<string[]>(['Unused']);
  const [planFeatures, setPlanFeatures] = useState<PlanFeature[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [selectedUnits, setSelectedUnits] = useState<string[]>([]);
  const [expandedSubjects, setExpandedSubjects] = useState<{ [key: string]: boolean }>({});
  const [tasks, setTasks] = useState<StudyTaskResponse[]>([]);
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);

  // Load subjects from planner config for filtering
  const allSubjects = useMemo(() => loadPlannerConfig()?.subjects || [], []);
  const [activeSubjects, setActiveSubjects] = useState<string[]>(allSubjects);
  const [draftSubjects, setDraftSubjects] = useState<string[]>(allSubjects);

  // Fetch plan features when component mounts
  useEffect(() => {
    const fetchPlanData = async () => {
      try {
        setLoading(true);
        
        if (!planId) {
          setError('No plan ID found in URL.');
          setLoading(false);
          return;
        }

        const scheduleId = localStorage.getItem('currentScheduleId');
        if (!scheduleId) {
          setError('No schedule ID found. Please create a schedule first.');
          setLoading(false);
          return;
        }

        console.log('Fetching plan features for plan ID:', planId);
        const features = await fetchPlanFeatures(planId);
        console.log('Fetched plan features:', features);
        setPlanFeatures(features);
        setError(null);
      } catch (err) {
        console.error('Failed to fetch plan features:', err);
        setError('Failed to load plan features. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    fetchPlanData();
  }, [planId]);

  // Fetch subjects when component mounts
  useEffect(() => {
    const loadSubjects = async () => {
      try {
        const fetchedSubjects = await fetchSubjects();
        setSubjects(fetchedSubjects);
      } catch (error) {
        console.error('Failed to load subjects:', error);
      }
    };
    loadSubjects();
  }, []);

  // Fetch existing tasks when component mounts
  useEffect(() => {
    const loadTasks = async () => {
      try {
        const scheduleId = localStorage.getItem('currentScheduleId');
        if (scheduleId) {
          // First, try to load tasks from local storage (this will have tasks with dates)
          const storedTasksKey = `tasks_${scheduleId}`;
          const storedTasks = localStorage.getItem(storedTasksKey);
          
          if (storedTasks) {
            try {
              const parsedTasks = JSON.parse(storedTasks);
              console.log('Loaded tasks from local storage:', parsedTasks);
              console.log('Task date format check - first task date:', parsedTasks[0]?.taskDate, 'typeof:', typeof parsedTasks[0]?.taskDate);
              setTasks(parsedTasks);
            } catch (error) {
              console.error('Failed to parse stored tasks:', error);
              localStorage.removeItem(storedTasksKey);
            }
          }
          
          // Also try to fetch from API to get any existing tasks (though they won't have dates)
          try {
            const fetchedTasks = await fetchCustomTasks(scheduleId);
            console.log('Fetched existing tasks from API:', fetchedTasks);
            
            // Only add API tasks if we don't have stored tasks
            if (!storedTasks && fetchedTasks.length > 0) {
              // Convert CustomTaskDto to StudyTaskResponse format
              // Note: These won't have proper dates, so they'll show as today's tasks
              const convertedTasks: StudyTaskResponse[] = fetchedTasks.map(task => ({
                id: task.id,
                studyScheduleId: task.studyScheduleId,
                subjectId: task.subjectId,
                taskName: task.taskName,
                taskType: task.taskType,
                preselectionType: task.preselectionType,
                taskDate: new Date().toISOString().split('T')[0], // Default to today
                createdAt: task.createdAt
              }));
              
              setTasks(convertedTasks);
            }
          } catch (error) {
            console.error('Failed to fetch tasks from API:', error);
          }
        }
      } catch (error) {
        console.error('Failed to load existing tasks:', error);
      }
    };
    loadTasks();
  }, []);

  // Sync tasks to local storage whenever tasks state changes
  useEffect(() => {
    const scheduleId = localStorage.getItem('currentScheduleId');
    if (scheduleId && tasks.length > 0) {
      const storedTasksKey = `tasks_${scheduleId}`;
      localStorage.setItem(storedTasksKey, JSON.stringify(tasks));
      console.log('Synced tasks to local storage:', tasks);
    }
  }, [tasks]);

  // Generate schedule weeks for filtering (same as CalendarView)
  const generateScheduleWeeksForFiltering = () => {
    const config = loadPlannerConfig();
    if (!config) {
      // Fallback to current week if no config found
      const today = new Date();
      const startOfWeek = new Date(today);
      startOfWeek.setDate(today.getDate() - today.getDay()); // Start from Sunday
      
      const weekDays = [];
      for (let i = 0; i < 7; i++) {
        const date = new Date(startOfWeek);
        date.setDate(startOfWeek.getDate() + i);
        weekDays.push({
          iso: date.toISOString().split('T')[0],
          dateLabel: date.getDate().toString(),
          dayName: date.toLocaleDateString('en-US', { weekday: 'long' }),
          isToday: date.toDateString() === today.toDateString()
        });
      }
      
      return [{
        weekNumber: 1,
        days: weekDays
      }];
    }

    return generateScheduleWeeks(config);
  };

  const scheduleWeeks = generateScheduleWeeksForFiltering();

  // Navigation state for different views
  const [currentPeriod, setCurrentPeriod] = useState(0); // 0 = current, -1 = previous, 1 = next

  // Get the target date based on current period and view
  const getTargetDate = () => {
    const today = new Date();
    
    if (currentPeriod === 0) {
      console.log(`Current ${currentView} view - using today's date:`, today.toLocaleDateString());
      return today; // Current date
    }
    
    const targetDate = new Date(today);
    
    switch (currentView) {
      case 'Day':
        targetDate.setDate(today.getDate() + (currentPeriod * 1));
        console.log(`Day view - navigating ${currentPeriod > 0 ? 'forward' : 'backward'} ${Math.abs(currentPeriod)} day(s) to:`, targetDate.toLocaleDateString());
        break;
      case 'Week':
        targetDate.setDate(today.getDate() + (currentPeriod * 7));
        console.log(`Week view - navigating ${currentPeriod > 0 ? 'forward' : 'backward'} ${Math.abs(currentPeriod)} week(s) to:`, targetDate.toLocaleDateString());
        break;
      case 'Month':
        targetDate.setMonth(today.getMonth() + currentPeriod);
        console.log(`Month view - navigating ${currentPeriod > 0 ? 'forward' : 'backward'} ${Math.abs(currentPeriod)} month(s) to:`, targetDate.toLocaleDateString());
        break;
    }
    
    return targetDate;
  };

  // Navigation handlers
  const handlePreviousPeriod = () => {
    console.log(`Navigating to previous ${currentView.toLowerCase()}`);
    setCurrentPeriod(prev => prev - 1);
  };

  const handleNextPeriod = () => {
    console.log(`Navigating to next ${currentView.toLowerCase()}`);
    setCurrentPeriod(prev => prev + 1);
  };

  const handleToday = () => {
    console.log('Navigating to current period');
    setCurrentPeriod(0);
  };

  const filterWeeksByView = (weeks: ReturnType<typeof generateScheduleWeeksForFiltering>) => {
    if (!weeks || weeks.length === 0) return weeks;

    const baseDate = getTargetDate();
    const currentDate = baseDate.toISOString().split('T')[0];
    
    console.log(`Filtering ${currentView} view for date:`, baseDate.toLocaleDateString(), 'ISO:', currentDate);
    
    switch (currentView) {
      case 'Day': {
        // Show only the selected day
        const filteredWeeks = weeks.map(week => ({
          ...week,
          days: week.days.filter(day => day.iso === currentDate)
        })).filter(week => week.days.length > 0);
        
        console.log(`Day view: Found ${filteredWeeks.length} weeks with tasks for date ${currentDate}`);
        return filteredWeeks;
      }
      
      case 'Week': {
        // Show only the selected week
        const weekStart = new Date(baseDate);
        weekStart.setDate(baseDate.getDate() - baseDate.getDay()); // Start from Sunday
        const weekStartStr = weekStart.toISOString().split('T')[0];
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        const weekEndStr = weekEnd.toISOString().split('T')[0];
        
        console.log(`Week view: Showing week from ${weekStart.toLocaleDateString()} to ${weekEnd.toLocaleDateString()}`);
        
        const filteredWeeks = weeks.map(week => ({
          ...week,
          days: week.days.filter(day => {
            const dayDate = new Date(day.iso);
            const startDate = new Date(weekStartStr);
            const endDate = new Date(weekEndStr);
            return dayDate >= startDate && dayDate <= endDate;
          })
        })).filter(week => week.days.length > 0);
        
        console.log(`Week view: Found ${filteredWeeks.length} weeks with tasks in the selected week`);
        return filteredWeeks;
      }
      
      case 'Month': {
        // Show only the selected month
        const monthStart = new Date(baseDate.getFullYear(), baseDate.getMonth(), 1);
        const monthStartStr = monthStart.toISOString().split('T')[0];
        const monthEnd = new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, 0);
        const monthEndStr = monthEnd.toISOString().split('T')[0];
        
        console.log(`Month view: Showing month from ${monthStart.toLocaleDateString()} to ${monthEnd.toLocaleDateString()}`);
        
        const filteredWeeks = weeks.map(week => ({
          ...week,
          days: week.days.filter(day => {
            const dayDate = new Date(day.iso);
            const startDate = new Date(monthStartStr);
            const endDate = new Date(monthEndStr);
            return dayDate >= startDate && dayDate <= endDate;
          })
        })).filter(week => week.days.length > 0);
        
        console.log(`Month view: Found ${filteredWeeks.length} weeks with tasks in the selected month`);
        return filteredWeeks;
      }
      
      default:
        return weeks;
    }
  };

  // Filtered schedule weeks based on current view (same as CalendarView)
  const filteredScheduleWeeks = useMemo(() => {
    return filterWeeksByView(scheduleWeeks);
  }, [scheduleWeeks, currentView, currentPeriod, filterWeeksByView]);

  // Convert filtered weeks back to days for rendering
  const filteredWeekDays = useMemo(() => {
    return filteredScheduleWeeks.flatMap(week => week.days).map(day => ({
      date: day.iso,
      dayName: day.dayName.substring(0, 3), // Short day name
      dayNumber: parseInt(day.dateLabel),
      isToday: 'isToday' in day ? day.isToday : day.iso === new Date().toISOString().split('T')[0]
    }));
  }, [filteredScheduleWeeks]);

  // Navigation functions for different views


  const getTasksForDate = (date: string) => {
    // Normalize the date to ensure consistent format comparison
    const normalizedDate = date.split('T')[0]; // Remove time part if present
    
    const tasksForDate = tasks.filter(task => {
      // Normalize task date as well
      const normalizedTaskDate = task.taskDate ? task.taskDate.split('T')[0] : '';
      
      // Filter by active subjects if any are selected
      const subjectMatches = activeSubjects.length === 0 || 
                           (task.subjectId && activeSubjects.includes(task.subjectId));
      
      console.log(`Comparing date: "${normalizedDate}" with task date: "${normalizedTaskDate}"`);
      console.log(`Subject match: ${subjectMatches}, task subject ID: ${task.subjectId}, active subjects: ${activeSubjects}`);
      
      return normalizedTaskDate === normalizedDate && subjectMatches;
    });
    
    console.log(`Getting tasks for date ${date} (normalized: ${normalizedDate}):`, tasksForDate);
    console.log('All tasks:', tasks);
    return tasksForDate;
  };

  const handleAddTask = (date: string, subject: string) => {
    setSelectedDate(date);
    setSelectedSubjectName(subject);
    setShowAddTaskModal(true);
  };

  const handleCreateTask = async () => {
    if (!taskName.trim() || !selectedDate) {
      alert('Please fill in all required fields');
      return;
    }
    
    // Ensure at least one subject is selected
    if (selectedSubjects.length === 0) {
      alert('Please select at least one subject for the task');
      return;
    }

    const scheduleId = localStorage.getItem('currentScheduleId');
    if (!scheduleId) {
      alert('No schedule ID found');
      return;
    }

    setIsCreatingTask(true);
    try {
      // Determine the subject information based on selections
      let finalSubjectId: string;
      let finalSubjectName: string;
      
      if (selectedSubjects.length > 0) {
        // If subjects are selected in the form, use the first one
        const selectedSubject = subjects.find(s => s.id === selectedSubjects[0]);
        if (selectedSubject) {
          finalSubjectId = selectedSubject.id;
          finalSubjectName = selectedSubject.name;
        } else {
          // Fallback to the selected subject ID if not found in subjects list
          finalSubjectId = selectedSubjects[0];
          finalSubjectName = selectedSubjects[0];
        }
      } else {
        // If no subjects selected, use the first available subject as default
        if (subjects.length > 0) {
          finalSubjectId = subjects[0].id;
          finalSubjectName = subjects[0].name;
        } else {
          throw new Error('No subjects available for task creation');
        }
      }

      // Determine unit information if units are selected
      let finalUnitId: string | undefined;
      let finalUnitName: string | undefined;
      
      if (selectedUnits.length > 0) {
        // Use the first selected unit
        const selectedUnit = subjects
          .flatMap(s => s.units || [])
          .find(u => u.id === selectedUnits[0]);
        
        if (selectedUnit) {
          finalUnitId = selectedUnit.id;
          finalUnitName = selectedUnit.name;
        }
      }

      const taskData: CreateStudyTaskDto = {
        studyScheduleId: scheduleId,
        subjectId: finalSubjectId,
        subjectName: finalSubjectName,
        unitId: finalUnitId,
        unitName: finalUnitName,
        taskDate: selectedDate,
        taskName: taskName.trim(),
        taskType: selectedTaskType,
        preselectionType: selectedQuestionModes.join(', '),
        estimatedTimeMinutes: estimatedTime
      };

      console.log('Creating task with data:', taskData);
      const response: StudyTaskResponse = await createStudyTask(taskData);
      console.log('Task created:', response);

      // Add the new task to the tasks state with the taskDate from the form
      const taskWithDate = {
        ...response,
        taskDate: selectedDate // Add the taskDate since it's not in the API response
      };
      console.log('Adding task to state:', taskWithDate);
      console.log('Task date format check - selectedDate:', selectedDate, 'typeof:', typeof selectedDate);
      console.log('Task date format check - taskWithDate.taskDate:', taskWithDate.taskDate, 'typeof:', typeof taskWithDate.taskDate);
      
      setTasks(prev => {
        const newTasks = [...prev, taskWithDate];
        console.log('Updated tasks state:', newTasks);
        return newTasks;
      });

      // Save to local storage
      const storedTasksKey = `tasks_${scheduleId}`;
      const currentTasks = JSON.parse(localStorage.getItem(storedTasksKey) || '[]');
      localStorage.setItem(storedTasksKey, JSON.stringify([...currentTasks, taskWithDate]));

      // Reset form
      setTaskName('');
      setSelectedTaskType('Practice Questions');
      setSelectedSubjectName('');
      setSelectedDate('');
      setEstimatedTime(30);
      setSelectedQuestionModes(['Unused']);
      setSelectedSubjects([]);
      setSelectedUnits([]);
      setShowAddTaskModal(false);

      // If this is a Practice Questions task, route to CreateTest with task details
      if (selectedTaskType === 'Practice Questions') {
        // Store task details for CreateTest page
        const taskDetails = {
          taskName: taskName.trim(),
          selectedSubjects: selectedSubjects,
          selectedUnits: selectedUnits,
          selectedQuestionModes: selectedQuestionModes,
          estimatedTime: estimatedTime,
          taskDate: selectedDate
        };
        localStorage.setItem('practiceQuestionTaskDetails', JSON.stringify(taskDetails));
        
        // Navigate to CreateTest page
        navigate('/qbank/createtest');
        return;
      }

      alert('Task created successfully!');
    } catch (error) {
      console.error('Failed to create task:', error);
      alert('Failed to create task. Please try again.');
    } finally {
      setIsCreatingTask(false);
    }
  };

  const getBadgeColor = (badge: string) => {
    switch (badge) {
      case 'Practice Questions':
        return 'bg-pink-100 text-pink-800';
      case 'Review Flashcards':
        return 'bg-orange-100 text-orange-800';
      case 'Review UBooks':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Navigation functions for plan features
  const handleFeatureClick = (featureName: string) => {
    switch (featureName) {
      case 'Review UBooks':
      case 'UBooks':
        console.log('Navigating to UBooks');
        navigate('/ubooks');
        break;
      case 'Practice Questions':
        console.log('Navigating to Create Test');
        navigate('/qbank/createtest');
        break;
      default:
        console.log(`Feature ${featureName} clicked - no navigation configured`);
        break;
    }
  };

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading plan features...</p>
        </div>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-6">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Error Loading Plan</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button 
            onClick={() => window.history.back()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Top Navigation Bar */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button 
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
              onClick={handleToday}
            >
              Today
            </button>
            <div className="flex items-center space-x-2">
              <button 
                className="p-2 text-gray-400 hover:text-gray-600"
                onClick={handlePreviousPeriod}
              >
                <ChevronLeft size={20} />
              </button>
              <button 
                className="p-2 text-gray-400 hover:text-gray-600"
                onClick={handleNextPeriod}
              >
                <ChevronRight size={20} />
              </button>
            </div>
            <h1 className="text-xl font-semibold text-gray-900">
              {currentView === 'Day' && (() => {
                const date = getTargetDate();
                return `Max Flex Calendar - ${date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`;
              })()}
              {currentView === 'Week' && (() => {
                const baseDate = getTargetDate();
                const weekStart = new Date(baseDate);
                weekStart.setDate(baseDate.getDate() - baseDate.getDay());
                const weekEnd = new Date(weekStart);
                weekEnd.setDate(weekStart.getDate() + 6);
                return `Max Flex Calendar - ${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
              })()}
              {currentView === 'Month' && (() => {
                const date = getTargetDate();
                return `Max Flex Calendar - ${date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;
              })()}
            </h1>
          </div>
          
          <div className="flex items-center space-x-3">
            <button className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 flex items-center space-x-2">
              <Lock size={16} />
              <span>Upgrade Now</span>
            </button>
            <button className="px-4 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-200">
              Overdue Tasks 0
            </button>

            <div className="relative">
            <button
              className="px-3 py-1 rounded text-sm bg-[rgb(var(--surface))] border border-slate-300 dark:border-slate-700 flex items-center space-x-2"
              onClick={() => setViewMenuOpen((v) => !v)}
            >
              <span>{currentView} View</span>
              <ChevronDown size={14} className={viewMenuOpen ? 'transform rotate-180' : ''} />
            </button>
            {viewMenuOpen && (
              <div className="absolute mt-2 w-40 rounded-md border border-slate-200 dark:border-slate-700 bg-[rgb(var(--surface))] shadow z-10">
                {(['Day','Week','Month'] as const).map((label) => (
                  <button
                    key={label}
                    disabled={label === currentView}
                    onClick={() => { 
                      setCurrentView(label); 
                      setCurrentPeriod(0); // Reset to current period when changing views
                      setViewMenuOpen(false); 
                    }}
                    className={`w-full text-left px-3 py-2 text-sm ${label===currentView ? 'text-slate-400 cursor-default' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                  >
                    {label} View
                  </button>
                ))}
              </div>
            )}
          </div>
            
            <div className="relative">
              <button 
                className="px-4 py-2 bg-white border border-gray-300 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-50 flex items-center space-x-2"
                onClick={() => { setDraftSubjects(activeSubjects); setFilterMenuOpen((v) => !v); }}
              >
                <span>Filter</span>
                <ChevronDown size={16} />
              </button>
              {filterMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-md border border-slate-200 dark:border-slate-700 bg-[rgb(var(--surface))] shadow p-4 z-10">
                  <div className="text-xl font-heading mb-4">Filters</div>
                  <label className="flex items-center space-x-2 mb-3">
                    <input
                      type="checkbox"
                      className="accent-brand-primary"
                      checked={draftSubjects.length === allSubjects.length}
                      onChange={(e) => setDraftSubjects(e.target.checked ? allSubjects : [])}
                    />
                    <span className="text-sm">Select All</span>
                  </label>
                  <div className="max-h-60 overflow-y-auto pr-1 space-y-2">
                    {allSubjects.map((s) => {
                      const checked = draftSubjects.includes(s);
                      return (
                        <label key={s} className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            className="accent-brand-primary"
                            checked={checked}
                            onChange={(e) => {
                              setDraftSubjects((prev) => e.target.checked ? [...prev, s] : prev.filter((x) => x !== s));
                            }}
                          />
                          <span className="text-sm">{s}</span>
                        </label>
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-end space-x-3 mt-5">
                    <button
                      disabled={draftSubjects.length === 0}
                      className={`px-2 py-1 text-sm ${draftSubjects.length===0 ? 'text-slate-400 cursor-not-allowed' : 'text-slate-500 hover:text-slate-300'}`}
                      onClick={() => setDraftSubjects([])}
                    >
                      Clear
                    </button>
                    <button
                      className="btn-primary px-4 py-1"
                      onClick={() => { setActiveSubjects(draftSubjects); setFilterMenuOpen(false); }}
                    >
                      Apply
                    </button>
                  </div>
                </div>
              )}
            </div>
            
            {/* Settings menu */}
            <div className="relative">
              <button onClick={() => setSettingsMenuOpen((v) => !v)}>
                <Settings className="text-slate-400 cursor-pointer" size={20} />
            </button>
              {settingsMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-md border border-slate-200 dark:border-slate-700 bg-[rgb(var(--surface))] shadow z-10 py-2">
                  <button className="w-full text-left px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800">Manage Plan Settings</button>
                  <button className="w-full text-left px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800">Task Type Settings</button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Calendar Content */}
      <div className="p-6">
        {/* Calendar Header */}
        

        <div className="space-y-4">
          {/* Calendar Days */}
          {filteredWeekDays.map((day) => (
            <div key={day.date} className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium ${
                    day.isToday ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'
                  }`}>
                    {day.dayNumber}
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">{day.dayName}</h3>
                    <p className="text-sm text-gray-500">{day.date}</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <button 
                    onClick={() => handleAddTask(day.date, 'General')}
                    className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 flex items-center space-x-2"
                  >
                    <Plus size={16} />
                    <span>Add Task</span>
                  </button>
                </div>
              </div>
              
              {/* Plan Features for this date */}
              <div className="mb-4">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Available Features for {day.date}:</h4>
                <div className="flex flex-wrap gap-2">
                  {planFeatures.map((feature) => (
                    <button
                      key={feature.id}
                      onClick={() => handleFeatureClick(feature.name)}
                      className={`px-3 py-2 rounded-lg text-sm font-medium ${getBadgeColor(feature.name)} hover:opacity-80 transition-opacity cursor-pointer`}
                    >
                      {feature.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tasks for this date */}
              {getTasksForDate(day.date).length > 0 && (
                <div className="mt-4">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Tasks for {day.date}:</h4>
                  <div className="space-y-2">
                    {getTasksForDate(day.date).map((task) => (
                      <div 
                        key={task.id}
                        onClick={() => handleFeatureClick(task.taskType)}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                          <div>
                            <div className="text-sm font-medium text-gray-900">{task.taskName}</div>
                            <div className="text-xs text-gray-500">{task.taskType} • {task.preselectionType}</div>
                          </div>
                        </div>
                        <div className="text-xs text-gray-400">
                          {new Date(task.createdAt).toLocaleTimeString('en-US', { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Add Task Modal */}
      {showAddTaskModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg w-[600px] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-xl font-semibold text-gray-900">Add Task</h3>
              <button
                onClick={() => setShowAddTaskModal(false)}
                className="text-gray-400 hover:text-gray-600 p-2"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Task Name */}
              <div>
                <div className="flex items-center space-x-3 mb-3">
                  <div className="w-5 h-5 bg-pink-100 rounded flex items-center justify-center">
                    <span className="text-pink-600 text-xs">📚</span>
                  </div>
                  <label className="text-sm font-medium text-gray-700">
                    Task Name <span className="text-red-500">*</span>
                  </label>
                </div>
                <input
                  type="text"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter task name"
                  value={taskName}
                  onChange={(e) => setTaskName(e.target.value)}
                />
                {!taskName.trim() && <p className="text-red-500 text-xs mt-2">You must enter a value</p>}
              </div>

              {/* Task Type */}
              <div>
                <div className="flex items-center space-x-3 mb-3">
                  <div className="w-5 h-5 bg-blue-100 rounded flex items-center justify-center">
                    <span className="text-blue-600 text-xs">🛡️</span>
                  </div>
                  <label className="text-sm font-medium text-gray-700">Task Type</label>
                </div>
                <div className="flex space-x-3">
                  {['Practice Questions', 'Flashcards', 'Focus Time', 'UBooks'].map((type) => (
                    <button
                      key={type}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        selectedTaskType === type
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                      onClick={() => setSelectedTaskType(type)}
                    >
                      {selectedTaskType === type && (
                        <span className="mr-2">✓</span>
                      )}
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Preselections */}
              <div>
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-5 h-5 bg-green-100 rounded flex items-center justify-center">
                    <span className="text-green-600 text-xs">☰</span>
                  </div>
                  <label className="text-sm font-medium text-gray-700">Preselections</label>
                </div>

                {/* Question Mode */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-600 mb-3">Question Mode</label>
                  <div className="space-y-2">
                    {[
                      { label: 'Unused', count: '100', total: '3005', checked: true, locked: false },
                      { label: 'Marked', count: '0', total: '0', checked: false, locked: false },
                      { label: 'Correct', count: '0', total: '0', checked: false, locked: false },
                      { label: 'Incorrect', count: '0', total: '0', checked: false, locked: false },
                      { label: 'Omitted', count: '0', total: '0', checked: false, locked: false }
                    ].map((item) => (
                      <div key={item.label} className="flex items-center space-x-3">
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={() => {}}
                          className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                        />
                        <span className="text-sm text-gray-700 w-20">{item.label}</span>
                        <div className="flex space-x-2">
                          <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full">
                            {item.count}
                          </span>
                          <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full flex items-center space-x-1">
                            {item.total}
                            {item.locked && <span className="text-gray-500">🔒</span>}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Subjects and Units */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-sm font-medium text-gray-600">Subjects and Units</label>
                    <button className="text-gray-400 hover:text-gray-600">
                      <ChevronDown size={16} />
                    </button>
                  </div>
                  <div className="space-y-2 max-h-40 overflow-y-auto border border-gray-200 rounded-lg p-3">
                    {subjects.map((subject) => (
                      <div key={subject.id}>
                        <div className="flex items-center space-x-3 py-2">
                          <input
                            type="checkbox"
                            checked={selectedSubjects.includes(subject.id)}
                            onChange={() => {
                              setSelectedSubjects(prev => {
                                const newSelected = [...prev];
                                if (newSelected.includes(subject.id)) {
                                  return newSelected.filter(id => id !== subject.id);
                                } else {
                                  return [...newSelected, subject.id];
                                }
                              });
                            }}
                            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                          />
                          <span className="text-sm text-gray-700 flex-1">{subject.name}</span>
                          <div className="flex space-x-2">
                            <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full">
                              {subject.units ? subject.units.length : 0}
                            </span>
                            <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full">
                              Units
                            </span>
                          </div>
                          <button 
                            className="text-gray-400 hover:text-gray-600"
                            onClick={() => setExpandedSubjects(prev => ({ ...prev, [subject.id]: !prev[subject.id] }))}
                          >
                            <ChevronDown size={14} />
                          </button>
                        </div>
                        {expandedSubjects[subject.id] && subject.units && (
                          <div className="pl-8 space-y-1">
                            {subject.units.map((unit) => (
                              <div key={unit.id} className="flex items-center space-x-3 text-sm text-gray-600">
                                <input
                                  type="checkbox"
                                  checked={selectedUnits.includes(unit.id)}
                                  onChange={() => {
                                    setSelectedUnits(prev => {
                                      const newSelected = [...prev];
                                      if (newSelected.includes(unit.id)) {
                                        return newSelected.filter(id => id !== unit.id);
                                      } else {
                                        return [...newSelected, unit.id];
                                      }
                                    });
                                  }}
                                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                />
                                <span>{unit.name}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Add Task Button - After Subjects */}
              <div className="mt-6 pt-6 border-t border-gray-200">
                <button 
                  className={`w-full px-6 py-3 rounded-lg font-medium transition-colors ${
                    isCreatingTask || !taskName.trim() || (selectedSubjects.length === 0 && selectedUnits.length === 0)
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                  onClick={handleCreateTask}
                  disabled={isCreatingTask || !taskName.trim() || (selectedSubjects.length === 0 && selectedUnits.length === 0)}
                >
                  {isCreatingTask ? 'Creating...' : 'Create Task'}
                </button>
              </div>

              {/* Estimated Time */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Estimated Time (Minutes)
                </label>
                <input
                  type="number"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={estimatedTime}
                  onChange={(e) => setEstimatedTime(Number(e.target.value))}
                  min="1"
                />
              </div>

              {/* Subject, Unit and Date Info */}
              {(selectedSubjectName || selectedUnits.length > 0) && selectedDate && (
                <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="text-sm text-gray-600">
                    {selectedSubjectName && <div className="mb-1"><strong>Subject:</strong> {selectedSubjectName}</div>}
                    {selectedUnits.length > 0 && (
                      <div className="mb-1">
                        <strong>Unit:</strong> {
                          subjects
                            .flatMap(s => s.units || [])
                            .find(u => u.id === selectedUnits[0])?.name || 'Unknown Unit'
                        }
                      </div>
                    )}
                    <div><strong>Date:</strong> {new Date(selectedDate).toLocaleDateString('en-US', { 
                      weekday: 'long', 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })}</div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end space-x-4 p-6 border-t border-gray-200 bg-gray-50">
              <div className="flex items-center space-x-2 text-gray-500">
                <div className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-blue-600 text-xs">ℹ️</span>
                </div>
                <span className="text-sm">Information</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MaxFlexCalendarView;
