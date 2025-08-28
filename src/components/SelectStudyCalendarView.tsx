import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus, X, Settings, ChevronDown, Lock } from '../icons';
import { fetchPlanFeatures, fetchSubjects, SubjectDto, createStudyTask, StudyTaskResponse, fetchCustomTasks } from '../api/actions';

// Local interface extending StudyTaskResponse with additional properties
interface LocalTaskResponse extends StudyTaskResponse {
  subjectName?: string;
  unitName?: string;
  unitId?: string;
}
import { loadPlannerConfig, generateScheduleWeeks } from '../utils/plan';

interface SelectStudyCalendarViewProps {
  onNavigate: (screen: string) => void;
}

interface PlanFeature {
  id: string;
  planId: string;
  name: string;
}

const SelectStudyCalendarView: React.FC<SelectStudyCalendarViewProps> = () => {
  const { planId } = useParams<{ planId: string }>();
  const navigate = useNavigate();
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [viewMenuOpen, setViewMenuOpen] = useState(false);
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [currentView, setCurrentView] = useState<'Day' | 'Week' | 'Month'>('Month');
  const [taskName, setTaskName] = useState('');
  const [selectedTaskType, setSelectedTaskType] = useState('Practice Questions');
  const [selectedSubject, setSelectedSubject] = useState('');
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
  const [tasks, setTasks] = useState<LocalTaskResponse[]>([]);
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
  const [forceUpdate, setForceUpdate] = useState<number>(Date.now());

  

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
              const parsedTasks: LocalTaskResponse[] = JSON.parse(storedTasks);
              console.log('Loaded tasks from local storage:', parsedTasks);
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
              // Convert CustomTaskDto to LocalTaskResponse format
              // Note: These won't have proper dates, so they'll show as today's tasks
                              const convertedTasks: LocalTaskResponse[] = fetchedTasks.map(task => ({
                  id: task.id,
                  studyScheduleId: task.studyScheduleId,
                  subjectId: task.subjectId,
                  taskName: task.taskName,
                  taskType: task.taskType,
                  preselectionType: task.preselectionType,
                  taskDate: new Date().toISOString().split('T')[0], // Default to today
                  createdAt: task.createdAt,
                  subjectName: 'Unknown Subject', // Default subject name for API tasks
                  unitName: undefined, // No unit info for existing tasks
                  unitId: undefined // No unit ID for existing tasks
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
  }, [forceUpdate]);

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
    console.log('Loaded planner config:', config);
    
    if (!config) {
      console.log('No planner config found, using fallback week');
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

    console.log('Generating schedule weeks with config:', {
      startDate: config.startDateIso,
      endDate: config.endDateIso,
      studyDays: config.studyDays,
      unavailableDates: config.unavailableDates,
      subjects: config.subjects
    });
    
    const weeks = generateScheduleWeeks(config);
    console.log('Generated schedule weeks:', weeks);
    
    return weeks;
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
  }, [scheduleWeeks, currentView, currentPeriod]);

  // Convert filtered weeks back to days for rendering
  const filteredWeekDays = useMemo(() => {
    const allDays = filteredScheduleWeeks.flatMap(week => week.days);
    console.log('All days before filtering:', allDays);
    
    const availableDays = allDays.filter(day => {
      // Check if the day has the isUnavailable property (ScheduledDay type)
      if ('isUnavailable' in day) {
        const isUnavailable = day.isUnavailable;
        console.log(`Day ${day.iso} - isUnavailable: ${isUnavailable}`);
        return !isUnavailable;
      }
      // If it doesn't have the property, include it (fallback for other day types)
      console.log(`Day ${day.iso} - no isUnavailable property, including`);
      return true;
    });
    
    console.log('Available days after filtering:', availableDays);
    
    return availableDays.map(day => ({
      date: day.iso,
      dayName: day.dayName.substring(0, 3), // Short day name
      dayNumber: parseInt(day.dateLabel),
      isToday: 'isToday' in day ? day.isToday : day.iso === new Date().toISOString().split('T')[0]
    }));
  }, [filteredScheduleWeeks]);

  // Navigation functions for different views
  const handlePreviousPeriod = () => {
    console.log(`Navigating to previous ${currentView} view`);
    setCurrentPeriod(prev => prev - 1);
  };

  const handleNextPeriod = () => {
    console.log(`Navigating to next ${currentView} view`);
    setCurrentPeriod(prev => prev + 1);
  };

  const handleToday = () => {
    console.log('Navigating to today');
    setCurrentPeriod(0);
  };

  const getTasksForDate = (date: string): LocalTaskResponse[] => {
    // Normalize the date to ensure consistent format comparison
    const normalizedDate = date.split('T')[0]; // Remove time part if present
    
    const tasksForDate = tasks.filter(task => {
      // Normalize task date as well
      const normalizedTaskDate = task.taskDate ? task.taskDate.split('T')[0] : '';
      
      // Only filter by date, not by subjects - show all tasks for the date
      const dateMatches = normalizedTaskDate === normalizedDate;
      
      console.log(`Comparing date: "${normalizedDate}" with task date: "${normalizedTaskDate}"`);
      console.log(`Date match: ${dateMatches}, task subject ID: ${task.subjectId}`);
      
      return dateMatches;
    });
    
    console.log(`Getting tasks for date ${date} (normalized: ${normalizedDate}):`, tasksForDate);
    console.log('All tasks:', tasks);
    return tasksForDate;
  };

  const handleAddTask = (date: string, subject?: string) => {
    setSelectedDate(date);
    if (subject) setSelectedSubjectName(subject); // Store the subject name for display
    if (subject) setSelectedSubject(subject); // Store the subject ID for API
    setShowAddTaskModal(true);
  };

  const handleCreateTask = async () => {
    if (!taskName.trim() || !selectedDate) {
      alert('Please fill in all required fields');
      return;
    }
    
    // For UBooks tasks, require a selected subject
    if (selectedTaskType === 'UBooks' && selectedSubjects.length === 0) {
      alert('Please select a subject for UBooks review');
      return;
    }
    
    // For other task types, ensure at least one subject is selected
    if (selectedTaskType !== 'UBooks' && selectedSubjects.length === 0 && !selectedSubject) {
      alert('Please select at least one subject for the task');
      return;
    }

    const scheduleId = localStorage.getItem('currentScheduleId');
    if (!scheduleId) {
      alert('No study schedule found. Please create a schedule first.');
      return;
    }

    setIsCreatingTask(true);
    try {
      // Determine the subject information based on task type and selections
      let finalSubjectId: string;
      let finalSubjectName: string;
      
      console.log('Task creation debug info:', {
        selectedTaskType,
        selectedSubjects,
        selectedSubject,
        selectedSubjectName,
        subjects: subjects.map(s => ({ id: s.id, name: s.name })),
        allSubjects
      });
      
      console.log('Subjects array details:', subjects);
      console.log('Selected subjects array:', selectedSubjects);
      
      if (selectedTaskType === 'UBooks') {
        // For UBooks tasks, use the selected UBooks subject
        if (selectedSubjects.length === 0) {
          throw new Error('Please select a UBooks subject');
        }
        // Find the actual subject object from the subjects list
        const selectedSubjectObj = subjects.find(s => s.name === selectedSubjects[0]);
        console.log('UBooks subject selection:', {
          selectedSubjectName: selectedSubjects[0],
          foundSubjectObj: selectedSubjectObj,
          allSubjects: subjects.map(s => ({ id: s.id, name: s.name }))
        });
        
        if (selectedSubjectObj) {
          finalSubjectId = selectedSubjectObj.id;  // Use the actual subject ID
          finalSubjectName = selectedSubjectObj.name; // Use the subject name
          console.log('Using subject object:', { id: selectedSubjectObj.id, name: selectedSubjectObj.name });
        } else {
          // Fallback if subject not found in the list
          finalSubjectId = selectedSubjects[0];
          finalSubjectName = selectedSubjects[0];
          console.log('Fallback to selected subject name:', selectedSubjects[0]);
        }
      } else {
        // For other task types, use selected subjects from the form
        if (selectedSubjects.length > 0) {
          // If subjects are selected in the form, use the first one
          const selectedSubjectObj = subjects.find(s => s.id === selectedSubjects[0]);
          if (selectedSubjectObj) {
            finalSubjectId = selectedSubjectObj.id;  // Use the actual subject ID
            finalSubjectName = selectedSubjectObj.name; // Use the subject name
          } else {
            // Fallback if subject not found in the list
            finalSubjectId = selectedSubjects[0];
            finalSubjectName = selectedSubjects[0];
          }
        } else if (selectedSubject && selectedSubjectName) {
          // If specific subject is selected (from subject picker)
          finalSubjectId = selectedSubject;
          finalSubjectName = selectedSubjectName;
        } else {
          // If no subjects selected, use the first available subject as default
          if (subjects.length > 0) {
            // Use the first subject from the fetched subjects
            finalSubjectId = subjects[0].id;
            finalSubjectName = subjects[0].name;
          } else if (allSubjects.length > 0) {
            // Fallback to subjects from planner config
            finalSubjectId = allSubjects[0];
            finalSubjectName = allSubjects[0];
          } else {
            throw new Error('No subjects available for task creation');
          }
        }
      }
      
      console.log('Final subject selection:', { finalSubjectId, finalSubjectName });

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

      const taskData = {
        studyScheduleId: scheduleId,
        subjectId: finalSubjectId,
        subjectName: finalSubjectName,
        unitId: finalUnitId,
        unitName: finalUnitName,
        taskDate: selectedDate,
        taskName: taskName.trim(),
        taskType: selectedTaskType,
        preselectionType: selectedTaskType === 'UBooks' ? 'UBooks Review' : selectedQuestionModes.join(', '),
        estimatedTimeMinutes: estimatedTime
      };
      
      console.log('Final task data being sent:', taskData);

      console.log('Creating task with data:', taskData);
      const response = await createStudyTask(taskData);
      console.log('Task created:', response);

      // Add the new task to local storage with additional properties
      const taskWithDate: LocalTaskResponse = {
        ...response,
        taskDate: selectedDate, // Add the taskDate since it's not in the API response
        subjectName: finalSubjectName, // Add the subjectName for display purposes
        unitName: finalUnitName, // Add the unitName for display purposes
        unitId: finalUnitId // Add the unitId for navigation purposes
      };
      
      // Save to local storage for proper date filtering
      const storedTasksKey = `tasks_${scheduleId}`;
      const currentTasks: LocalTaskResponse[] = JSON.parse(localStorage.getItem(storedTasksKey) || '[]');
      const updatedTasks: LocalTaskResponse[] = [...currentTasks, taskWithDate];
      localStorage.setItem(storedTasksKey, JSON.stringify(updatedTasks));
      
      console.log('Task saved to local storage with date:', taskWithDate);
      console.log('All tasks in localStorage after save:', updatedTasks);

      // Update the tasks state
      setTasks(updatedTasks);
      console.log('Tasks state updated:', updatedTasks);

      // Reset form and close modal
      setTaskName('');
      setSelectedTaskType('Practice Questions');
      setSelectedSubject('');
      setSelectedSubjectName('');
      setSelectedDate('');
      setEstimatedTime(30);
      setSelectedQuestionModes(['Unused']);
      setSelectedSubjects([]);
      setSelectedUnits([]);
      setShowAddTaskModal(false);

      // Force a re-render by updating a timestamp
      setForceUpdate(Date.now());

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
    } catch (err) {
      console.error('Failed to create task:', err);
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
                return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
              })()}
              {currentView === 'Week' && (() => {
                const baseDate = getTargetDate();
                const weekStart = new Date(baseDate);
                weekStart.setDate(baseDate.getDate() - baseDate.getDay());
                const weekEnd = new Date(weekStart);
                weekEnd.setDate(weekStart.getDate() + 6);
                return `${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
              })()}
              {currentView === 'Month' && (() => {
                const date = getTargetDate();
                return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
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

              {/* Created Tasks Section - Below Plan Features */}
              {(() => {
                const tasksForDate = getTasksForDate(day.date);
                console.log(`Rendering tasks for date ${day.date}:`, tasksForDate);
                if (tasksForDate.length > 0) {
                  return (
                    <div className="mt-4">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">Created Tasks for {day.date}:</h4>
                      <div className="space-y-3">
                        {tasksForDate.map((task) => (
                          <div key={task.id} className="flex items-center justify-between py-3 px-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl border border-blue-200">
                            <div className="flex items-center space-x-3">
                              <span className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 text-lg">✓</span>
                              <div>
                                <span className="text-gray-900 font-medium">{task.taskName}</span>
                                <div className="text-sm text-gray-600">Subject: {task.subjectName || task.subjectId}</div>
                              </div>
                            </div>
                            <div className="flex items-center space-x-3">
                              <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-medium">
                                {task.taskType}
                              </span>
                              <span className="text-gray-500 text-sm">
                                {task.preselectionType}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }
                return null;
              })()}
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
                      onClick={() => {
                        setSelectedTaskType(type);
                        // Clear selected subjects when switching task types
                        if (type !== 'UBooks') {
                          setSelectedSubjects([]);
                        }
                      }}
                    >
                      {selectedTaskType === type && (
                        <span className="mr-2">✓</span>
                      )}
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Preselections - Only show for non-UBooks tasks */}
              {selectedTaskType !== 'UBooks' && (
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
                        { label: 'Unused', count: '100', total: '3005', locked: false },
                        { label: 'Marked', count: '0', total: '0', locked: false },
                        { label: 'Correct', count: '0', total: '0', locked: false },
                        { label: 'Incorrect', count: '0', total: '0', locked: false },
                        { label: 'Omitted', count: '0', total: '0', locked: false }
                      ].map((item) => (
                        <div key={item.label} className="flex items-center space-x-3">
                          <input
                            type="checkbox"
                            checked={selectedQuestionModes.includes(item.label)}
                            onChange={() => {
                              if (selectedQuestionModes.includes(item.label)) {
                                setSelectedQuestionModes(prev => prev.filter(mode => mode !== item.label));
                              } else {
                                setSelectedQuestionModes(prev => [...prev, item.label]);
                              }
                            }}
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
            )}
            
                          {/* Review UBooks Section - Only show when UBooks is selected */}
              {selectedTaskType === 'UBooks' && (
                <div>
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-5 h-5 bg-green-100 rounded flex items-center justify-center">
                      <span className="text-green-600 text-xs">📚</span>
                    </div>
                    <label className="text-sm font-medium text-gray-700">Review UBooks</label>
                  </div>
                  <div className="space-y-3 max-h-60 overflow-y-auto border border-gray-200 rounded-lg p-4">
                    {subjects.length > 0 ? (
                      subjects.map((subject) => (
                        <div key={subject.id} className="flex items-center justify-between py-3 px-3 hover:bg-gray-50 rounded-lg transition-colors duration-200">
                          <div className="flex items-center space-x-3">
                            <input
                              type="radio"
                              name="ubookSubject"
                              value={subject.name}
                              checked={selectedSubjects.includes(subject.name)}
                              onChange={() => {
                                setSelectedSubjects([subject.name]);
                              }}
                              className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                            />
                            <span className="text-sm font-medium text-gray-700">{subject.name}</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className="text-sm text-gray-500 font-mono">
                              {subject.units ? `${subject.units.length} Units` : '0 Units'}
                            </span>
                            {subject.units && subject.units.length > 0 && (
                              <button 
                                className="text-gray-400 hover:text-gray-600 p-1"
                                onClick={() => {
                                  // Toggle expanded state for this subject
                                  setExpandedSubjects(prev => ({ 
                                    ...prev, 
                                    [subject.id]: !prev[subject.id] 
                                  }));
                                }}
                              >
                                {expandedSubjects[subject.id] ? (
                                  <ChevronDown size={14} />
                                ) : (
                                  <ChevronRight size={14} />
                                )}
                              </button>
                            )}
                          </div>
                          {/* Expandable Units Section */}
                          {expandedSubjects[subject.id] && subject.units && subject.units.length > 0 && (
                            <div className="pl-8 mt-2 space-y-2 border-l-2 border-gray-200">
                              {subject.units.map((unit) => (
                                <div key={unit.id} className="flex items-center space-x-3 py-2 text-sm text-gray-600">
                                  <span className="w-2 h-2 bg-gray-400 rounded-full"></span>
                                  <span className="flex-1">{unit.name}</span>
                                  <span className="text-xs text-gray-500">
                                    Unit
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-4 text-gray-500">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500 mx-auto mb-2"></div>
                        <span className="text-sm">Loading subjects...</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Created Tasks Section - Below Subjects */}
              {(() => {
                const tasksForDate = getTasksForDate(selectedDate);
                if (tasksForDate.length > 0) {
                  return (
                    <div className="mt-6 pt-6 border-t border-gray-200">
                      <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                        <span className="w-6 h-6 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 text-sm mr-2">📋</span>
                        Created Tasks
                      </h3>
                      <div className="space-y-3">
                        {tasksForDate.map((task) => (
                          <div key={task.id} className="flex items-center justify-between py-3 px-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl border border-blue-200">
                            <div className="flex items-center space-x-3">
                              <span className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 text-lg">✓</span>
                              <div>
                                <span 
                                  className={`font-medium ${
                                    task.taskType === 'Practice Questions' 
                                      ? 'text-blue-600 hover:text-blue-800 cursor-pointer underline' 
                                      : 'text-gray-900'
                                  }`}
                                  onClick={() => {
                                    if (task.taskType === 'Practice Questions') {
                                      // Store task details for CreateTest page
                                      const taskDetails = {
                                        taskName: task.taskName,
                                        selectedSubjects: [task.subjectId],
                                        selectedUnits: task.unitId ? [task.unitId] : [],
                                        selectedQuestionModes: ['Unused'], // Default to Unused
                                        estimatedTime: 30, // Default time
                                        taskDate: task.taskDate
                                      };
                                      localStorage.setItem('practiceQuestionTaskDetails', JSON.stringify(taskDetails));
                                      
                                      // Navigate to CreateTest page
                                      navigate('/qbank/createtest');
                                    }
                                  }}
                                >
                                  {task.taskName}
                                </span>
                                <div className="text-sm text-gray-600">
                                  Subject: {task.subjectName || task.subjectId}
                                  {task.unitName && <span className="ml-2">• Unit: {task.unitName}</span>}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center space-x-3">
                              <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-medium">
                                {task.taskType}
                              </span>
                              <span className="text-gray-500 text-sm">
                                {task.preselectionType}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }
                return null;
              })()}

              {/* Add Task Button - After Tasks */}
              <div className="mt-6 pt-6 border-t border-gray-200">
                <button 
                  className={`w-full px-6 py-3 rounded-lg font-medium transition-colors ${
                    isCreatingTask || !taskName.trim() || 
                    (selectedTaskType === 'UBooks' && selectedSubjects.length === 0) ||
                    (selectedTaskType !== 'UBooks' && (selectedSubjects.length === 0 && selectedUnits.length === 0) && !selectedSubject)
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                  onClick={handleCreateTask}
                  disabled={isCreatingTask || !taskName.trim() || 
                    (selectedTaskType === 'UBooks' && selectedSubjects.length === 0) ||
                    (selectedTaskType !== 'UBooks' && (selectedSubjects.length === 0 && selectedUnits.length === 0) && !selectedSubject)}
                >
                  {isCreatingTask ? 'Creating...' : selectedTaskType === 'UBooks' ? 'Create UBooks Task' : 'Create Task'}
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

export default SelectStudyCalendarView;
