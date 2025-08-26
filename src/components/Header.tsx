import React, { useEffect, useState } from 'react';
import { Calendar, User, LogOut, Moon, Sun, ChevronLeft, ChevronRight, CircularArrowLeft, CircularArrowRight } from '../icons';
import { useLocation, useNavigate } from 'react-router-dom';

type HeaderProps = {
  leftOffsetClass?: string;
  unitName?: string;
  chapterName?: string;
  onPreviousChapter?: () => void;
  onNextChapter?: () => void;
  hasPreviousChapter?: boolean;
  hasNextChapter?: boolean;
};

const Header: React.FC<HeaderProps> = ({
  leftOffsetClass = 'left-60',
  unitName,
  chapterName,
  onPreviousChapter,
  onNextChapter,
  hasPreviousChapter = false,
  hasNextChapter = false
}) => {
  const [isDark, setIsDark] = useState<boolean>(false);
  const location = useLocation();
  const navigate = useNavigate();

  // Check if we're on a lesson page
  const isLessonPage = location.pathname.startsWith('/ubooks/lesson/');

  useEffect(() => {
    const saved = localStorage.getItem('theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const nextDark = saved ? saved === 'dark' : prefersDark;
    setIsDark(nextDark);
    document.documentElement.classList.toggle('dark', nextDark);
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('theme', next ? 'dark' : 'light');
  };

  const handleBackNavigation = () => {
    // Check if we have a subjectId in the URL query parameters
    const urlParams = new URLSearchParams(location.search);
    const subjectId = urlParams.get('subjectId');
    
    if (subjectId) {
      // Navigate back to the subject detail view
      navigate(`/ubooks/subject/${subjectId}`);
    } else {
      // Navigate back to the main UBooks page
      navigate('/ubooks');
    }
  };

  return (
    <header className={`bg-white/70 dark:bg-[rgb(var(--card))] backdrop-blur border-b border-slate-200/60 dark:border-[rgb(var(--border))] text-[rgb(var(--fg))] px-6 py-3 flex items-center justify-between fixed top-0 ${leftOffsetClass} right-0 z-30`}>
      <div className="flex items-center space-x-2">
        {isLessonPage && (unitName || chapterName) && (
          <div className="flex items-center space-x-4">
            {/* Back arrow */}
            <button
              onClick={handleBackNavigation}
              className="flex items-center text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
              title="Back to Subject"
            >
              <ChevronRight size={20} weight="bold" className="rotate-180" />
            </button>

            {/* Unit and Chapter info */}
            <div className="flex flex-col">
              {unitName && (
                <div className="text-sm text-black">
                  {unitName}
                </div>
              )}
              {chapterName && (
                <div className="text-xs text-slate-800 dark:text-slate-100">
                  {chapterName}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center space-x-4 text-sm">
        {/* Chapter navigation for lesson pages */}
        {isLessonPage && (onPreviousChapter || onNextChapter) && (
          <>
            <button
              disabled={!hasPreviousChapter}
              className={`inline-flex items-center gap-1 ${
                hasPreviousChapter
                  ? 'text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300'
                  : 'text-slate-400 cursor-not-allowed'
              } transition-colors`}
              onClick={onPreviousChapter}
            >
              <CircularArrowLeft size={14} /> Previous Chapter
            </button>
            <button
              disabled={!hasNextChapter}
              className={`inline-flex items-center gap-1 ${
                hasNextChapter
                  ? 'text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300'
                  : 'text-slate-400 cursor-not-allowed'
              } transition-colors`}
              onClick={onNextChapter}
            >
              Next Chapter <CircularArrowRight size={14} />
            </button>
            <div className="h-5 w-px bg-slate-200 dark:bg-[rgb(var(--border))]" />
          </>
        )}

        {/* Regular header buttons */}
        <button className="flex items-center space-x-1 hover:text-[rgb(var(--primary))]">
          <Calendar size={16} />
          <span>Test Date</span>
        </button>
        <button className="flex items-center space-x-1 hover:text-[rgb(var(--primary))]">
          <User size={16} />
          <span>My Account</span>
        </button>
        <button className="flex items-center space-x-1 hover:text-[rgb(var(--primary))]">
          <LogOut size={16} />
          <span>Log out</span>
        </button>
        <div className="h-5 w-px bg-slate-200 dark:bg-[rgb(var(--border))]" />
        <button
          aria-label="Toggle theme"
          onClick={toggleTheme}
          className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-slate-200/60 dark:border-[rgb(var(--border))] hover:bg-slate-50 dark:hover:bg-[rgb(var(--secondary))] transition-colors"
        >
          {isDark ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </header>
  );
};

export default Header;