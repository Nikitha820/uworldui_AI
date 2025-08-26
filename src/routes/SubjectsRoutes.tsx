import React, { createContext, useContext, useMemo, useState } from 'react';
import { Link, Outlet, RouteObject, useNavigate, useParams } from 'react-router-dom';
import { subjects as mockSubjects, Subject, Unit, Chapter, Lesson, Video } from '../mock/subjects';

type ProgressMap = Record<string, number>; // subjectId -> percent

type ProgressContextValue = {
  progress: ProgressMap;
  setProgress: (subjectId: string, percent: number) => void;
};

const ProgressContext = createContext<ProgressContextValue | null>(null);
export const useProgress = () => {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('ProgressContext not found');
  return ctx;
};

function ProgressProvider({ children }: { children: React.ReactNode }) {
  const initial: ProgressMap = useMemo(() => {
    const map: ProgressMap = {};
    for (const s of mockSubjects) map[s.id] = s.progressPercent;
    return map;
  }, []);
  const [progress, setProgressState] = useState<ProgressMap>(initial);
  const setProgress = (subjectId: string, percent: number) =>
    setProgressState((p) => ({ ...p, [subjectId]: Math.max(0, Math.min(100, percent)) }));
  const value = useMemo(() => ({ progress, setProgress }), [progress]);
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function SubjectCard({ subject }: { subject: Subject }) {
  const { progress } = useProgress();
  const pct = progress[subject.id] ?? 0;
  const isStarted = pct > 0;

  return (
    <Link
      to={`/subjects/${subject.id}`}
      className="group card p-4 hover:shadow-md transition-shadow flex flex-col"
    >
      <img src={subject.image} alt="" className="w-full h-32 object-contain mb-3 opacity-90" />
      <div className="flex-1">
        <h3 className="font-heading text-lg mb-2">{subject.name}</h3>
        <div className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
          <div className="h-2 bg-brand-primary rounded-full" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-2 text-sm text-slate-500">{pct}% complete</div>
      </div>
      <button className="btn-primary mt-4">{isStarted ? 'Continue' : 'Start'}</button>
    </Link>
  );
}

export function SubjectsListPage() {
  return (
    <div className="p-6">
      <h1 className="font-heading text-2xl mb-4">Subjects</h1>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {mockSubjects.map((s) => (
          <SubjectCard key={s.id} subject={s} />
        ))}
      </div>
    </div>
  );
}

export function SubjectDetailPage() {
  const { subjectId } = useParams();
  const subject = mockSubjects.find((s) => s.id === subjectId)!;
  const { progress, setProgress } = useProgress();
  const pct = progress[subject.id] ?? 0;
  const navigate = useNavigate();

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <img src={subject.image} alt="" className="w-10 h-10 object-contain" />
          <div>
            <h1 className="font-heading text-2xl">{subject.name}</h1>
            <div className="text-sm text-slate-500">{pct}% complete</div>
          </div>
        </div>
        <button
          className="btn-primary"
          onClick={() => setProgress(subject.id, Math.min(100, pct === 0 ? 10 : pct + 10))}
        >
          {pct === 0 ? 'Start' : 'Continue'}
        </button>
      </div>

      {subject.units.map((u) => (
        <div key={u.id} className="card p-4 mb-4">
          <h2 className="font-heading text-xl mb-2">{u.title}</h2>
          {u.chapters.map((c) => (
            <div key={c.id} className="mb-3">
              <h3 className="font-semibold mb-2">{c.title}</h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {c.lessons.map((l) => (
                  <Link
                    key={l.id}
                    to={`/subjects/${subject.id}/lessons/${l.id}`}
                    className="border border-slate-200/60 dark:border-slate-800/80 rounded p-3 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors"
                  >
                    <div className="font-medium mb-2">{l.title}</div>
                    <div className="space-y-1">
                      {l.videos.map((v) => (
                        <div key={v.id} className="flex items-center gap-2 text-sm text-slate-500">
                          <img src={v.thumbnail} alt="" className="w-8 h-8 rounded object-contain" />
                          <span className="truncate">{v.title}</span>
                          <span className="ml-auto">{v.duration}</span>
                        </div>
                      ))}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function LessonPlayerPage() {
  const { subjectId, lessonId } = useParams();
  const subject = mockSubjects.find((s) => s.id === subjectId)!;
  const lesson = subject.units.flatMap((u) => u.chapters).flatMap((c) => c.lessons).find((l) => l.id === lessonId)!;
  return (
    <div className="p-6">
      <Link to={`/subjects/${subjectId}`} className="text-sm text-brand-primary">← Back to {subject.name}</Link>
      <h1 className="font-heading text-2xl mt-2 mb-4">{lesson.title}</h1>
      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 card p-4">
          <div className="aspect-video bg-black/80 rounded-lg flex items-center justify-center text-white">Video Player</div>
        </div>
        <div className="card p-4">
          <h2 className="font-semibold mb-3">Videos</h2>
          <div className="space-y-2">
            {lesson.videos.map((v) => (
              <div key={v.id} className="flex items-center gap-3">
                <img src={v.thumbnail} alt="" className="w-12 h-12 rounded object-contain" />
                <div className="flex-1">
                  <div className="text-sm font-medium">{v.title}</div>
                  <div className="text-xs text-slate-500">{v.duration}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SubjectsLayout() {
  return (
    <ProgressProvider>
      <Outlet />
    </ProgressProvider>
  );
}

