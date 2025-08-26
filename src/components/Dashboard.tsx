import React, { useEffect, useState } from 'react';
import { Calendar, BarChart3, FileText, ExternalLink } from '../icons';
import { fetchSubjects, fetchSubjectProgress, type SubjectDto, type SubjectProgressDto } from '../api/actions';

interface DashboardProps {
  onNavigate: (screen: string) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [subjectProgress, setSubjectProgress] = useState<Record<string, SubjectProgressDto>>({});
  const [loading, setLoading] = useState(true);
  const [overallProgress, setOverallProgress] = useState({
    totalLessons: 0,
    completedLessons: 0,
    completionPercentage: 0
  });

  // Fetch subjects and their progress
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        
        // Fetch all subjects
        const subjectsData = await fetchSubjects();
        setSubjects(subjectsData);

        // Fetch progress for each subject
        const progressData: Record<string, SubjectProgressDto> = {};
        let totalLessons = 0;
        let completedLessons = 0;

        for (const subject of subjectsData) {
          try {
            // Using a default user ID for now - you might want to get this from auth context
            const progress = await fetchSubjectProgress('temp-user-123', subject.id);
            progressData[subject.id] = progress;
            
            totalLessons += progress.totalLessons;
            completedLessons += progress.completedLessons;
          } catch (error) {
            console.warn(`Failed to fetch progress for subject ${subject.name}:`, error);
            // Set default progress for subjects that fail to load
            progressData[subject.id] = {
              subjectId: subject.id,
              totalUnits: 0,
              totalChapters: 0,
              totalLessons: 0,
              completedUnits: 0,
              completedChapters: 0,
              completedLessons: 0,
              completionPercentage: 0
            };
          }
        }

        setSubjectProgress(progressData);
        setOverallProgress({
          totalLessons,
          completedLessons,
          completionPercentage: totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0
        });

      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const getProgressStatus = (percentage: number) => {
    if (percentage === 0) return { text: 'Get Started', color: 'badge-error' };
    if (percentage === 100) return { text: 'Completed', color: 'badge-success' };
    if (percentage < 25) return { text: 'Getting Started', color: 'badge-warning' };
    if (percentage < 50) return { text: 'In Progress', color: 'badge-info' };
    if (percentage < 75) return { text: 'Good Progress', color: 'badge-success' };
    return { text: 'Almost Done', color: 'badge-success' };
  };

  const getCurrentChapter = (progress: SubjectProgressDto) => {
    if (progress.completedLessons === 0) return 'Not Started';
    if (progress.completedLessons === progress.totalLessons && progress.totalLessons > 0) return 'Completed';
    return 'Started';
  };

  return (
    <div className="p-8">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold mb-3 flex items-center gap-3">
            <div className="w-12 h-12 rounded-premium bg-[rgb(var(--primary))]/10 flex items-center justify-center shadow-premium-sm">
              <BarChart3 className="text-[rgb(var(--primary))]" size={28} weight="duotone" />
            </div>
            Dashboard
          </h1>
          <p className="text-[rgb(var(--muted))] max-w-2xl">Track your progress, manage your study plan, and stay on top of your MCAT preparation</p>
        </div>
        <div className="flex items-center">
          <div className="text-lg text-[rgb(var(--muted))]">Welcome back, </div>
          <div className="text-lg font-bold gradient-text ml-1">Kira</div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="card p-6 hover:shadow-premium-md transition-all duration-300 bg-[rgb(var(--card))]/95 backdrop-blur-sm border border-[rgb(var(--border))]/20">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold">Question Score</h3>
            <div className="w-12 h-12 rounded-premium bg-[rgb(var(--primary))]/10 flex items-center justify-center shadow-premium-sm">
              <BarChart3 size={22} className="text-[rgb(var(--primary))]" weight="duotone" />
            </div>
          </div>
          <div className="flex items-end justify-between">
            <div>
              <div className="text-3xl font-bold mb-1 gradient-text">{overallProgress.completionPercentage}%</div>
              <div className="text-sm text-[rgb(var(--muted))]">Current Performance</div>
            </div>
            <div className={`px-3 py-1.5 bg-[rgb(var(--surface))]/80 rounded-premium flex items-center justify-center border border-[rgb(var(--border))]/20 shadow-premium-sm ${getProgressStatus(overallProgress.completionPercentage).color}`}>
              <span className="text-xs font-medium">{getProgressStatus(overallProgress.completionPercentage).text}</span>
            </div>
          </div>
        </div>

        <div className="card p-6 hover:shadow-premium-md transition-all duration-300 bg-[rgb(var(--card))]/95 backdrop-blur-sm border border-[rgb(var(--border))]/20">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold">QBank Usage</h3>
            <div className="w-12 h-12 rounded-premium bg-[rgb(var(--accent))]/10 flex items-center justify-center shadow-premium-sm">
              <FileText size={22} className="text-[rgb(var(--accent))]" weight="duotone" />
            </div>
          </div>
          <div className="flex items-end justify-between">
            <div>
              <div className="text-3xl font-bold mb-1 gradient-text">{overallProgress.completionPercentage}%</div>
              <div className="text-sm text-[rgb(var(--muted))]">{overallProgress.completedLessons} / {overallProgress.totalLessons} used</div>
            </div>
            <div className="h-3 w-28 bg-[rgb(var(--surface))]/80 rounded-full overflow-hidden border border-[rgb(var(--border))]/20 shadow-premium-sm">
              <div className="h-full bg-gradient-to-r from-[rgb(var(--primary))] to-[rgb(var(--accent))]" style={{ width: `${overallProgress.completionPercentage}%` }}></div>
            </div>
          </div>
        </div>

        <div className="card p-6 hover:shadow-premium-md transition-all duration-300 bg-[rgb(var(--card))]/95 backdrop-blur-sm border border-[rgb(var(--border))]/20">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold">Test Progress</h3>
            <div className="w-12 h-12 rounded-premium bg-[rgb(var(--success))]/10 flex items-center justify-center shadow-premium-sm">
              <ExternalLink size={22} className="text-[rgb(var(--success))]" weight="duotone" />
            </div>
          </div>
          <div className="flex items-end justify-between">
            <div>
              <div className="text-3xl font-bold mb-1 gradient-text">{overallProgress.completionPercentage}%</div>
              <div className="text-sm text-[rgb(var(--muted))]">{overallProgress.completedLessons} / {overallProgress.totalLessons} Completed</div>
            </div>
            <div className="flex gap-1.5">
              <div className={`h-4 w-4 rounded-full border border-[rgb(var(--border))]/20 shadow-premium-sm ${overallProgress.completionPercentage > 0 ? 'bg-[rgb(var(--success))]' : 'bg-[rgb(var(--surface))]/80'}`} />
              <div className={`h-4 w-4 rounded-full border border-[rgb(var(--border))]/20 shadow-premium-sm ${overallProgress.completionPercentage > 33 ? 'bg-[rgb(var(--success))]' : 'bg-[rgb(var(--surface))]/80'}`} />
              <div className={`h-4 w-4 rounded-full border border-[rgb(var(--border))]/20 shadow-premium-sm ${overallProgress.completionPercentage > 66 ? 'bg-[rgb(var(--success))]' : 'bg-[rgb(var(--surface))]/80'}`} />
            </div>
          </div>
        </div>
      </div>

      {/* Study Planner Section */}
      <div className="card p-8 mb-8 overflow-hidden relative bg-[rgb(var(--card))]/95 backdrop-blur-xl border border-[rgb(var(--border))]/20 shadow-premium-lg">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[rgb(var(--primary))]/5 rounded-full -mr-20 -mt-20 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-[rgb(var(--accent))]/5 rounded-full -ml-20 -mb-20 blur-3xl"></div>
        
        <div className="relative">
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-premium bg-[rgb(var(--primary))]/10 flex items-center justify-center shadow-premium-sm">
                <Calendar className="text-[rgb(var(--primary))]" size={22} weight="duotone" />
              </div>
              <div>
                <h2 className="text-xl font-heading font-bold">Study Planner</h2>
                <p className="text-sm text-[rgb(var(--muted))]">Create your personalized study schedule</p>
              </div>
            </div>
            <div className="badge-premium flex items-center gap-2 px-3 py-1.5 shadow-premium-sm">
              <span className="w-1.5 h-1.5 bg-[rgb(var(--success))] rounded-full animate-pulse"></span>
              Today: {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </div>
          </div>
          
          <div className="text-center py-12 max-w-2xl mx-auto">
            <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-[rgb(var(--primary))]/20 to-[rgb(var(--accent))]/20 rounded-premium flex items-center justify-center shadow-premium-glow">
              <Calendar className="text-[rgb(var(--primary))]" size={36} weight="duotone" />
            </div>
            <h3 className="text-2xl font-heading font-bold mb-3 gradient-text">We Will Keep You On Track!</h3>
            <p className="text-[rgb(var(--muted))] mb-8 max-w-md mx-auto">
              Setup your custom Study Plan so you can stay prepared for the MCAT. 
              Just answer a few questions, and we'll create a personalized schedule tailored to your needs.
            </p>
            <button 
              onClick={() => onNavigate('study-planner')}
              className="btn-primary btn-lg shadow-premium-md hover:shadow-premium-lg transition-all duration-300 transform hover:translate-y-[-2px] active:translate-y-0"
            >
              Set Up Your Study Plan
            </button>
          </div>
        </div>
      </div>

      {/* Study Progress Table */}
      <div className="card overflow-hidden bg-[rgb(var(--card))]/95 backdrop-blur-sm border border-[rgb(var(--border))]/20 shadow-premium-lg">
        <div className="p-6 border-b border-[rgb(var(--border))]/20 bg-[rgb(var(--surface))]/50">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-heading font-bold mb-2 flex items-center gap-2">
                <FileText className="text-[rgb(var(--primary))]" size={20} weight="duotone" />
                Study Progress
              </h3>
              <div className="flex items-center gap-3">
                <div className="text-sm text-[rgb(var(--muted))]">{overallProgress.completedLessons} / {overallProgress.totalLessons} completed</div>
              </div>
            </div>
            <button 
              onClick={() => onNavigate('ubooks')}
              className="btn-outline shadow-premium-sm hover:shadow-premium-md transition-all duration-200 transform hover:translate-y-[-1px] active:translate-y-0"
            >
              View All Subjects
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-[rgb(var(--surface))]/50">
                <th className="px-6 py-4 text-left font-semibold text-[rgb(var(--fg))]">Subject</th>
                <th className="px-6 py-4 text-left font-semibold text-[rgb(var(--fg))]">QBank Lessons</th>
                <th className="px-6 py-4 text-left font-semibold text-[rgb(var(--fg))]">Flashcard Decks</th>
                <th className="px-6 py-4 text-right font-semibold text-[rgb(var(--fg))]">Current Chapter</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-[rgb(var(--muted))]">
                    Loading progress data...
                  </td>
                </tr>
              ) : (
                subjects.map((subject, index) => {
                  const progress = subjectProgress[subject.id];
                  const progressPercentage = progress?.completionPercentage || 0;
                  const status = getProgressStatus(progressPercentage);
                  
                  return (
                    <tr key={subject.id} className="hover:bg-[rgb(var(--surface))]/30 border-b border-[rgb(var(--border))]/10 last:border-0">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-premium bg-[rgb(var(--primary))]/10 flex items-center justify-center text-xs font-medium shadow-premium-sm">{index + 1}</div>
                          <span className="font-medium">{subject.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="h-2.5 w-28 bg-[rgb(var(--surface))]/80 rounded-full overflow-hidden border border-[rgb(var(--border))]/20 shadow-premium-sm">
                            <div className="h-full bg-gradient-to-r from-[rgb(var(--primary))] to-[rgb(var(--accent))]" style={{ width: `${progressPercentage}%` }}></div>
                          </div>
                          <span className="text-sm text-[rgb(var(--muted))]">{progressPercentage}%</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-[rgb(var(--muted))]">
                        {progress ? `${progress.completedLessons} of ${progress.totalLessons} Complete` : '0 of 0 Complete'}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className={`px-2 py-0.5 shadow-premium-sm text-xs rounded-full ${
                          progress ? 
                            (progress.completedLessons === 0 ? 'bg-gray-100 text-gray-600' :
                             progress.completedLessons === progress.totalLessons && progress.totalLessons > 0 ? 'bg-blue-100 text-blue-600' :
                             'bg-green-100 text-green-600') :
                          'bg-gray-100 text-gray-600'
                        }`}>
                          {progress ? getCurrentChapter(progress) : 'Not Started'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-12 py-8 text-center">
        <div className="inline-block bg-[rgb(var(--surface))]/50 px-6 py-4 rounded-premium border border-[rgb(var(--border))]/20 shadow-premium-sm">
          <div className="flex items-center justify-center gap-3 mb-2">
            <div className="w-8 h-8 rounded-premium bg-[rgb(var(--primary))]/10 flex items-center justify-center shadow-premium-sm">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" fill="currentColor" opacity="0.8" />
              </svg>
            </div>
            <span className="gradient-text font-bold text-lg">EnsarEdu</span>
          </div>
          <p className="text-sm text-[rgb(var(--muted))]">
            Copyright © {new Date().getFullYear()} <span className="text-[rgb(var(--fg))] font-medium">Premium MCAT Prep Platform</span>. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Dashboard;