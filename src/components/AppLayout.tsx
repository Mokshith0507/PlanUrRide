import { type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut, Car } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useRidePool } from '@/context/RidePoolContext';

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
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {showBack && (
            <button
              onClick={() => navigate(-1)}
              className="text-slate-500 hover:text-slate-700 transition-colors shrink-0"
            >
              <ArrowLeft size={20} />
            </button>
          )}
          <h1 className="text-sm sm:text-lg font-bold text-slate-900 truncate">
            {title}
          </h1>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {roleToggle && (
            <div
              role="group"
              aria-label="Switch role"
              className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 border border-slate-200"
            >
              <button
                type="button"
                onClick={() => handleRoleSwitch('passenger')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                  roleToggle === 'passenger'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Passenger
              </button>
              <button
                type="button"
                onClick={() => handleRoleSwitch('driver')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                  roleToggle === 'driver'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Driver
              </button>
            </div>
          )}
          {rightAction}
          {showLogout && (
            <button
              onClick={handleLogout}
              className="flex items-center gap-1 text-xs sm:text-sm text-red-500 hover:text-red-600 transition-colors px-2 py-1.5 rounded-lg hover:bg-red-50"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          )}
          <div className="hidden sm:flex items-center gap-1.5 text-blue-600">
            <Car size={20} />
          </div>
        </div>
      </header>
      <main className="max-w-2xl mx-auto px-4 py-6">{children}</main>
    </div>
  );
}
