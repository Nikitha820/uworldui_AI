import React, { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import StudyPlanner from './components/StudyPlanner';
import CurriculumSetup from './components/CurriculumSetup';
import SelectStudySetup from './components/SelectStudySetup';
import MaxFlexSetup from './components/MaxFlexSetup';
import CalendarView from './components/CalendarView';
import UBooks from './components/UBooks';
import ChatWidget from './components/ChatWidget';
import { HeaderProvider, useHeader } from './contexts/HeaderContext';

type Screen = 'dashboard' | 'study-planner' | 'curriculum-setup' | 'select-study-setup' | 'max-flex-setup' | 'calendar-view' | 'ubooks';

function AppContent() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const headerContext = useHeader();

  const renderCurrentScreen = () => {
    switch (currentScreen) {
      case 'dashboard':
        return <Dashboard onNavigate={setCurrentScreen} />;
      case 'study-planner':
        return <StudyPlanner onPlanSelect={setCurrentScreen} />;
      case 'curriculum-setup':
        return <CurriculumSetup onNavigate={setCurrentScreen} />;
      case 'select-study-setup':
        return <SelectStudySetup onNavigate={setCurrentScreen} />;
      case 'max-flex-setup':
        return <MaxFlexSetup onNavigate={setCurrentScreen} />;
      case 'calendar-view':
        return <CalendarView onNavigate={setCurrentScreen} />;
      case 'ubooks':
        return <UBooks onNavigate={setCurrentScreen} />;
      default:
        return <Dashboard onNavigate={setCurrentScreen} />;
    }
  };

  const location = useLocation();
  const hasSidebar = !location.pathname.startsWith('/ubooks/lesson/');

  return (
    <div className="min-h-screen flex overflow-hidden bg-[rgb(var(--bg))] text-[rgb(var(--fg))] transition-colors">
      {hasSidebar && (
        <Sidebar 
          currentScreen={currentScreen} 
          onNavigate={setCurrentScreen} 
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        />
      )}
      <div className={`flex-1 flex flex-col ${hasSidebar ? (isSidebarCollapsed ? 'ml-16' : 'ml-60') : 'ml-0'} min-h-0 overflow-hidden transition-all duration-300`}>
        <Header
          leftOffsetClass={hasSidebar ? (isSidebarCollapsed ? 'left-16' : 'left-60') : 'left-0'}
          unitName={headerContext.unitName}
          chapterName={headerContext.chapterName}
          onPreviousChapter={headerContext.onPreviousChapter}
          onNextChapter={headerContext.onNextChapter}
          hasPreviousChapter={headerContext.hasPreviousChapter}
          hasNextChapter={headerContext.hasNextChapter}
        />
        <main className="relative flex-1 min-h-0 h-[calc(100vh-52px)] overflow-hidden bg-[rgb(var(--bg))] pt-[52px]">
          <Outlet />
        </main>
      </div>
      <ChatWidget />
    </div>
  );
}

function App() {
  return (
    <HeaderProvider>
      <AppContent />
    </HeaderProvider>
  );
}

export default App;