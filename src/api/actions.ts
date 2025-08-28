import { apiRequest } from './client';

// DTOs mirrored from backend
export type ConceptCheckQuestionDto = {
  id: string;
  questionText: string;
  solutionText: string;
  imageUrl?: string | null;
  lessonId: string;
};

export type LessonDto = {
  id: string;
  title: string;
  lessonNumber: number;
  videoUrl?: string | null;
  content?: string | null;
  chapterId: string;
  conceptCheckQuestions?: ConceptCheckQuestionDto[] | null;
};

export type PdfFileDto = {
  id: string;
  fileName: string;
  filePath: string;
  uploadedAt: string;
  chapterId: string;
};

export type ChapterDto = {
  id: string;
  title: string;
  chapterNumber: number;
  unitId: string;
  lessons?: LessonDto[] | null;
  pdfFiles?: PdfFileDto[] | null;
};

export type UnitDto = {
  id: string;
  name: string;
  displayOrder: number;
  isActive: boolean;
  subjectId: string;
  chapters?: ChapterDto[] | null;
  pdfFiles?: PdfFileDto[] | null;
};

export type SubjectDto = {
  id: string;
  name: string;
  displayOrder: number;
  isActive: boolean;
  units?: UnitDto[] | null;
};

export type PlanDto = {
  id: string;
  planName: string;
  planDescription: string;
  hoursNeeded: number;
  startDate: string;
  endDate: string;
  createdAt: string;
};

export interface PlanFeatureDto {
  id: string;
  planId: string;
  name: string;
  description?: string;
}

// API calls
export async function fetchSubjects(): Promise<SubjectDto[]> {
  return apiRequest('/api/subjects');
}

export async function fetchPlans(): Promise<PlanDto[]> {
  return apiRequest('/api/plans');
}

export async function fetchPlanById(planId: string): Promise<PlanDto> {
  return apiRequest(`/api/plans/${encodeURIComponent(planId)}`);
}

export async function fetchPlanFeatures(planId: string): Promise<PlanFeatureDto[]> {
  return apiRequest(`/api/plan-features/plan/${encodeURIComponent(planId)}`);
}

export async function fetchUnitsBySubject(subjectId: string): Promise<UnitDto[]> {
  return apiRequest(`/api/units/by-subject/${encodeURIComponent(subjectId)}`);
}

export async function fetchChaptersByUnit(unitId: string): Promise<ChapterDto[]> {
  return apiRequest(`/api/chapters/unit/${encodeURIComponent(unitId)}`);
}

export async function fetchLessonsByChapter(chapterId: string): Promise<LessonDto[]> {
  return apiRequest(`/api/lessons/chapter/${encodeURIComponent(chapterId)}`);
}

export async function fetchPdfFilesByChapter(chapterId: string): Promise<PdfFileDto[]> {
  // There are two similar endpoints; prefer /api/pdf-files/chapter/{id}
  return apiRequest(`/api/pdf-files/chapter/${encodeURIComponent(chapterId)}`);
}

export async function fetchAllPdfFiles(): Promise<PdfFileDto[]> {
  return apiRequest('/api/pdf-files');
}

export async function fetchLessonById(lessonId: string): Promise<LessonDto> {
  return apiRequest(`/api/lessons/${encodeURIComponent(lessonId)}`);
}

// Study Planner APIs
export type StudyScheduleDto = {
  id?: string;
  planId: string;
  planName?: string;
  subjectIds?: string[];
  subjectNames?: string[];
  startDate: string; // yyyy-mm-dd
  endDate: string;   // yyyy-mm-dd
  minutesPerQuestion: number;
  flashcardsPerMinute: number;
  videoPlaybackSpeed: number;
  studyDays: string; // JSON string per backend
  markOffDays: string; // JSON array string
  catchUpFrequency: string;
  catchUpDayType: string; // JSON array string
  totalHours?: number;
};

export type StudyScheduleCalculationRequest = {
  planId: string;
  subjectIds?: string[];
  startDate: string;
  endDate: string;
  minutesPerQuestion: number;
  flashcardsPerMinute: number;
  videoPlaybackSpeed: number;
  studyDays: string;
  markOffDays: string;
  catchUpFrequency: string;
  catchUpDayType: string;
};

export type StudyScheduleCalculationResponse = {
  feasible: boolean;
  totalAvailableHours: number;
  requiredStudyHours: number;
  completionPercentage: number;
  totalStudyDays: number;
  availableStudyDays: number;
  dailyStudyHours: number;
  planHoursNeeded: number;
  planName?: string;
  message?: string;
  recommendations?: string[];
  error?: string;
  warnings?: string[];
};

export type StudyScheduleCreationDto = {
  planId: string;
  planName: string;
  planDescription: string;
  hoursNeeded: number;
  planStartDate: string;
  planEndDate: string;
  availableSubjects: Array<{
    id: string;
    name: string;
    displayOrder: number;
    isActive: boolean;
    unitCount: number;
  }>;
};

export async function fetchSchedules(): Promise<StudyScheduleDto[]> {
  return apiRequest('/api/study-schedules');
}

export async function fetchSchedulesByPlan(planId: string): Promise<StudyScheduleDto[]> {
  return apiRequest(`/api/study-schedules/plan/${encodeURIComponent(planId)}`);
}

export async function fetchStudyScheduleCreationData(planId: string): Promise<StudyScheduleCreationDto> {
  return apiRequest(`/api/study-schedules/creation-data/${encodeURIComponent(planId)}`);
}

export async function calculateScheduleFeasibility(req: StudyScheduleCalculationRequest): Promise<StudyScheduleCalculationResponse> {
  return apiRequest('/api/study-schedules/calculate-feasibility', { method: 'POST', body: req });
}

export type SubjectProgressDto = {
  subjectId: string;
  totalUnits: number;
  totalChapters: number;
  totalLessons: number;
  completedUnits: number;
  completedChapters: number;
  completedLessons: number;
  completionPercentage: number;
  lastAccessedLesson?: LessonDto & { lastAccessedAt?: string };
};

export async function fetchSubjectProgress(userId: string, subjectId: string): Promise<SubjectProgressDto> {
  return apiRequest(`/api/progress/subject/${encodeURIComponent(subjectId)}/user/${encodeURIComponent(userId)}`);
}



// Notebook APIs
export type NotebookEntryDto = {
  id: string;
  userId: string | null;
  lessonId: string | null;
  title: string;
  content: string;
  createdAt: string;
  tagIds?: string[];
};

export type CreateNotebookEntryRequest = {
  userId?: string;
  lessonId?: string;
  title: string;
  content?: string;
  tagIds?: string[];
};

export async function fetchNotes(): Promise<NotebookEntryDto[]> {
  return apiRequest('/api/notes');
}

export async function fetchNotesByLesson(lessonId: string): Promise<NotebookEntryDto[]> {
  return apiRequest(`/api/notes/lesson/${encodeURIComponent(lessonId)}`);
}

export async function fetchNote(id: string): Promise<NotebookEntryDto> {
  return apiRequest(`/api/notes/${encodeURIComponent(id)}`);
}

export async function createNote(req: CreateNotebookEntryRequest): Promise<NotebookEntryDto> {
  if (req.lessonId) {
    // support alias endpoint POST /api/notes/{lessonId}
    return apiRequest(`/api/notes/${encodeURIComponent(req.lessonId)}`, { method: 'POST', body: req });
  }
  return apiRequest('/api/notes', { method: 'POST', body: req });
}

export async function updateNote(id: string, req: CreateNotebookEntryRequest): Promise<NotebookEntryDto> {
  return apiRequest(`/api/notes/${encodeURIComponent(id)}`, { method: 'PUT', body: req });
}

export async function deleteNote(id: string): Promise<void> {
  return apiRequest(`/api/notes/${encodeURIComponent(id)}`, { method: 'DELETE' });
}


export type SelectStudyFeasibilityRequest = {
  planId: string;
  subjectIds: string[];
  startDate: string;
  endDate: string;
  minutesPerQuestion: number;
  flashcardsPerMinute: number;
  videoPlaybackSpeed: number;
  studyDays: string;
  markOffDays: string;
  catchUpFrequency: string;
  catchUpDayType: string;
};

export async function calculateSelectStudyFeasibility(req: SelectStudyFeasibilityRequest): Promise<StudyScheduleCalculationResponse> {
  return apiRequest('/api/study-schedules/calculate-select-study-feasibility', { method: 'POST', body: req });
}

export type CreateSelectStudyScheduleRequest = {
  id?: string;
  planId: string;
  planName: string;
  totalHours: number;
  subjectIds: string[];
  subjectNames: string[];
  startDate: string;
  endDate: string;
  minutesPerQuestion: number;
  flashcardsPerMinute: number;
  videoPlaybackSpeed: number;
  studyDays: string;
  markOffDays: string;
  catchUpFrequency: string;
  catchUpDayType: string;
};

export async function createSelectStudySchedule(req: CreateSelectStudyScheduleRequest): Promise<StudyScheduleDto> {
  return apiRequest('/api/study-schedules/create-select-study-schedule', { method: 'POST', body: req });
}

export type CreateMaxFlexScheduleRequest = {
  planId: string;
  startDate: string;
  endDate: string;
  minutesPerQuestion: number;
  flashcardsPerMinute: number;
  videoPlaybackSpeed: number;
  markOffDays: string;
  catchUpFrequency: string;
  catchUpDayType: string;
};

export async function createMaxFlexSchedule(req: CreateMaxFlexScheduleRequest): Promise<StudyScheduleDto> {
  return apiRequest('/api/study-schedules/create-max-flex-schedule', { method: 'POST', body: req });
}

export async function createSchedule(dto: StudyScheduleDto): Promise<StudyScheduleDto> {
  return apiRequest('/api/study-schedules', { method: 'POST', body: dto });
}

export async function createStudySchedule(dto: {
  planId: string;
  planName: string;
  totalHours: number;
  subjectIds: string[];
  subjectNames: string[];
  startDate: string;
  endDate: string;
  minutesPerQuestion: number;
  flashcardsPerMinute: number;
  videoPlaybackSpeed: number;
  studyDays: string;
  markOffDays: string;
  catchUpFrequency: string;
  catchUpDayType: string;
}): Promise<StudyScheduleDto> {
  return apiRequest('/api/study-schedules', { method: 'POST', body: dto });
}

export type StudyLessonDto = {
  lessonId: string;
  lessonTitle: string;
  chapterTitle: string;
  unitTitle: string;
  lessonNumber: string;
  taskType: string;
  estimatedTimeMinutes: number;
};

export type DateWiseLessonDto = {
  subjectId: string;
  subjectName: string;
  date: string;
  dayNumber: number;
  lessons: StudyLessonDto[];
  totalLessons: number;
  lessonsPerDay: number;
};

export async function fetchDateWiseLessons(scheduleId: string): Promise<DateWiseLessonDto[]> {
  return apiRequest(`/api/study-tasks/schedule/${encodeURIComponent(scheduleId)}/date-wise`);
}

export async function fetchCurriculumUBooks(scheduleId: string): Promise<DateWiseLessonDto[]> {
  return apiRequest(`/api/study-tasks/curriculum/${encodeURIComponent(scheduleId)}/ubooks`);
}

export type CustomTaskDto = {
  id: string;
  studyScheduleId: string;
  subjectId: string;
  taskName: string;
  taskType: string;
  preselectionType: string;
  createdAt: string;
};

export async function fetchCustomTasks(scheduleId: string): Promise<CustomTaskDto[]> {
  return apiRequest(`/api/study-tasks/schedule/${scheduleId}`);
}

export interface CreateStudyTaskDto {
  studyScheduleId: string;
  subjectId: string;
  subjectName: string;
  unitId?: string; // Optional unit ID
  unitName?: string; // Optional unit name
  taskDate: string;
  taskName: string;
  taskType: string;
  preselectionType: string;
  estimatedTimeMinutes: number;
}

export interface StudyTaskResponse {
  id: string;
  studyScheduleId: string;
  subjectId: string;
  taskName: string;
  taskType: string;
  preselectionType: string;
  taskDate: string;
  createdAt: string;
}

export async function createStudyTask(dto: CreateStudyTaskDto): Promise<StudyTaskResponse> {
  return apiRequest('/api/study-tasks/create-date-wise', { method: 'POST', body: dto });
}






