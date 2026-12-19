import { useNavigate, Navigate } from 'react-router-dom';
import { Car, Users, ArrowRight, ShieldCheck, Route } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useRidePool } from '@/context/RidePoolContext';
import { Spinner } from '@/components/ui/Common';

export function GetStarted() {
  const navigate = useNavigate();
  const { session, profile, loading } = useAuth();
  const { demoSession, selectedRole, setSelectedRole } = useRidePool();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  // Already logged in (Supabase or Demo OTP session)
  if ((session && profile) || demoSession) {
    if (profile?.role === 'admin') {
      return <Navigate to="/admin" replace />;
    }
    const targetRole =
      demoSession?.role ||
      selectedRole ||
      (profile?.role === 'passenger' ? 'passenger' : 'driver');
    return <Navigate to={targetRole === 'passenger' ? '/passenger' : '/driver'} replace />;
  }

  const handleSelectRole = (role: 'driver' | 'passenger') => {
    setSelectedRole(role);
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-xl">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-slate-900 text-white shadow-md mb-4 overflow-hidden">
            <img
              src="/ridesync-logo.jpg"
              alt="PlanUrRide"
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            PlanUrRide
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-2">
            Verified City Lifts &amp; Advance Outstation Seat Sharing
          </p>
        </div>

        {/* Two Large Selectable Role Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => handleSelectRole('driver')}
            className="group bg-white rounded-2xl border border-slate-200 shadow-sm p-6 text-left hover:border-slate-900 hover:shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Car size={24} />
              </div>
              <ArrowRight
                size={18}
                className="text-slate-400 group-hover:text-slate-900 group-hover:translate-x-0.5 transition-all"
              />
            </div>

            <h2 className="text-lg font-bold text-slate-900">
              Continue as Driver
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
              Go live on city corridors or post 1–3 day advance outstation trips to share fuel costs.
            </p>

            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600">
              <Route size={14} />
              <span>City Lift &amp; Outstation</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectRole('passenger')}
            className="group bg-white rounded-2xl border border-slate-200 shadow-sm p-6 text-left hover:border-slate-900 hover:shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Users size={24} />
              </div>
              <ArrowRight
                size={18}
                className="text-slate-400 group-hover:text-slate-900 group-hover:translate-x-0.5 transition-all"
              />
            </div>

            <h2 className="text-lg font-bold text-slate-900">
              Continue as Passenger
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
              Book verified city lifts or reserve outstation seats with optional Women-Only Pool safety.
            </p>

            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
              <ShieldCheck size={14} />
              <span>OTP-Verified Boarding</span>
            </div>
          </button>
        </div>

        <p className="text-center text-xs text-slate-400 mt-6">
          100% Software Dual-Mode Ride Pooling • Verified Co-Travelers
        </p>
      </div>
    </div>
  );
}
