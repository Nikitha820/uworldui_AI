import api from './client';
import type { SubjectDto, UnitDto, ChapterDto, LessonDto, PdfFileDto, VideoProgressDto, CreateVideoProgressRequest } from './types';

export const SubjectsApi = {
  list: () => api.get<SubjectDto[]>('/subjects'),
  get: (id: string) => api.get<SubjectDto>(`/subjects/${id}`),
};

export const UnitsApi = {
  list: () => api.get<UnitDto[]>('/units'),
  bySubject: (subjectId: string) => api.get<UnitDto[]>(`/units/by-subject/${subjectId}`),
  get: (id: string) => api.get<UnitDto>(`/units/${id}`),
};

export const ChaptersApi = {
  list: () => api.get<ChapterDto[]>('/chapters'),
  byUnit: (unitId: string) => api.get<ChapterDto[]>(`/chapters/unit/${unitId}`),
  get: (id: string) => api.get<ChapterDto>(`/chapters/${id}`),
};

export const LessonsApi = {
  list: () => api.get<LessonDto[]>('/lessons'),
  byChapter: (chapterId: string) => api.get<LessonDto[]>(`/lessons/chapter/${chapterId}`),
  get: (id: string) => api.get<LessonDto>(`/lessons/${id}`),
};

export const PdfApi = {
  byChapter: (chapterId: string) => api.get<PdfFileDto[]>(`/pdf/${chapterId}`),
  filesAll: () => api.get<PdfFileDto[]>('/pdf-files'),
  fileById: (id: string) => api.get<PdfFileDto>(`/pdf-files/${id}`),
  filesByChapter: (chapterId: string) => api.get<PdfFileDto[]>(`/pdf-files/chapter/${chapterId}`),
};

export const VideoProgressApi = {
  // Get video progress for a specific user and lesson
  getProgress: (userId: string, lessonId: string) =>
    api.get<VideoProgressDto[]>(`/video-progress/user/${userId}/lesson/${lessonId}`),

  // Update video progress timestamp
  updateProgress: async (userId: string, lessonId: string, timestamp: number): Promise<VideoProgressDto> => {
    const response = await fetch(`${import.meta.env.VITE_API_BASE || 'http://localhost:8080/api'}/video-progress/user/${userId}/lesson/${lessonId}/timestamp?timestamp=${timestamp}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    });
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Failed to update video progress:', response.status, errorText);
      throw new Error(`${response.status} ${response.statusText}: ${errorText}`);
    }
    return response.json();
  },

  // Create new video progress
  createProgress: async (request: CreateVideoProgressRequest): Promise<VideoProgressDto> => {
    const response = await fetch(`${import.meta.env.VITE_API_BASE || 'http://localhost:8080/api'}/video-progress`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(request),
    });
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }
    return response.json();
  },
};

export type { SubjectDto, UnitDto, ChapterDto, LessonDto, PdfFileDto, VideoProgressDto, CreateVideoProgressRequest };


