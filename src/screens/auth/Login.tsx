import { useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Mail,
  Lock,
  Car,
  Users,
  LogIn,
  Phone,
  KeyRound,
  ShieldCheck,
  ShieldAlert,
  User,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useRidePool } from '@/context/RidePoolContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { UserGender } from '@/types';

type AuthTab = 'email' | 'otp';

export function Login() {
  const { signIn, profile } = useAuth();
  const {
    selectedRole,
    setSelectedRole,
    setDemoSession,
    userName,
    setUserName,
    userGender,
    setUserGender,
    isVerified,
    setIsVerified,
  } = useRidePool();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<AuthTab>('email');

  // Email & Password state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Mobile OTP state
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpNote, setOtpNote] = useState<string | null>(null);

  // One-time Profile Setup step
  const [showProfileSetup, setShowProfileSetup] = useState(false);
  const [setupName, setSetupName] = useState(
    () => userName || profile?.full_name || ''
  );
  const [setupGender, setSetupGender] = useState<UserGender>(userGender);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const targetDashboard =
    selectedRole === 'passenger' ? '/passenger' : '/driver';

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { error: signInError } = await signIn(identifier, password);
    setLoading(false);

    if (signInError) {
      setError(signInError);
      return;
    }

    // Move to lightweight one-time profile setup (or prefill from Supabase/localStorage)
    setSetupName((prev) => prev || profile?.full_name || '');
    setShowProfileSetup(true);
  };

  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setOtpNote(null);

    const cleanedPhone = phone.replace(/\D/g, '');
    if (cleanedPhone.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setLoading(true);
    try {
      const { error: smsError } = await supabase.auth.signInWithOtp({
        phone: `+91${cleanedPhone}`,
      });
      if (smsError) {
        setOtpNote('SMS provider not configured — use demo OTP 1234.');
      } else {
        setOtpNote('OTP sent! (Demo fallback: 1234)');
      }
    } catch {
      setOtpNote('SMS provider not configured — use demo OTP 1234.');
    } finally {
      setLoading(false);
      setOtpSent(true);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanedOtp = otp.trim();
    if (!/^\d{4,6}$/.test(cleanedOtp)) {
      setError('Please enter the 4-digit OTP (Demo: 1234).');
      return;
    }

    setLoading(true);
    if (cleanedOtp === '1234') {
      setLoading(false);
      setShowProfileSetup(true);
      return;
    }

    try {
      const cleanedPhone = phone.replace(/\D/g, '');
      const { error: verifyError } = await supabase.auth.verifyOtp({
        phone: `+91${cleanedPhone}`,
        token: cleanedOtp,
        type: 'sms',
      });
      if (verifyError) {
        setError('Invalid OTP. Enter 1234 for the software demo.');
        setLoading(false);
        return;
      }
      setLoading(false);
      setShowProfileSetup(true);
    } catch {
      setError('Invalid OTP. Enter 1234 for the software demo.');
      setLoading(false);
    }
  };

  const handleCompleteProfileSetup = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const finalName =
      setupName.trim() ||
      profile?.full_name ||
      (selectedRole === 'driver' ? 'Demo Driver' : 'Demo Passenger');

    setUserName(finalName);
    setUserGender(setupGender);

    setDemoSession({
      id: profile?.id || `demo-${Date.now()}`,
      fullName: finalName,
      phone: phone.trim() || profile?.phone || undefined,
      email: identifier.includes('@') ? identifier.trim() : profile?.email,
      role: selectedRole,
      gender: setupGender,
      verified: isVerified,
    });

    navigate(targetDashboard);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Top back bar */}
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft size={15} />
            Change role
          </button>

          {/* Interactive One-Time Verification Badge (Demo) */}
          {isVerified ? (
            <button
              type="button"
              onClick={() => setIsVerified(false)}
              title="One-time ID verified (click to toggle)"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer"
            >
              <ShieldCheck size={14} className="text-emerald-600" />
              <span className="text-xs font-semibold text-emerald-700">
                Verified ✓
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsVerified(true)}
              title="Click to verify ID for demo"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 hover:bg-amber-100 transition-colors cursor-pointer"
            >
              <ShieldAlert size={14} className="text-amber-600" />
              <span className="text-xs font-semibold text-amber-700">
                Pending Verification
              </span>
            </button>
          )}
        </div>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-slate-900 text-white rounded-2xl mb-3 shadow-md">
            <Car className="w-7 h-7" />
          </div>

          <h1 className="text-2xl font-bold text-slate-900">PlanUrRide</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Verified City Lifts &amp; Advance Outstation Seat Sharing
          </p>

          {/* Role Pill */}
          <div className="mt-3 inline-flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setSelectedRole(selectedRole === 'driver' ? 'passenger' : 'driver')
              }
              title="Click to switch role"
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-colors ${
                selectedRole === 'driver'
                  ? 'bg-blue-50 border-blue-200 text-blue-700'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-700'
              }`}
            >
              {selectedRole === 'driver' ? (
                <Car size={14} />
              ) : (
                <Users size={14} />
              )}
              <span>
                {selectedRole === 'driver' ? 'Driver Mode' : 'Passenger Mode'}
              </span>
            </button>
          </div>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-6">
          {showProfileSetup ? (
            <form onSubmit={handleCompleteProfileSetup} className="space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <CheckCircle2 size={20} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    One-Time Profile Setup
                  </h2>
                  <p className="text-xs text-slate-500">
                    Used for verified pooling &amp; Women-Only Pool safety
                  </p>
                </div>
              </div>

              <Input
                label="Full Name"
                type="text"
                placeholder={
                  selectedRole === 'driver'
                    ? 'e.g., Ananya Reddy'
                    : 'e.g., Priya Nair'
                }
                icon={<User size={18} />}
                value={setupName}
                onChange={(e) => setSetupName(e.target.value)}
                required
              />

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Gender
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Female', 'Male', 'Other'] as UserGender[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setSetupGender(g)}
                      className={`py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-semibold transition-all ${
                        setupGender === g
                          ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  Enables Women-Only Pool filtering when Female is selected.
                </p>
              </div>

              {/* Verification Status Toggle inside Setup */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <p className="text-xs font-semibold text-slate-800">
                    One-Time ID Verification
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Tap badge to toggle for demo
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsVerified(!isVerified)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors ${
                    isVerified
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-amber-50 border-amber-200 text-amber-700'
                  }`}
                >
                  {isVerified ? (
                    <>
                      <ShieldCheck size={14} />
                      Verified ✓
                    </>
                  ) : (
                    <>
                      <ShieldAlert size={14} />
                      Pending Verification
                    </>
                  )}
                </button>
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full bg-slate-900 text-white hover:bg-slate-800"
              >
                Continue to{' '}
                {selectedRole === 'driver'
                  ? 'Driver Dashboard'
                  : 'Passenger Dashboard'}
              </Button>
            </form>
          ) : (
            <>
              {/* Auth Tabs */}
              <div
                role="tablist"
                aria-label="Login method"
                className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 mb-5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'email'}
                  onClick={() => {
                    setActiveTab('email');
                    setError(null);
                  }}
                  className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                    activeTab === 'email'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Email &amp; Password
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'otp'}
                  onClick={() => {
                    setActiveTab('otp');
                    setError(null);
                  }}
                  className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                    activeTab === 'otp'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Mobile OTP
                </button>
              </div>

              {activeTab === 'email' ? (
                <form onSubmit={handleEmailSubmit} className="space-y-4">
                  <Input
                    label="Email or Phone Number"
                    type="text"
                    placeholder="you@example.com or 9876543210"
                    icon={<Mail size={18} />}
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    required
                    autoComplete="username"
                  />

                  <Input
                    label="Password"
                    type="password"
                    placeholder="Enter your password"
                    icon={<Lock size={18} />}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                  />

                  {error && (
                    <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5">
                      <p className="text-xs sm:text-sm text-red-600">{error}</p>
                    </div>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    loading={loading}
                    className="w-full bg-slate-900 text-white hover:bg-slate-800"
                  >
                    Sign In
                    <LogIn className="ml-2" size={18} />
                  </Button>
                </form>
              ) : !otpSent ? (
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <Input
                    label="Mobile Number"
                    type="tel"
                    placeholder="9876543210"
                    icon={<Phone size={18} />}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    maxLength={10}
                    required
                  />

                  {error && (
                    <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5">
                      <p className="text-xs sm:text-sm text-red-600">{error}</p>
                    </div>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    loading={loading}
                    className="w-full bg-slate-900 text-white hover:bg-slate-800"
                  >
                    Send OTP
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>OTP sent to +91 {phone}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpSent(false);
                        setOtp('');
                        setError(null);
                      }}
                      className="text-blue-600 font-semibold hover:underline"
                    >
                      Change
                    </button>
                  </div>

                  <Input
                    label="Enter 4-Digit OTP"
                    type="text"
                    inputMode="numeric"
                    placeholder="1234"
                    icon={<KeyRound size={18} />}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    maxLength={6}
                    required
                  />

                  {otpNote && (
                    <div className="rounded-xl bg-blue-50 border border-blue-200 px-3.5 py-2 text-xs text-blue-700 font-medium">
                      {otpNote}
                    </div>
                  )}

                  {error && (
                    <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5">
                      <p className="text-xs sm:text-sm text-red-600">{error}</p>
                    </div>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    loading={loading}
                    className="w-full bg-slate-900 text-white hover:bg-slate-800"
                  >
                    Verify &amp; Continue
                  </Button>
                </form>
              )}

              <p className="text-center text-xs sm:text-sm text-slate-500 mt-5">
                Don&apos;t have an account?{' '}
                <Link
                  to="/register"
                  className="text-blue-600 font-semibold hover:underline"
                >
                  Sign up
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
