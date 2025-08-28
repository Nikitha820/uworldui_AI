import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, ChevronLeft, ChevronRight, Plus, X, Settings, ChevronDown } from '../icons';
import { generateScheduleWeeks, loadPlannerConfig } from '../utils/plan';
import { fetchDateWiseLessons, DateWiseLessonDto, StudyLessonDto, createStudyTask, CustomTaskDto, fetchSubjects, SubjectDto, fetchCurriculumUBooks, fetchSchedulesByPlan } from '../api/actions';
 
interface CalendarViewProps {
  onNavigate: (screen: string) => void;
}
 
const CalendarView: React.FC<CalendarViewProps> = () => {
  const navigate = useNavigate();
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [expanded, setExpanded] = useState<{[iso: string]: boolean}>({});
  const [viewMenuOpen, setViewMenuOpen] = useState(false);
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
  const [currentView, setCurrentView] = useState<'Day' | 'Week' | 'Month'>('Month');
  const [lessons, setLessons] = useState<DateWiseLessonDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ubooksLessons, setUbooksLessons] = useState<DateWiseLessonDto[]>([]);
  const [taskName, setTaskName] = useState('');
  const [selectedTaskType, setSelectedTaskType] = useState('Practice Questions');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedSubjectName, setSelectedSubjectName] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [estimatedTime, setEstimatedTime] = useState(30);
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const [selectedQuestionModes, setSelectedQuestionModes] = useState<string[]>(['Unused']);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [selectedUnits, setSelectedUnits] = useState<string[]>([]);
  const [expandedSubjects, setExpandedSubjects] = useState<{ [key: string]: boolean }>({});
 
  // Fetch lessons and custom tasks when component mounts
  useEffect(() => {
    const fetchData = async () => {
      let scheduleId = localStorage.getItem('currentScheduleId');
      if (!scheduleId) {
        // Attempt to derive schedule id using currentPlanId
        const currentPlanId = localStorage.getItem('currentPlanId');
        if (currentPlanId) {
          try {
            const schedules = await fetchSchedulesByPlan(currentPlanId);
            if (Array.isArray(schedules) && schedules.length > 0 && schedules[schedules.length - 1]?.id) {
              scheduleId = schedules[schedules.length - 1].id as string;
              localStorage.setItem('currentScheduleId', scheduleId);
            }
          } catch (e) {
            console.warn('Failed to recover scheduleId via currentPlanId', e);
          }
        }
      }
      if (!scheduleId) {
        console.log('No schedule ID found, using mock data');
        return;
      }

      setLoading(true);
      setError(null);
      try {
        // Fetch in parallel but tolerate missing optional endpoints (e.g. UBooks)
        const results = await Promise.allSettled([
          fetchDateWiseLessons(scheduleId),
          fetchCurriculumUBooks(scheduleId),
        ]);

        let fetchedLessons: DateWiseLessonDto[] = [];
        let fetchedUbooks: DateWiseLessonDto[] = [];

        if (results[0].status === 'fulfilled') {
          fetchedLessons = results[0].value;
        } else {
          console.warn('Failed to fetch lessons:', results[0].reason);
          setError('Failed to load study schedule');
        }

        if (results[1].status === 'fulfilled') {
          fetchedUbooks = results[1].value;
        } else {
          // UBooks endpoint may not exist in some backends; ignore 404
          console.warn('Failed to fetch UBooks lessons (optional):', results[1].reason);
        }

        setLessons(fetchedLessons);
        setUbooksLessons(fetchedUbooks);
        console.log('Fetched lessons:', fetchedLessons);
        console.log('Fetched UBooks lessons:', fetchedUbooks);
      } catch (err) {
        console.error('Failed to fetch data:', err);
        setError('Failed to load study schedule');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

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
 
  const scheduleWeeks = useMemo(() => {
    const cfg = loadPlannerConfig();
    if (!cfg) return [] as ReturnType<typeof generateScheduleWeeks>;
    return generateScheduleWeeks(cfg);
  }, []);
 
  const allSubjects = useMemo(() => loadPlannerConfig()?.subjects || [], []);
  const [activeSubjects, setActiveSubjects] = useState<string[]>(allSubjects);
  const [draftSubjects, setDraftSubjects] = useState<string[]>(allSubjects);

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

  const filterWeeksByView = (weeks: ReturnType<typeof generateScheduleWeeks>) => {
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

  // Filtered schedule weeks based on current view
  const filteredScheduleWeeks = useMemo(() => {
    return filterWeeksByView(scheduleWeeks);
  }, [scheduleWeeks, currentView, currentPeriod]);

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
 
  // Get real tasks from API data instead of mock data
  function getTasksForDateAndSubject(date: string, subject: string): StudyLessonDto[] {
    const dayLessons = lessons.find(lesson => lesson.date === date && lesson.subjectName === subject);
    return dayLessons?.lessons || [];
  }

  // Get custom tasks for a specific date and subject
  function getCustomTasksForDateAndSubject(date: string, subjectId: string): CustomTaskDto[] {
    const scheduleId = localStorage.getItem('currentScheduleId');
    if (scheduleId) {
      const storedTasksKey = `tasks_${scheduleId}`;
      const storedTasks = localStorage.getItem(storedTasksKey);
      
      if (storedTasks) {
        try {
          const parsedTasks = JSON.parse(storedTasks);
          const normalizedDate = date.split('T')[0]; // Remove time part if present
          
          console.log('Retrieving tasks for date:', normalizedDate, 'subjectId:', subjectId);
          console.log('Available stored tasks:', parsedTasks);
          
          // Filter tasks by date and subject (both subjectId and subjectName for flexibility)
          const filteredTasks = parsedTasks.filter((task: { taskDate?: string; subjectId?: string; subjectName?: string; taskName?: string }) => {
            if (!task.taskDate) return false;
            
            const normalizedTaskDate = task.taskDate.split('T')[0];
            const dateMatches = normalizedTaskDate === normalizedDate;
            
            // Check if subject matches by either ID or name
            const subjectMatches = task.subjectId === subjectId || task.subjectName === subjectId;
            
            console.log('Task:', task.taskName || 'Unknown', 'Date match:', dateMatches, 'Subject match:', subjectMatches, 'Task date:', normalizedTaskDate, 'Task subject:', task.subjectId || task.subjectName);
            
            return dateMatches && subjectMatches;
          });
          
          console.log('Filtered tasks for display:', filteredTasks);
          return filteredTasks;
        } catch (error) {
          console.error('Failed to parse stored tasks:', error);
        }
      }
    }
    
    return [];
  }

  // Get all custom tasks for a specific date (regardless of subject)
  function getAllCustomTasksForDate(date: string): (CustomTaskDto & { taskDate?: string; subjectName?: string })[] {
    const scheduleId = localStorage.getItem('currentScheduleId');
    if (scheduleId) {
      const storedTasksKey = `tasks_${scheduleId}`;
      const storedTasks = localStorage.getItem(storedTasksKey);
      
      if (storedTasks) {
        try {
          const parsedTasks = JSON.parse(storedTasks);
          const normalizedDate = date.split('T')[0];
          
          return parsedTasks.filter((task: { taskDate?: string }) => {
            if (!task.taskDate) return false;
            const normalizedTaskDate = task.taskDate.split('T')[0];
            return normalizedTaskDate === normalizedDate;
          });
        } catch (error) {
          console.error('Failed to parse stored tasks:', error);
        }
      }
    }
    
    return [];
  }

  // Get UBooks lessons for a specific date and subject
  function getUbooksLessonsForDateAndSubject(date: string, subjectName: string): StudyLessonDto[] {
    const dayUbooks = ubooksLessons.find(lesson => lesson.date === date && lesson.subjectName === subjectName);
    return dayUbooks?.lessons || [];
  }

  // Handle UBooks lesson click
  const handleUbookLessonClick = (lessonId: string) => {
    navigate(`/ubooks/lesson/${lessonId}`);
  };

  // Fallback to mock tasks if no real data is available
  function getMockTasks(subject: string) {
    return [
      { id: `${subject}-1`, title: `${abbr(subject)} 1 UBook`, badge: 'Review UBooks', count: '4 Concepts', time: '12 mins' },
      { id: `${subject}-2`, title: `${subject}-1 Quiz`, badge: 'Review Flashcards', count: '9 Cards', time: '09 mins' },
      { id: `${subject}-3`, title: `${subject}-2 UBook`, badge: 'Review UBooks', count: '4 Concepts', time: '42 mins' },
      { id: `${subject}-4`, title: `${subject}-2 Quiz`, badge: 'Review Flashcards', count: '32 Cards', time: '32 mins' },
    ];
  }
 
  function abbr(subject: string) {
    const map: Record<string, string> = {
      Biology: 'BIO',
      Biochemistry: 'BIOC',
      Physics: 'PHY',
      'General Chemistry': 'GC',
      'Organic Chemistry': 'OC',
      'Behavioral Sciences': 'BS',
      'Critical Analysis & Reasoning Skills': 'CARS',
      CARS: 'CARS',
    };
    return map[subject] ?? subject.toUpperCase();
  }

  function getSubjectId(subjectName: string): string {
    // Find the subject ID from the lessons data
    const subjectLesson = lessons.find(lesson => lesson.subjectName === subjectName);
    return subjectLesson ? subjectLesson.subjectId : subjectName; // Return ID if found, otherwise name as fallback
  }
 
  const handleAddTask = (date?: string, subject?: string, subjectId?: string) => {
    if (date) setSelectedDate(date);
    if (subject) setSelectedSubjectName(subject); // Store the subject name for display
    if (subjectId) setSelectedSubject(subjectId); // Store the subject ID for API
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
            finalSubjectName = 'Unknown Subject'; // Use a default name instead of ID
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
            finalSubjectName = 'Unknown Subject'; // Use a default name instead of ID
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
      const taskWithDate = {
        ...response,
        taskDate: selectedDate, // Add the taskDate since it's not in the API response
        subjectName: finalSubjectName // Add the subjectName for display purposes
      };
      
      // Save to local storage for proper date filtering
      const storedTasksKey = `tasks_${scheduleId}`;
      const currentTasks = JSON.parse(localStorage.getItem(storedTasksKey) || '[]');
      const updatedTasks = [...currentTasks, taskWithDate];
      localStorage.setItem(storedTasksKey, JSON.stringify(updatedTasks));
      
      console.log('Task saved to local storage with date:', taskWithDate);
      console.log('All tasks in localStorage after save:', updatedTasks);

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

      // Refresh lessons to show the new task
      const [fetchedLessons, fetchedUbooks] = await Promise.all([
        fetchDateWiseLessons(scheduleId),
        fetchCurriculumUBooks(scheduleId)
      ]);
      setLessons(fetchedLessons);
      setUbooksLessons(fetchedUbooks);

      // Force a re-render to show the new task
      setExpanded(prev => ({ ...prev }));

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
 
  return (
    <div className="min-h-screen bg-white p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-500 rounded-xl flex items-center justify-center shadow-lg">
              <Calendar className="text-white" size={20} />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Study Planner</h1>
          </div>
         
          <div className="flex items-center space-x-4">
            <button className="px-4 py-2 bg-gradient-to-r from-purple-500 to-blue-500 text-white text-sm font-medium rounded-lg hover:from-purple-600 hover:to-blue-600 transition-all duration-200 shadow-md">
              Overdue Tasks 🔔
            </button>
          </div>
        </div>
 
        {/* Calendar Header */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button 
                className="px-4 py-2 bg-gradient-to-r from-purple-500 to-blue-500 text-white text-sm font-medium rounded-lg hover:from-purple-600 hover:to-blue-600 transition-all duration-200 shadow-sm"
                onClick={handleToday}
              >
                Today
              </button>
              <div className="flex items-center space-x-3">
                <button 
                  className="w-10 h-10 bg-gray-50 hover:bg-gray-100 rounded-lg flex items-center justify-center transition-colors duration-200"
                  onClick={handlePreviousPeriod}
                >
                  <ChevronLeft className="text-gray-600" size={20} />
                </button>
                <span className="text-xl font-bold text-gray-900 px-4">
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
                </span>
                <button 
                  className="w-10 h-10 bg-gray-50 hover:bg-gray-100 rounded-lg flex items-center justify-center transition-colors duration-200"
                  onClick={handleNextPeriod}
                >
                  <ChevronRight className="text-gray-600" size={20} />
                </button>
              </div>
            </div>
 
            <div className="flex items-center space-x-4">
              {/* View dropdown */}
              <div className="relative">
                <button
                  className="px-4 py-2 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-all duration-200 shadow-sm flex items-center space-x-2"
                  onClick={() => setViewMenuOpen((v) => !v)}
                >
                  <span>{currentView} View</span>
                  <ChevronDown size={14} className={viewMenuOpen ? 'transform rotate-180' : ''} />
                </button>
                {viewMenuOpen && (
                  <div className="absolute mt-2 w-40 rounded-xl border border-gray-200 bg-white shadow-lg z-10 overflow-hidden">
                    {(['Day','Week','Month'] as const).map((label) => (
                      <button
                        key={label}
                        disabled={label === currentView}
                        onClick={() => { 
                          setCurrentView(label); 
                          setCurrentPeriod(0); // Reset to current period when changing views
                          setViewMenuOpen(false); 
                        }}
                        className={`w-full text-left px-4 py-3 text-sm transition-colors duration-200 ${
                          label === currentView 
                            ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white' 
                            : 'hover:bg-gray-50 text-gray-700'
                        }`}
                      >
                        {label} View
                      </button>
                    ))}
                  </div>
                )}
              </div>
 
              {/* Filter dropdown */}
              <div className="relative">
                <button
                  className="px-4 py-2 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-all duration-200 shadow-sm flex items-center space-x-2"
                  onClick={() => { setDraftSubjects(activeSubjects); setFilterMenuOpen((v) => !v); }}
                >
                  <span>Filter</span>
                  <ChevronDown size={14} />
                </button>
                {filterMenuOpen && (
                  <div className="absolute right-0 mt-2 w-72 rounded-xl border border-gray-200 bg-white shadow-lg p-4 z-10">
                    <div className="text-lg font-bold text-gray-900 mb-4">Filters</div>
                    <label className="flex items-center space-x-2 mb-3">
                      <input
                        type="checkbox"
                        className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                        checked={draftSubjects.length === allSubjects.length}
                        onChange={(e) => setDraftSubjects(e.target.checked ? allSubjects : [])}
                      />
                      <span className="text-sm text-gray-700">Select All</span>
                    </label>
                    <div className="max-h-60 overflow-y-auto pr-1 space-y-2">
                      {allSubjects.map((s) => {
                        const checked = draftSubjects.includes(s);
                        return (
                          <label key={s} className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                              checked={checked}
                              onChange={(e) => {
                                setDraftSubjects((prev) => e.target.checked ? [...prev, s] : prev.filter((x) => x !== s));
                              }}
                            />
                            <span className="text-sm text-gray-700">{s}</span>
                          </label>
                        );
                      })}
                    </div>
                    <div className="flex items-center justify-end space-x-3 mt-5">
                      <button
                        disabled={draftSubjects.length === 0}
                        className={`px-3 py-2 text-sm rounded-lg transition-colors duration-200 ${
                          draftSubjects.length === 0 
                            ? 'text-gray-400 cursor-not-allowed' 
                            : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
                        }`}
                        onClick={() => setDraftSubjects([])}
                      >
                        Clear
                      </button>
                      <button
                        className="px-4 py-2 bg-gradient-to-r from-purple-500 to-blue-500 text-white text-sm font-medium rounded-lg hover:from-purple-600 hover:to-blue-600 transition-all duration-200"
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
                <button 
                  onClick={() => setSettingsMenuOpen((v) => !v)}
                  className="w-10 h-10 bg-gray-50 hover:bg-gray-100 rounded-lg flex items-center justify-center transition-colors duration-200"
                >
                  <Settings className="text-gray-600" size={20} />
                </button>
                {settingsMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-xl border border-gray-200 bg-white shadow-lg z-10 py-2 overflow-hidden">
                    <button className="w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors duration-200">Manage Plan Settings</button>
                    <button className="w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors duration-200">Task Type Settings</button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
 
        {/* Calendar Content */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {loading && (
            <div className="p-12 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
              <div className="text-gray-600 text-lg">Loading study schedule...</div>
            </div>
          )}
          
          {error && (
            <div className="p-12 text-center">
              <div className="text-red-600 text-lg mb-4">{error}</div>
              <button 
                onClick={() => window.location.reload()} 
                className="px-6 py-3 bg-gradient-to-r from-purple-500 to-blue-500 text-white font-medium rounded-lg hover:from-purple-600 hover:to-blue-600 transition-all duration-200 shadow-md"
              >
                Retry
              </button>
            </div>
          )}

          {!loading && !error && filteredScheduleWeeks.map((week, weekIdx) => (
            <div key={week.weekKey} className="">
              {/* Day rows */}
              {week.days
                .filter(day => !day.isUnavailable) // Filter out unavailable/marked-off dates
                .map((day, dayIdx) => {
                const isOpen = !!expanded[day.iso];
                const needsTopBorder = dayIdx === 0 && weekIdx > 0;
                return (
                  <div key={day.iso} className={`border-b border-gray-100 ${needsTopBorder ? 'border-t' : ''} last:border-b-0 hover:bg-gray-50 transition-colors duration-200`}>
                    <div className="flex items-center p-6">
                      <button
                        aria-label={isOpen ? 'Collapse' : 'Expand'}
                        className="mr-4 w-8 h-8 bg-gray-100 hover:bg-gray-200 rounded-lg flex items-center justify-center transition-colors duration-200"
                        onClick={() => setExpanded((e) => ({ ...e, [day.iso]: !isOpen }))}
                      >
                        {isOpen ? <ChevronDown size={16} className="text-gray-600" /> : <ChevronRight size={16} className="text-gray-600" />}
                      </button>
                      <div className="flex items-center space-x-4 w-40">
                        <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-500 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-md">
                          {day.dateLabel}
                        </div>
                        <span className="text-lg font-semibold text-gray-900">{day.dayName}</span>
                      </div>
                      <div className="flex-1" />
                    </div>
                    {isOpen && (
                      <div className="px-16 pb-6">
                        <div className="space-y-4">
                          {activeSubjects.map((subj) => {
                            const realTasks = getTasksForDateAndSubject(day.iso, subj);
                            const customTasksForDate = getCustomTasksForDateAndSubject(day.iso, getSubjectId(subj));
                            
                            return (
                              <details key={`${day.iso}-${subj}`} className="group">
                                <summary className="cursor-pointer text-lg font-semibold text-gray-800 group-open:text-purple-600 transition-colors duration-200 hover:text-purple-600">
                                  {subj}
                                </summary>
                                <div className="mt-4 ml-6 space-y-3">
                                  {(() => {
                                    const ubooksForDate = getUbooksLessonsForDateAndSubject(day.iso, subj);
                                    return realTasks.length > 0 || customTasksForDate.length > 0 || ubooksForDate.length > 0 ? (
                                      <>
                                        {/* UBooks Lessons Section */}
                                        {ubooksForDate.length > 0 && (
                                          <>
                                            <div className="mt-4 text-sm font-medium text-gray-700">
                                              <strong>UBooks Lessons:</strong>
                                            </div>
                                            {ubooksForDate.map((ubook) => (
                                              <div 
                                                key={ubook.lessonId} 
                                                className="flex items-center justify-between py-3 px-4 cursor-pointer hover:bg-purple-50 rounded-xl transition-all duration-200 border border-purple-100"
                                                onClick={() => handleUbookLessonClick(ubook.lessonId)}
                                              >
                                                <div className="flex items-center space-x-3">
                                                  <span className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center text-purple-600 text-lg">📚</span>
                                                  <span className="text-gray-900 font-medium">{ubook.lessonTitle}</span>
                                                </div>
                                                <div className="flex items-center space-x-4">
                                                  <span className="px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-xs font-medium">
                                                    {ubook.taskType}
                                                  </span>
                                                  <span className="text-gray-500 text-sm">
                                                    {ubook.unitTitle}
                                                  </span>
                                                  <span className="text-gray-500 text-sm">
                                                    {ubook.estimatedTimeMinutes} mins
                                                  </span>
                                                </div>
                                              </div>
                                            ))}
                                          </>
                                        )}
                                        
                                        {customTasksForDate.length > 0 && (
                                          <div className="mt-4 text-sm font-medium text-gray-700">
                                            <strong>Custom Tasks:</strong>
                                          </div>
                                        )}
                                        {customTasksForDate.map((task) => (
                                          <div key={task.id} className="flex items-center justify-between py-3 px-4 bg-blue-50 rounded-xl border border-blue-100">
                                            <div className="flex items-center space-x-3">
                                              <span className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 text-lg">○</span>
                                              <span className="text-gray-900 font-medium">{task.taskName}</span>
                                            </div>
                                            <div className="flex items-center space-x-4">
                                              <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-medium">
                                                {task.taskType}
                                              </span>
                                              <span className="text-gray-500 text-sm">
                                                Custom Task
                                              </span>
                                            </div>
                                          </div>
                                        ))}
                                      </>
                                    ) : (
                                      // Show mock tasks as fallback
                                      getMockTasks(subj).map((t) => (
                                        <div key={t.id} className="flex items-center justify-between py-3 px-4 bg-gray-50 rounded-xl border border-gray-100 hover:bg-gray-100 transition-colors duration-200">
                                          <div className="flex items-center space-x-3">
                                            <span className="w-8 h-8 bg-gray-200 rounded-lg flex items-center justify-center text-gray-600 text-lg">○</span>
                                            <span className="text-gray-900 font-medium">{t.title}</span>
                                          </div>
                                          <div className="flex items-center space-x-4">
                                            <span className="px-3 py-1 rounded-full bg-gray-200 text-gray-700 text-xs font-medium">{t.badge}</span>
                                            <span className="text-gray-500 text-sm">{t.count}</span>
                                            <span className="text-gray-500 text-sm">{t.time}</span>
                                          </div>
                                        </div>
                                      ))
                                    );
                                  })()}
                                 
                                </div>
                               
                              </details>
                            );
                          })}
                        </div>
                        
                        {/* Created Tasks Section - Below Subjects */}
                        {(() => {
                          const allCustomTasksForDay = getAllCustomTasksForDate(day.iso);
                          if (allCustomTasksForDay.length > 0) {
                            return (
                              <div className="mt-6 pt-6 border-t border-gray-200">
                                <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                                  <span className="w-6 h-6 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 text-sm mr-2">📋</span>
                                  Created Tasks
                                </h3>
                                <div className="space-y-3">
                                  {allCustomTasksForDay.map((task) => (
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
                                                  selectedUnits: [], // No unit info available for old API tasks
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
                                          {/* <div className="text-sm text-gray-600">Subject: {task.subjectId}</div> */}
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
                        
                        {/* Add Task Button for the Day - After Tasks */}
                        <div className="mt-6 pt-6 border-t border-gray-200">
                          <button
                            onClick={() => handleAddTask(day.iso)}
                            className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-lg hover:from-purple-600 hover:to-blue-600 transition-all duration-200 shadow-md"
                          >
                            <Plus size={16} />
                            <span className="font-medium">Add Task for {day.dayName}, {day.dateLabel}</span>
                          </button>
                        </div>

                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
 
      {/* Add Task Modal */}
      {showAddTaskModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl w-[600px] max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-900">Add Task</h3>
              <button
                onClick={() => setShowAddTaskModal(false)}
                className="w-8 h-8 bg-gray-100 hover:bg-gray-200 rounded-lg flex items-center justify-center transition-colors duration-200"
              >
                <X size={16} className="text-gray-600" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Task Name */}
              <div>
                <div className="flex items-center space-x-3 mb-3">
                  <div className="w-6 h-6 bg-purple-100 rounded-lg flex items-center justify-center">
                    <span className="text-purple-600 text-sm">📚</span>
                  </div>
                  <label className="text-sm font-semibold text-gray-700">
                    Task Name <span className="text-red-500">*</span>
                  </label>
                </div>
                <input
                  type="text"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                  placeholder="Enter task name"
                  value={taskName}
                  onChange={(e) => setTaskName(e.target.value)}
                />
                {!taskName.trim() && <p className="text-red-500 text-xs mt-2">You must enter a value</p>}
              </div>

              {/* Task Type */}
              <div>
                <div className="flex items-center space-x-3 mb-3">
                  <div className="w-6 h-6 bg-blue-100 rounded-lg flex items-center justify-center">
                    <span className="text-blue-600 text-sm">🛡️</span>
                  </div>
                  <label className="text-sm font-semibold text-gray-700">Task Type</label>
                </div>
                <div className="flex space-x-3">
                  {['Practice Questions', 'Flashcards', 'Focus Time', 'UBooks'].map((type) => (
                    <button
                      key={type}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                        selectedTaskType === type
                          ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-md'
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
                    <div className="w-6 h-6 bg-green-100 rounded-lg flex items-center justify-center">
                      <span className="text-green-600 text-sm">☰</span>
                    </div>
                    <label className="text-sm font-semibold text-gray-700">Preselections</label>
                  </div>

                {/* Question Mode */}
                <div className="mb-4">
                  <label className="block text-sm font-semibold text-gray-600 mb-3">Question Mode</label>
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
                          checked={selectedQuestionModes.includes(item.label)}
                          onChange={() => {
                            if (selectedQuestionModes.includes(item.label)) {
                              setSelectedQuestionModes(prev => prev.filter(mode => mode !== item.label));
                            } else {
                              setSelectedQuestionModes(prev => [...prev, item.label]);
                            }
                          }}
                          className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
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
                    <label className="text-sm font-semibold text-gray-600">Subjects and Units</label>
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
                            className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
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
                                  className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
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
                  <div className="w-6 h-6 bg-green-100 rounded-lg flex items-center justify-center">
                    <span className="text-green-600 text-sm">📚</span>
                  </div>
                  <label className="text-sm font-semibold text-gray-700">Review UBooks</label>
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
                            className="w-4 h-4 text-purple-600 border-gray-300 focus:ring-purple-500"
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
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-500 mx-auto mb-2"></div>
                      <span className="text-sm">Loading subjects...</span>
                    </div>
                  )}
                </div>
              </div>
            )}

              {/* Estimated Time */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Estimated Time (Minutes)
                </label>
                <input
                  type="number"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                  value={estimatedTime}
                  onChange={(e) => setEstimatedTime(Number(e.target.value))}
                  min="1"
                />
              </div>

              {/* Subject, Unit and Date Info */}
              {selectedDate && (
                <div className="p-4 bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl border border-purple-100">
                  <div className="text-sm text-gray-700">
                    {selectedSubjectName && (
                      <div className="mb-1"><strong>Subject:</strong> {selectedSubjectName}</div>
                    )}
                    {selectedUnits.length > 0 && (
                      <div className="mb-1">
                        <strong>Unit:</strong> {
                          subjects
                            .flatMap(s => s.units || [])
                            .find(u => u.id === selectedUnits[0])?.name || 'Unknown Unit'
                        }
                      </div>
                    )}
                    {selectedTaskType === 'UBooks' && selectedSubjects.length > 0 && (
                      <div className="mb-1"><strong>UBooks Subject:</strong> {selectedSubjects[0]}</div>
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
                              <button 
                  className={`px-6 py-3 rounded-lg font-medium transition-all duration-200 ${
                    isCreatingTask || !taskName.trim() || 
                    (selectedTaskType === 'UBooks' && selectedSubjects.length === 0) ||
                    (selectedTaskType !== 'UBooks' && (selectedSubjects.length === 0 && selectedUnits.length === 0) && !selectedSubject)
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : 'bg-gradient-to-r from-purple-500 to-blue-500 text-white hover:from-purple-600 hover:to-blue-600 shadow-md'
                  }`}
                  onClick={handleCreateTask}
                  disabled={isCreatingTask || !taskName.trim() || 
                    (selectedTaskType === 'UBooks' && selectedSubjects.length === 0) ||
                    (selectedTaskType !== 'UBooks' && (selectedSubjects.length === 0 && selectedUnits.length === 0) && !selectedSubject)}
                >
                {isCreatingTask ? 'Creating...' : selectedTaskType === 'UBooks' ? 'Create UBooks Task' : 'Create Task'}
              </button>
            </div>
          </div>
        </div>
      )}
 
      <footer className="mt-12 text-center text-sm text-gray-500">
        Copyright © EnsarEdu. All rights reserved.
      </footer>
    </div>
  );
};
 
export default CalendarView;
 