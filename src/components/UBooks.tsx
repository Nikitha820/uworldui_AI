import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ChevronDown, ChevronRight, Lock, Play, BookOpen, Clock, Users } from "../icons";
import biologyImage from "/images/MCAT Biology.jpg";
import biochemistryImage from "../../images/MCAT BioChemistry.png";
import generalChemistryImage from "../../images/MCAT General Chemistry.png";
import { 
  fetchSubjects, 
  fetchUnitsBySubject, 
  fetchChaptersByUnit,
  fetchLessonsByChapter,
  fetchSubjectProgress,
  type SubjectDto, 
  type UnitDto, 
  type ChapterDto, 
  type LessonDto,
  type SubjectProgressDto 
} from "../api/actions";
 
type LoadedChapter = ChapterDto & { lessons: LessonDto[] | null | undefined };
type LoadedUnit = UnitDto & { chapters: LoadedChapter[] | null | undefined };
 
// Subject card component for the main view
const SubjectCard = ({ subject, onClick, subjectProgress }: { subject: SubjectDto; onClick: () => void; subjectProgress?: SubjectProgressDto | null }) => {
  const getSubjectColor = (subjectName: string) => {
    const colors = {
      'Biology': 'from-green-500 to-emerald-600',
      'Chemistry': 'from-blue-500 to-cyan-600',
      'Physics': 'from-purple-500 to-violet-600',
      'Psychology': 'from-pink-500 to-rose-600',
      'Biochemistry': 'from-orange-500 to-amber-600',
      'Sociology': 'from-indigo-500 to-blue-600',
      'default': 'from-gray-500 to-slate-600'
    };
    return colors[subjectName as keyof typeof colors] || colors.default;
  };

  const getSubjectIcon = (subjectName: string) => {
    const icons = {
      'Biology': '🧬',
      'General Chemistry': '⚗️',
      'Physics': '⚡',
      'Psychology': '🧠',
      'Biochemistry': '🔬',
      'Sociology': '👥',
      'default': '📚'
    };
    return icons[subjectName as keyof typeof icons] || icons.default;
  };

  const getSubjectBackground = (subjectName: string) => {
    if (subjectName === 'Biology') {
      return {
        backgroundImage: `url(${biologyImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      };
    }
    if (subjectName === 'Biochemistry') {
      return {
        backgroundImage: `url(${biochemistryImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      };
    }
    if (subjectName === 'General Chemistry') {
      return {
        backgroundImage: `url(${generalChemistryImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      };
    }
    return {};
  };

    return (
    <div 
      className="card cursor-pointer group hover:shadow-premium-lg transition-all duration-300 border border-[rgb(var(--border))]/20 hover:border-[rgb(var(--primary))]/30 overflow-hidden"
      onClick={onClick}
    >
      {/* Card Header with Background */}
      <div 
        className={`h-32 relative overflow-hidden ${['Biology','Biochemistry','General Chemistry'].includes(subject.name) ? '' : `bg-gradient-to-br ${getSubjectColor(subject.name)}`}`}
        style={getSubjectBackground(subject.name)}
      >
        <div className="absolute top-2 right-2 text-2xl opacity-80">
          {getSubjectIcon(subject.name)}
        </div>
      </div>

      {/* Card Content */}
      <div className="p-4">
        {/* Subject Title - moved below image */}
        <div className="mb-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-heading font-bold text-[rgb(var(--fg))]">{subject.name}</h3>
              <p className="text-xs text-[rgb(var(--muted))]">MCAT Subject</p>
            </div>
            {subjectProgress && (
              <div className="relative group">
                <div 
                  className="w-8 h-8 rounded-full flex items-center justify-center relative"
                  style={{
                    background: subjectProgress.completedLessons === subjectProgress.totalLessons && (subjectProgress.totalLessons || 0) > 0
                      ? `conic-gradient(from 0deg, #10b981 360deg, #10b981 360deg)`
                      : `conic-gradient(from 0deg, #8b5cf6 ${(subjectProgress.completionPercentage || 0) * 3.6}deg, #e5e7eb ${(subjectProgress.completionPercentage || 0) * 3.6}deg, #e5e7eb 360deg)`
                  }}
                >
                  <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center shadow-[inset_1px_1px_2px_rgba(0,0,0,0.1),inset_-1px_-1px_2px_rgba(255,255,255,0.8)]">
                    {subjectProgress.completedLessons === subjectProgress.totalLessons && (subjectProgress.totalLessons || 0) > 0 ? (
                      <span className="text-xs text-green-600">✓</span>
                    ) : (
                      <span className="text-xs font-bold text-gray-700">{Math.round(subjectProgress.completionPercentage || 0)}%</span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
        
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <BookOpen size={14} className="text-[rgb(var(--primary))]" />
            <span className="text-xs text-[rgb(var(--muted))]">Comprehensive Study</span>
          </div>
          <div className="badge-primary text-xs">Premium</div>
            </div>

        <div className="space-y-2 mb-3">
          <div className="flex items-center gap-2 text-xs text-[rgb(var(--muted))]">
            <Clock size={12} />
            <span>40+ hours of content</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-[rgb(var(--muted))]">
            <Play size={12} />
            <span>Video lessons included</span>
        </div>
          <div className="flex items-center gap-2 text-xs text-[rgb(var(--muted))]">
            <Users size={12} />
            <span>Practice questions</span>
        </div>
        </div>

        <div className="flex items-center justify-end">
          <button className={`group-hover:scale-105 transition-transform w-full ${
            subjectProgress?.completedLessons === subjectProgress?.totalLessons && (subjectProgress?.totalLessons || 0) > 0 
              ? 'btn-success' 
              : 'btn-primary'
          }`}>
            {subjectProgress?.completedLessons === 0 ? 'Start Learning' : 
             subjectProgress?.completedLessons === subjectProgress?.totalLessons ? 'Completed' : 
             'Continue Learning'}
          </button>
        </div>
        </div>
      </div>
    );
  };
 
// Detailed view component for when a subject is selected
const SubjectDetailView = ({ 
  subject, 
  onBack, 
  units, 
  loading, 
  error,
  expandedUnits,
  expandedChapters,
  handleUnitToggle,
  handleChapterToggle,
  renderLessonRow,
  subjectProgress
}: {
  subject: SubjectDto;
  onBack: () => void;
  units: LoadedUnit[];
  loading: boolean;
  error: string | null;
  expandedUnits: Record<string, boolean>;
  expandedChapters: Record<string, boolean>;
  handleUnitToggle: (unitId: string) => void;
  handleChapterToggle: (chapterId: string) => void;
  renderLessonRow: (lesson: LessonDto, idx: number, chapterNumber?: number | null) => JSX.Element;
  subjectProgress: SubjectProgressDto | null;
}) => {
  const navigate = useNavigate();
  const [progressDisplayMode, setProgressDisplayMode] = useState<'lessons' | 'unit' | 'chapter'>('lessons');

  const lastEdited = useMemo(() => {
    // Build a flat, ordered list of all lessons across units and chapters
    const allChapters = units.flatMap(u => u.chapters || []);
    const allLessons = allChapters.flatMap(c => (c.lessons || []).map(l => ({ ...l, chapterId: c.id, chapter: c })));

    // Sort lessons by unit display order, chapter number, then lesson number
    allLessons.sort((a, b) => {
      const unitA = units.find(u => u.chapters?.some(c => c.id === a.chapterId));
      const unitB = units.find(u => u.chapters?.some(c => c.id === b.chapterId));
      if ((unitA?.displayOrder || 0) !== (unitB?.displayOrder || 0)) {
        return (unitA?.displayOrder || 0) - (unitB?.displayOrder || 0);
      }
      if ((a.chapter?.chapterNumber || 0) !== (b.chapter?.chapterNumber || 0)) {
        return (a.chapter?.chapterNumber || 0) - (b.chapter?.chapterNumber || 0);
      }
      return (a.lessonNumber || 0) - (b.lessonNumber || 0);
    });

    // Determine index of next uncompleted lesson strictly from completed count
    const completedCount = subjectProgress?.completedLessons || 0;
    const nextIndex = Math.min(completedCount, allLessons.length - 1);
    const nextLesson = allLessons[nextIndex];

    if (nextLesson) {
      const nextChapter = nextLesson.chapter;
      const nextUnit = units.find(u => u.chapters?.some(c => c.id === nextLesson.chapterId));
      const lessonNumber = nextLesson.lessonNumber;
      const chapterNumber = nextChapter?.chapterNumber;
      const lessonDisplay = lessonNumber != null && chapterNumber != null 
        ? `${chapterNumber}.${lessonNumber.toString().padStart(2, '0')} ${nextLesson.title}`
        : nextLesson.title || '—';

      return {
        unit: nextUnit?.name || '—',
        chapter: nextChapter?.title || '—',
        lesson: lessonDisplay,
        lessonId: nextLesson.id || null
      };
    }

    return {
      unit: '—',
      chapter: '—',
      lesson: 'All lessons completed!',
      lessonId: null
    };
  }, [units, subjectProgress]);

  // Get current unit and chapter based on progress
  const getCurrentUnitAndChapter = useMemo(() => {
    if (!subjectProgress?.completedLessons || !units.length) {
      return { unitNumber: null, chapterNumber: null };
    }

    const totalCompleted = subjectProgress.completedLessons;
    let lessonsProcessed = 0;
    
    for (const unit of units) {
      for (const chapter of unit.chapters || []) {
        const chapterLessons = chapter.lessons || [];
        const remainingLessons = totalCompleted - lessonsProcessed;
        
        if (remainingLessons > 0) {
          const chapterCompletedCount = Math.min(remainingLessons, chapterLessons.length);
          lessonsProcessed += chapterCompletedCount;
          
          // If we haven't completed all lessons in this chapter, this is our current chapter
          if (chapterCompletedCount < chapterLessons.length) {
            return { 
              unitNumber: unit.displayOrder || 1, 
              chapterNumber: chapter.chapterNumber || 1 
            };
          }
        }
      }
    }
    
    // If all lessons are completed, return the last unit and chapter
    const lastUnit = units[units.length - 1];
    const lastChapter = lastUnit?.chapters?.[lastUnit.chapters.length - 1];
    return { 
      unitNumber: lastUnit?.displayOrder || units.length, 
      chapterNumber: lastChapter?.chapterNumber || 1 
    };
  }, [units, subjectProgress]);

  const handleResume = () => {
    if (lastEdited.lessonId) {
      // Navigate to the next lesson to be completed
      navigate(`/ubooks/lesson/${lastEdited.lessonId}?subjectId=${subject.id}`);
    } else {
      // Navigate to first lesson if no progress or all completed
      const firstChapter = (units.flatMap(u => u.chapters || [])).find(c => (c.lessons?.length || 0) > 0);
      const firstLesson = firstChapter?.lessons?.[0];
      if (firstLesson) {
        navigate(`/ubooks/lesson/${firstLesson.id}?subjectId=${subject.id}`);
      }
    }
  };

  const handleProgressToggle = () => {
    setProgressDisplayMode(prev => {
      if (prev === 'lessons') return 'unit';
      if (prev === 'unit') return 'chapter';
      return 'lessons';
    });
  };

  const getProgressDisplayText = () => {
    switch (progressDisplayMode) {
      case 'unit':
        return `Unit ${getCurrentUnitAndChapter.unitNumber || 1}`;
      case 'chapter':
        return `Chapter ${getCurrentUnitAndChapter.chapterNumber || 1}`;
      default:
        return `${subjectProgress?.completedLessons || 0} / ${subjectProgress?.totalLessons || 0} Lessons Complete`;
    }
  };
 
  return (
    <div className="min-h-screen bg-[rgb(var(--bg))] font-sans text-[rgb(var(--fg))]">
      <div className="p-8 overflow-y-auto">
        {/* Back Button and Header */}
        <div className="mb-8">
          <button 
            onClick={onBack}
            className="btn-ghost btn-sm mb-4 flex items-center gap-2 text-[rgb(var(--primary))] hover:bg-[rgb(var(--primary))]/10"
          >
            <ChevronRight size={16} weight="bold" className="rotate-180" />
            Back to Subjects
          </button>
          <h1 className="text-3xl font-heading font-bold mb-2 gradient-text">{subject.name} Study Materials</h1>
          <p className="text-[rgb(var(--muted))] max-w-3xl">Access comprehensive study materials organized by units and chapters. Track your progress and resume where you left off.</p>
        </div>

        {/* Progress Bar */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between card p-8 mb-8 gap-6 bg-[rgb(var(--surface))]/50 backdrop-blur-sm border border-[rgb(var(--border))]/20 shadow-premium-sm">
          {/* Book Progress */}
          <div className="flex-1 flex-col items-center justify-center text-center px-4 border-l border-r border-[rgb(var(--border))]/10 py-2">
            <p className="text-sm text-[rgb(var(--muted))] mb-2 font-medium">Book Progress</p>
            <div className="flex items-center gap-3 w-full mt-2">
              <div className="w-full bg-[rgb(var(--surface))] rounded-full h-3 overflow-hidden shadow-inner">
                <div 
                  className="bg-[rgb(var(--primary))] h-3 rounded-full transition-all duration-500" 
                  style={{ width: `${subjectProgress?.completionPercentage || 0}%` }} 
                />
              </div>
              <div className="badge-primary whitespace-nowrap">{subjectProgress?.completionPercentage || 0}%</div>
            </div>
            <div className="flex items-center justify-center gap-2 mt-2">
              <p className="text-sm">
                {getProgressDisplayText()}
              </p>
              <button 
                onClick={handleProgressToggle}
                className="btn-ghost btn-xs text-[rgb(var(--primary))] hover:bg-[rgb(var(--primary))]/10"
              >
                <ChevronRight size={12} />
              </button>
            </div>
          </div>
         
          {/* You Left Off With */}
          <div className="flex items-center justify-end space-x-4 min-w-[300px]">
            <div className="flex flex-col">
              <p className="text-sm text-[rgb(var(--muted))] mb-2 font-medium">You Left Off With</p>
              <span className="text-sm text-right text-gray-600">{lastEdited.unit}</span>
              <span className="text-sm text-gray-600 text-right mt-1">{lastEdited.chapter}</span>
              <span className="text-sm text-gray-600 text-right mt-1">{lastEdited.lesson}</span>
            </div>
            <button 
              className="btn-primary flex items-center gap-1 self-end"
              onClick={handleResume}
            >
              <ChevronRight size={18} weight="bold" />
              Resume
            </button>
          </div>
        </div>
       
        {/* Units and Chapters List */}
          <div className="card overflow-hidden border border-[rgb(var(--border))]/20 shadow-premium-md">
            {error && (
              <div className="px-6 py-4 text-sm text-[rgb(var(--error))] bg-[rgb(var(--error))]/5 rounded-md m-4 flex items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10zm-1-7v2h2v-2h-2zm0-8v6h2V7h-2z" fill="currentColor"/>
                </svg>
                {error}
              </div>
            )}
            {loading && units.length === 0 && (
              <div className="p-8 text-center">
                <div className="w-12 h-12 rounded-full border-2 border-t-[rgb(var(--primary))] border-r-[rgb(var(--primary))] border-b-transparent border-l-transparent animate-spin mx-auto mb-4"></div>
                <p className="text-[rgb(var(--muted))]">Loading study materials...</p>
              </div>
            )}
            {units.map((unit) => (
              <div key={unit.id} className="border-b border-[rgb(var(--border))]/20 last:border-b-0">
                {/* Unit Level */}
                <div 
                  onClick={() => handleUnitToggle(unit.id)} 
                  className="pl-8 pr-8 py-5 flex items-center cursor-pointer hover:bg-[rgb(var(--surface))]/70 transition-colors"
                >
                  <div className="flex-1 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-[rgb(var(--primary))]/10 flex items-center justify-center text-[rgb(var(--primary))]">
                      {expandedUnits[unit.id] ? 
                        <ChevronDown size={18} weight="bold" /> : 
                        <ChevronRight size={18} weight="bold" />
                      }
                    </div>
                    <h2 className="text-lg font-heading font-semibold">{unit.name}</h2>
                  </div>
                  <div className="flex justify-end w-24">
                    <div className="badge-primary">
                      {(unit.chapters || []).length} Chapters
                    </div>
                  </div>
                </div>

                {expandedUnits[unit.id] && (unit.chapters || []).map((chapter) => (
                  <div key={chapter.id} className="border-t border-[rgb(var(--border))]/10">
                    {/* Chapter Level - Indented with Light Gray Background */}
                    <div 
                      className="flex items-center cursor-pointer py-4 pl-12 pr-8 hover:bg-[rgb(var(--surface))]/50 transition-colors bg-[rgb(var(--surface))]/20" 
                      onClick={() => handleChapterToggle(chapter.id)}
                    >
                      <div className="flex-1 flex items-center">
                        <div className="w-6 h-6 rounded-full bg-[rgb(var(--primary))]/10 flex items-center justify-center text-[rgb(var(--primary))] mr-3">
                          {expandedChapters[chapter.id] ? 
                            <ChevronDown size={16} weight="bold" /> : 
                            <ChevronRight size={16} weight="bold" />
                          }
                        </div>
                        <span className="font-heading font-semibold text-[rgb(var(--fg))]">{chapter.title}</span>
                      </div>
                      <div className="flex justify-end w-24">
                        <div className="badge-primary">
                          {(chapter.lessons || []).length} Lessons
                        </div>
                      </div>
                    </div>
                    
                    {expandedChapters[chapter.id] && (
                      <div className="bg-[rgb(var(--bg))]">
                        {/* Lessons Level - Further Indented with White Background */}
                        {(chapter.lessons || []).map((l, idx) => (
                          <div key={l.id} className="pl-16 pr-8 py-4 border-b border-[rgb(var(--border))]/10 last:border-b-0 hover:bg-[rgb(var(--surface))]/20 transition-colors bg-[rgb(var(--bg))]">
                            {renderLessonRow(l, idx, unit.displayOrder)}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
      </div>
    </div>
  );
};

// Main UBooks component
const UBooks = () => {
  const { subjectId } = useParams();
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<SubjectDto | null>(null);
  const [units, setUnits] = useState<LoadedUnit[]>([]);
  const [expandedUnits, setExpandedUnits] = useState<Record<string, boolean>>({});
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [subjectProgress, setSubjectProgress] = useState<SubjectProgressDto | null>(null);
  const [allSubjectsProgress, setAllSubjectsProgress] = useState<Record<string, SubjectProgressDto>>({});

  const navigate = useNavigate();

  // For demo purposes, using a fixed user ID
  const currentUserId = 'temp-user-123';

  // Real-time progress refresh interval (every 30 seconds)
  useEffect(() => {
    if (!selectedSubject) return;
    
    const refreshProgress = async () => {
      try {
        const progress = await fetchSubjectProgress(currentUserId, selectedSubject.id);
        setSubjectProgress(progress);
      } catch (error) {
        console.warn('Failed to refresh progress:', error);
      }
    };

    // Initial fetch
    refreshProgress();
    
    // Set up interval for real-time updates
    const interval = setInterval(refreshProgress, 30000); // 30 seconds
    
    return () => clearInterval(interval);
  }, [selectedSubject, currentUserId]);

  // Initial load subjects and their progress
  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        setLoading(true);
        const s = await fetchSubjects();
        if (ignore) return;
        setSubjects(s);
        
        // Fetch progress for all subjects
        const progressPromises = s.map(async (subject) => {
          try {
            const progress = await fetchSubjectProgress(currentUserId, subject.id);
            return { subjectId: subject.id, progress };
          } catch (error) {
            console.warn(`Failed to fetch progress for ${subject.name}:`, error);
            return { subjectId: subject.id, progress: null };
          }
        });
        
        const progressResults = await Promise.all(progressPromises);
        const progressMap: Record<string, SubjectProgressDto> = {};
        progressResults.forEach(({ subjectId, progress }) => {
          if (progress) {
            progressMap[subjectId] = progress;
          }
        });
        
        if (!ignore) {
          setAllSubjectsProgress(progressMap);
        }
        
        // If we have a subjectId in the URL, find and select that subject
        if (subjectId) {
          const subject = s.find(sub => sub.id === subjectId);
          if (subject) {
            setSelectedSubject(subject);
          }
        }
      } catch (e: any) {
        if (ignore) return;
        setError(e?.message || 'Failed to load subjects');
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => { ignore = true; };
  }, [subjectId, currentUserId]);

  // Load units+chapters when subject is selected
  useEffect(() => {
    if (!selectedSubject) return;
    let ignore = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Load units and chapters
        const fetchedUnits = await fetchUnitsBySubject(selectedSubject.id);
        const chaptersByUnit: LoadedUnit[] = await Promise.all(
          fetchedUnits.map(async (u) => {
            const ch = await fetchChaptersByUnit(u.id);
            // Load lessons for each chapter
            const chaptersWithLessons: LoadedChapter[] = await Promise.all(
              ch.map(async (chapter) => {
                const lessons = await fetchLessonsByChapter(chapter.id);
                return { ...chapter, lessons };
              })
            );
            return { ...u, chapters: chaptersWithLessons };
          })
        );
        
        // Load subject progress
        const progress = await fetchSubjectProgress(currentUserId, selectedSubject.id);
        
        if (ignore) return;
        setUnits(chaptersByUnit);
        setSubjectProgress(progress);
        setExpandedUnits((prev) => {
          const next: Record<string, boolean> = { ...prev };
          for (const u of chaptersByUnit) if (next[u.id] === undefined) next[u.id] = true;
          return next;
        });
        setExpandedChapters((prev) => {
          const next = { ...prev } as Record<string, boolean>;
          for (const u of chaptersByUnit) {
            const chapters = u.chapters || [];
            for (let i = 0; i < chapters.length; i += 1) {
              const c = chapters[i];
              if (next[c.id] === undefined) next[c.id] = i === 0; // expand first chapter by default
            }
          }
          return next;
        });
      } catch (e: any) {
        if (ignore) return;
        setError(e?.message || 'Failed to load units');
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => { ignore = true; };
  }, [selectedSubject, currentUserId]);
 
  const handleUnitToggle = (unitId: string) => {
    setExpandedUnits(prev => ({
      ...prev,
      [unitId]: !prev[unitId],
    }));
  };

  const handleChapterToggle = (chapterId: string) => {
    setExpandedChapters(prev => ({
      ...prev,
      [chapterId]: !prev[chapterId],
    }));
  };
 
  const handleSubjectClick = (subject: SubjectDto) => {
    setSelectedSubject(subject);
    navigate(`/ubooks/subject/${subject.id}`);
  };

  const handleBackToSubjects = () => {
    setSelectedSubject(null);
    setUnits([]);
    setExpandedUnits({});
    setExpandedChapters({});
    navigate('/ubooks');
  };

  // Function to manually refresh progress data
  const refreshProgressData = async () => {
    if (!selectedSubject) return;
    
    try {
      const progress = await fetchSubjectProgress(currentUserId, selectedSubject.id);
      setSubjectProgress(progress);
    } catch (error) {
      console.warn('Failed to refresh progress:', error);
    }
  };
 
  const renderLessonRow = (lesson: LessonDto, idx: number, chapterNumber?: number | null) => {
    const displayId = chapterNumber != null && lesson.lessonNumber != null ? `${chapterNumber}.${lesson.lessonNumber}` : `${idx + 1}`;
    const hasVideo = !!lesson.videoUrl;
    return (
      <div className="flex items-center">
        <div className="flex-1 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[rgb(var(--primary))]/5 flex items-center justify-center text-xs font-medium">
            {displayId}
          </div>
          <div>
            <span className="font-medium">{lesson.title}</span>
            <div className="flex items-center gap-2 mt-1 flex-nowrap">
              <span className="badge-primary text-xs whitespace-nowrap">{hasVideo ? 'UBook + Video' : 'UBook'}</span>
              {hasVideo && (
                <span className="text-xs text-[rgb(var(--muted))] flex items-center gap-1 whitespace-nowrap group">
                  <span className="w-1.5 h-1.5 bg-[rgb(var(--success))] rounded-full animate-pulse group-hover:scale-125 transition-transform duration-200"></span>
                  Video Available
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex justify-end w-24">
          <button
            className="btn-primary btn-sm w-16 justify-center"
            onClick={() => {
              // Navigate to lesson with subject context
              navigate(`/ubooks/lesson/${lesson.id}?subjectId=${selectedSubject?.id}`);
            }}
          >
            Start
          </button>
        </div>
      </div>
    );
  };
 
  // Show detailed view if subject is selected
  if (selectedSubject) {
    return (
      <SubjectDetailView
        subject={selectedSubject}
        onBack={handleBackToSubjects}
        units={units}
        loading={loading}
        error={error}
        expandedUnits={expandedUnits}
        expandedChapters={expandedChapters}
        handleUnitToggle={handleUnitToggle}
        handleChapterToggle={handleChapterToggle}
        renderLessonRow={renderLessonRow}
        subjectProgress={subjectProgress}
      />
    );
  }

  // Show subject cards view
  return (
    <div className="min-h-screen bg-[rgb(var(--bg))] font-sans text-[rgb(var(--fg))]">
      <div className="p-8 overflow-y-auto">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-heading font-bold mb-2 gradient-text">MCAT Study Materials</h1>
          <p className="text-[rgb(var(--muted))] max-w-3xl">Choose a subject to start your MCAT preparation journey. Each subject contains comprehensive study materials with video lessons, practice questions, and progress tracking.</p>
        </div>

        {/* Loading State */}
        {loading && subjects.length === 0 && (
          <div className="flex items-center justify-center py-16">
            <div className="w-12 h-12 rounded-full border-2 border-t-[rgb(var(--primary))] border-r-[rgb(var(--primary))] border-b-transparent border-l-transparent animate-spin mx-auto mb-4"></div>
            <p className="text-[rgb(var(--muted))] ml-4">Loading subjects...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="card p-6 mb-8 border border-[rgb(var(--error))]/20 bg-[rgb(var(--error))]/5">
            <div className="flex items-center gap-3 text-[rgb(var(--error))]">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10zm-1-7v2h2v-2h-2zm0-8v6h2V7h-2z" fill="currentColor"/>
              </svg>
              <span className="font-medium">{error}</span>
            </div>
          </div>
        )}

        {/* Subject Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {subjects.map((subject) => (
            <SubjectCard
              key={subject.id}
              subject={subject}
              onClick={() => handleSubjectClick(subject)}
              subjectProgress={allSubjectsProgress[subject.id] || null}
            />
          ))}
        </div>
       
        {/* Empty State */}
        {!loading && subjects.length === 0 && !error && (
          <div className="text-center py-16">
            <div className="text-6xl mb-4">📚</div>
            <h3 className="text-xl font-heading font-semibold mb-2">No subjects available</h3>
            <p className="text-[rgb(var(--muted))]">Check back later for study materials.</p>
          </div>
        )}
      </div>
    </div>
  );
};
 
export default UBooks;