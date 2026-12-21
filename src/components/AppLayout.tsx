import { type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut, Car, Sun, Moon } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useRidePool } from '@/context/RidePoolContext';
import { useTheme } from '@/context/ThemeContext';

interface AppLayoutProps {
  children: ReactNode;
  title: string;
  showBack?: boolean;
  showLogout?: boolean;
  roleToggle?: 'driver' | 'passenger';
  rightAction?: ReactNode;
}

export function AppLayout({
  children,
  title,
  showBack = false,
  showLogout = false,
  roleToggle,
  rightAction,
}: AppLayoutProps) {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { clearDemoSession, setSelectedRole } = useRidePool();
  const { theme, toggleTheme } = useTheme();

  const handleLogout = async () => {
    clearDemoSession();
    await signOut();
    navigate('/');
  };

  const handleRoleSwitch = (role: 'driver' | 'passenger') => {
    setSelectedRole(role);
    navigate(role === 'passenger' ? '/passenger' : '/driver');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <header className="sticky top-0 z-40 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2 transition-colors">
        <div className="flex items-center gap-2 min-w-0">
          {showBack && (
            <button
              onClick={() => navigate(-1)}
              className="text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors shrink-0"
              aria-label="Go back"
            >
              <ArrowLeft size={20} />
            </button>
          )}
          <h1 className="text-sm sm:text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
            {title}
          </h1>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {roleToggle && (
            <div
              role="group"
              aria-label="Switch role"
              className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            >
              <button
                type="button"
                onClick={() => handleRoleSwitch('passenger')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                  roleToggle === 'passenger'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                Passenger
              </button>
              <button
                type="button"
                onClick={() => handleRoleSwitch('driver')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                  roleToggle === 'driver'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                Driver
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            title={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors shrink-0"
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          {rightAction}
          {showLogout && (
            <button
              onClick={handleLogout}
              className="flex items-center gap-1 text-xs sm:text-sm text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300 transition-colors px-2 py-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          )}
          <div className="hidden sm:flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
            <Car size={20} />
          </div>
        </div>
      </header>
      <main className="max-w-2xl mx-auto px-4 py-6">{children}</main>
    </div>
  );
}
