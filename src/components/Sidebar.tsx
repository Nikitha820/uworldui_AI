import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  BarChart3, 
  Calendar, 
  Book, 
  FileQuestion, 
  GraduationCap, 
  CreditCard,
  BookOpen,
  RotateCcw,
  HelpCircle,
  MessageSquare,
  ChevronDown,
  ChevronRight
} from '../icons';

interface SidebarProps {
  currentScreen?: string;
  onNavigate?: (screen: any) => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentScreen, onNavigate, isCollapsed = false, onToggleCollapse }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [qbankOpen, setQbankOpen] = React.useState(false);
  const menuItems = [
    { id: 'dashboard', icon: BarChart3, label: 'Dashboard' },
    { id: 'study-planner', icon: Calendar, label: 'Study Planner' },
    { id: 'ubooks', icon: Book, label: 'UBooks' },
    // { id: 'subjects', icon: BookOpen, label: 'Subjects' },
    { id: 'qbank', icon: FileQuestion, label: 'QBank' },
    { id: 'aamc', icon: GraduationCap, label: 'AAMC® Resources' },
    { id: 'flashcards', icon: CreditCard, label: 'Flashcards' },
    { id: 'notebook', icon: BookOpen, label: 'My Notebook' },
    { id: 'reset', icon: RotateCcw, label: 'Reset Options' },
    { id: 'help', icon: HelpCircle, label: 'Help' },
    { id: 'forum', icon: MessageSquare, label: 'Forum' }
  ];

  // Derive active id from the current URL to ensure correct highlight
  const pathname = location.pathname;
  const pathToId = (path: string): string => {
    if (path === '/') return 'dashboard';
    if (path.startsWith('/subjects')) return 'subjects';
    if (path.startsWith('/ubooks')) return 'ubooks';
    if (path.startsWith('/planner')) return 'calendar-view';
    if (path.startsWith('/qbank') || path.startsWith('/test/')) return 'qbank';
    if (path.startsWith('/notebook')) return 'notebook';
    if (
      path.startsWith('/study-planner') ||
      path.startsWith('/setup/curriculum') ||
      path.startsWith('/setup/select') ||
      path.startsWith('/setup/max-flex')
    ) {
      return 'study-planner';
    }
    return currentScreen ?? 'dashboard';
  };
  const activeId = pathToId(pathname);

  // Auto-open QBank submenu when on any QBank-related route
  React.useEffect(() => {
    if (pathname.startsWith('/qbank') || pathname.startsWith('/test/')) {
      setQbankOpen(true);
    }
  }, [pathname]);

  return (
    <div className={`${isCollapsed ? 'w-16' : 'w-60'} bg-[rgb(var(--card))]/95 text-[rgb(var(--fg))] border-r border-[rgb(var(--border))]/20 flex flex-col fixed top-0 left-0 h-screen overflow-y-auto z-40 shadow-premium-lg backdrop-blur-xl transition-all duration-300`}>
      {/* Logo Section */}
      <div className={`${isCollapsed ? 'p-4' : 'p-6'} border-b border-[rgb(var(--border))]/20`}>
        <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'}`}>
          <button
            onClick={onToggleCollapse}
            className="p-1 rounded-md hover:bg-[rgb(var(--surface))]/80 transition-colors"
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <svg width="36" height="36" viewBox="0 0 64 64" aria-hidden="true">
              <defs>
                <linearGradient id="logoGradient" x1="0" x2="1" y1="0" y2="1">
                  <stop offset="0%" stopColor="rgb(var(--primary))" />
                  <stop offset="100%" stopColor="rgb(var(--accent))" />
                </linearGradient>
              </defs>
              <circle cx="32" cy="32" r="30" fill="url(#logoGradient)" opacity="0.15" />
              <path d="M20 40c8-2 16-2 24 0M20 24l12-6 12 6-12 6-12-6z" stroke="url(#logoGradient)" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          {!isCollapsed && (
            <div className="flex-1">
              <div className="gradient-text text-xl font-heading font-bold">EnsarEdu</div>
              <div className="text-xs text-[rgb(var(--muted))] flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-[rgb(var(--success))] rounded-full animate-pulse"></span>
                Premium MCAT Prep
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className={`flex-1 py-6 ${isCollapsed ? 'px-2' : 'px-4'} space-y-1.5`}>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeId === item.id ||
            (item.id === 'study-planner' && activeId === 'study-planner');

          // QBank submenu active states
          const qbankCreateActive = pathname === '/qbank' || pathname.startsWith('/qbank/createtest');
          const qbankPrevActive = pathname.startsWith('/qbank/previoustests');

          return (
            <div key={item.id}>
              <button
                onClick={() => {
                  if (item.id === 'qbank') {
                    setQbankOpen((prev) => !prev);
                    return;
                  }
                  // Route mapping for sidebar items
                  const routeMap: Record<string, string> = {
                    dashboard: '/',
                    'study-planner': '/study-planner',
                    ubooks: '/ubooks',
                    subjects: '/subjects',
                    'calendar-view': '/planner',
                    qbank: '/qbank',
                    notebook: '/notebook',
                  };
                  const route = routeMap[item.id];
                  if (route) {
                    navigate(route);
                  } else if (onNavigate) {
                    onNavigate(item.id as any);
                  }
                }}
                className={`flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'} w-full ${isCollapsed ? 'px-2' : 'px-4'} py-2.5 rounded-premium text-sm transition-all duration-200 ${isActive 
                  ? 'bg-[rgb(var(--primary))]/10 text-[rgb(var(--primary))] font-medium shadow-premium-sm'
                  : 'text-[rgb(var(--muted))] hover:text-[rgb(var(--fg))] hover:bg-[rgb(var(--surface))]/80 font-normal'}`}
                title={isCollapsed ? item.label : undefined}
              >
                <Icon size={20} weight={isActive ? "duotone" : "regular"} className={isActive ? "text-[rgb(var(--primary))]" : ""} />
                {!isCollapsed && (
                  <>
                    <span>{item.label}</span>
                    {item.id === 'qbank' && (
                      <span className="ml-auto flex items-center">
                        {qbankOpen ? (
                          <ChevronDown size={16} />
                        ) : (
                          <ChevronRight size={16} />
                        )}
                      </span>
                    )}
                  </>
                )}
              </button>

              {item.id === 'qbank' && qbankOpen && !isCollapsed && (
                <div className="mt-1 ml-10 flex flex-col gap-1">
                  <button
                    onClick={() => navigate('/qbank/createtest')}
                    className={`text-left px-3 py-1.5 rounded-premium text-xs transition-colors ${qbankCreateActive ? 'bg-[rgb(var(--surface))] text-[rgb(var(--fg))] font-medium' : 'text-[rgb(var(--muted))] hover:text-[rgb(var(--fg))] hover:bg-[rgb(var(--surface))]/80'}`}
                  >
                    Create Test
                  </button>
                  <button
                    onClick={() => navigate('/qbank/previoustests')}
                    className={`text-left px-3 py-1.5 rounded-premium text-xs transition-colors ${qbankPrevActive ? 'bg-[rgb(var(--surface))] text-[rgb(var(--fg))] font-medium' : 'text-[rgb(var(--muted))] hover:text-[rgb(var(--fg))] hover:bg-[rgb(var(--surface))]/80'}`}
                  >
                    Previous Tests
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );
};

export default Sidebar;