import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom';
import { SubjectsLayout, SubjectsListPage, SubjectDetailPage, LessonPlayerPage } from './routes/SubjectsRoutes';
import { DashboardRoute, CalendarRoute, UBooksRoute, StudyPlannerRoute, CurriculumSetupRoute, SelectStudySetupRoute, MaxFlexSetupRoute, UBookLessonRoute } from './routes/LegacyRoutes';
import QBankLayout from './pages/qbank/Layout';
import CreateTestPage from './pages/qbank/CreateTest';
import PreviousTestsPage from './pages/qbank/PreviousTests';
import TestAttemptPage from './pages/TestAttempt';
import './index.css';
import NotebookPage from './pages/Notebook.tsx';
import SelectStudyCalendarView from './components/SelectStudyCalendarView.tsx';
import MaxFlexCalendarView from './components/MaxFlexCalendarView.tsx';

// Initialize dark mode on page load
(function initTheme() {
  const saved = localStorage.getItem('theme');
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = saved ? saved === 'dark' : prefersDark;
  
  if (isDark) {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
})();

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <DashboardRoute /> },
      { path: 'planner', element: <CalendarRoute /> },
      { path: 'ubooks', element: <UBooksRoute /> },
      { path: 'ubooks/subject/:subjectId', element: <UBooksRoute /> },
      { path: 'ubooks/lesson/:lessonId', element: <UBookLessonRoute /> },
      { path: 'study-planner', element: <StudyPlannerRoute /> },
      { path: 'setup/curriculum/:planId', element: <CurriculumSetupRoute /> },
      { path: 'setup/select/:planId', element: <SelectStudySetupRoute /> },
      { path: 'setup/max-flex/:planId', element: <MaxFlexSetupRoute /> },
      { path: 'select-study-calendar/:planId', element: <SelectStudyCalendarView onNavigate={() => {}} /> },
      { path: 'max-flex-calendar/:planId', element: <MaxFlexCalendarView onNavigate={() => {}} /> },
      {
        path: 'subjects',
        element: <SubjectsLayout />,
        children: [
          { index: true, element: <SubjectsListPage /> },
          { path: ':subjectId', element: <SubjectDetailPage /> },
          { path: ':subjectId/lessons/:lessonId', element: <LessonPlayerPage /> },
        ],
      },
      {
        path: 'qbank',
        element: <QBankLayout />,
        children: [
          { index: true, element: <Navigate to="createtest" replace /> },
          { path: 'createtest', element: <CreateTestPage /> },
          { path: 'previoustests', element: <PreviousTestsPage /> },
          { path: 'test/:testId', element: <TestAttemptPage /> },
        ],
      },
      { path: 'notebook', element: <NotebookPage /> },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);
