export type PdfFileDto = {
  id: string;
  fileName: string;
  filePath: string;
  uploadedAt: string;
  chapterId: string;
};

export type LessonDto = {
  id: string;
  title: string;
  lessonNumber?: number | string; // backend uses BigDecimal → serialize as number/string
  videoUrl?: string;
  content?: string;
  chapterId: string;
  videoStartTime?: number; // video timestamp in seconds where this lesson topic begins
};

export type ChapterDto = {
  id: string;
  title: string;
  chapterNumber?: number;
  unitId: string;
  lessons?: LessonDto[];
  pdfFiles?: PdfFileDto[];
};

export type UnitDto = {
  id: string;
  name: string;
  displayOrder?: number;
  isActive?: boolean;
  subjectId: string;
  chapters?: ChapterDto[];
  pdfFiles?: PdfFileDto[];
};

export type SubjectDto = {
  id: string;
  name: string;
  displayOrder?: number;
  isActive?: boolean;
  units?: UnitDto[];
};

export type VideoProgressDto = {
  id: string;
  videoTimestamp: number;
  createdAt: string;
  lessonId: string;
  userId: string;
};

export type CreateVideoProgressRequest = {
  videoTimestamp: number;
  lessonId: string;
  userId: string;
};


