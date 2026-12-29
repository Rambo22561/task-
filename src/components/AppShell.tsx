import { ReactNode, useState } from 'react';
import {
  BarChart3,
  Bell,
  CalendarDays,
  CalendarRange,
  CheckSquare,
  FolderKanban,
  Home,
  ListTodo,
  LogIn,
  Menu,
  MessageSquare,
  Mic,
  Moon,
  Plus,
  Settings,
  Sun,
  User,
  X,
} from 'lucide-react';
import {
  MOBILE_NAV_ITEMS,
  SCREEN_DEFINITIONS,
  ScreenId,
  SIDEBAR_GROUPS,
} from '../types/navigation';
import { ThemeMode } from '../types';
import { BrandMark } from './BrandMark';

const SCREEN_ICONS: Record<ScreenId, typeof Home> = {
  splash: Home,
  onboarding: Home,
  auth: LogIn,
  dashboard: Home,
  ai_chat: MessageSquare,
  voice: Mic,
  today: CheckSquare,
  all_tasks: ListTodo,
  upcoming: CalendarRange,
  calendar: CalendarDays,
  categories: FolderKanban,
  completed: CheckSquare,
  notifications: Bell,
  analytics: BarChart3,
  settings: Settings,
  profile: User,
};

interface AppShellProps {
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onAddTask: () => void;
  userName?: string | null;
  userEmail?: string | null;
  children: ReactNode;
}

export function AppShell({
  activeScreen,
  onNavigate,
  theme,
  onToggleTheme,
  onAddTask,
  userName,
  userEmail,
  children,
}: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const currentDef = SCREEN_DEFINITIONS[activeScreen];

  const handleSelect = (screen: ScreenId) => {
    onNavigate(screen);
    setDrawerOpen(false);
  };

  const renderNavLinks = () => (
    <div className="flex flex-col gap-6 py-4">
      {SIDEBAR_GROUPS.map((group) => (
        <div key={group.section}>
          <p className="px-3 mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            {group.label}
          </p>
          <div className="flex flex-col gap-0.5">
            {group.items.map((screenId) => {
              const def = SCREEN_DEFINITIONS[screenId];
              const Icon = SCREEN_ICONS[screenId];
              const isActive = activeScreen === screenId;
              return (
                <button
                  key={screenId}
                  type="button"
                  onClick={() => handleSelect(screenId)}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 text-left ${
                    isActive
                      ? 'bg-indigo-600/10 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={isActive ? 2.2 : 1.8} />
                  <span className="truncate">{def.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-slate-900 dark:bg-[#0b0e14] dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0f131c]">
        <div className="h-16 px-5 flex items-center border-b border-slate-200 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-lg"
          >
            <BrandMark />
          </button>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3">
          {renderNavLinks()}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800/80">
          {userName ? (
            <button
              type="button"
              onClick={() => handleSelect('profile')}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors min-w-0"
            >
              <div className="h-8 w-8 shrink-0 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold">
                {userName.trim().charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                  {userName}
                </p>
                {userEmail && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {userEmail}
                  </p>
                )}
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSelect('auth')}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/60 transition-colors whitespace-nowrap"
            >
              <LogIn className="h-[18px] w-[18px] shrink-0" />
              <span>Account Sign In</span>
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[82vw] h-full bg-white dark:bg-[#0f131c] border-r border-slate-200 dark:border-slate-800 flex flex-col shadow-xl">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <BrandMark />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav aria-label="Mobile menu" className="flex-1 overflow-y-auto px-3">
              {renderNavLinks()}
            </nav>
            <div className="p-3 border-t border-slate-200 dark:border-slate-800">
              {userName ? (
                <button
                  type="button"
                  onClick={() => handleSelect('profile')}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors min-w-0"
                >
                  <div className="h-8 w-8 shrink-0 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold">
                    {userName.trim().charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {userName}
                    </p>
                    {userEmail && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {userEmail}
                      </p>
                    )}
                  </div>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSelect('auth')}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <LogIn className="h-[18px] w-[18px] shrink-0" />
                  <span>Account Sign In</span>
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-[#0b0e14]/95 backdrop-blur-xs">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/70 shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-500 dark:text-slate-400 whitespace-nowrap">
                JANAN AI
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-900 dark:text-white truncate">
                {currentDef.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/70 transition-colors shrink-0"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onAddTask}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Add Task</span>
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 px-2 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0f131c]/95 backdrop-blur-xs grid grid-cols-5 items-center"
      >
        {MOBILE_NAV_ITEMS.map((screenId) => {
          const def = SCREEN_DEFINITIONS[screenId];
          const Icon = SCREEN_ICONS[screenId];
          const isActive = activeScreen === screenId;
          return (
            <button
              key={screenId}
              type="button"
              onClick={() => handleSelect(screenId)}
              className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-lg transition-colors min-w-0 ${
                isActive
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" strokeWidth={isActive ? 2.2 : 1.75} />
              <span className="text-[11px] font-medium truncate max-w-full whitespace-nowrap">
                {def.shortLabel}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
