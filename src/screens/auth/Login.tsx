import { useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Mail,
  Lock,
  Car,
  LogIn,
  Phone,
  KeyRound,
  ShieldCheck,
  ShieldAlert,
  User,
  CheckCircle2,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useRidePool } from '@/context/RidePoolContext';
import { useTheme } from '@/context/ThemeContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { UserGender } from '@/types';

type AuthTab = 'email' | 'otp';

export function Login() {
  const { signIn, profile } = useAuth();
  const {
    selectedRole,
    setDemoSession,
    getSavedProfile,
    saveProfileForAccount,
  } = useRidePool();
  const { theme, toggleTheme } = useTheme();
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

  // One-time Profile Setup step (scoped to the newly logged-in account)
  const [showProfileSetup, setShowProfileSetup] = useState(false);
  const [setupAccountKey, setSetupAccountKey] = useState('');
  const [setupEmail, setSetupEmail] = useState<string | undefined>(undefined);
  const [setupPhone, setSetupPhone] = useState<string | undefined>(undefined);
  const [setupName, setSetupName] = useState('');
  const [setupGender, setSetupGender] = useState<UserGender>('Female');
  const [setupVerified, setSetupVerified] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const targetDashboard =
    selectedRole === 'driver' ? '/driver' : '/passenger';

  const openProfileSetupForAccount = (params: {
    accountKey: string;
    email?: string;
    phone?: string;
    fallbackName?: string;
  }) => {
    const saved = getSavedProfile(params.accountKey);
    const emailPrefix = params.email ? params.email.split('@')[0].trim() : '';

    setSetupAccountKey(params.accountKey);
    setSetupEmail(params.email);
    setSetupPhone(params.phone);
    setSetupName(saved?.fullName || params.fallbackName || emailPrefix || '');
    setSetupGender(saved?.gender ?? 'Female');
    setSetupVerified(saved?.verified ?? false);
    setShowProfileSetup(true);
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const {
      error: signInError,
      user: signedInUser,
      profile: signedInProfile,
    } = await signIn(identifier, password);
    setLoading(false);

    if (signInError) {
      setError(signInError);
      return;
    }

    const emailValue =
      signedInProfile?.email ||
      signedInUser?.email ||
      (identifier.includes('@') ? identifier.trim() : undefined);
    const accountKey =
      signedInUser?.id ||
      signedInProfile?.id ||
      emailValue ||
      identifier.trim();
    const metaName =
      typeof signedInUser?.user_metadata?.full_name === 'string'
        ? signedInUser.user_metadata.full_name
        : '';

    openProfileSetupForAccount({
      accountKey,
      email: emailValue,
      phone: signedInProfile?.phone || undefined,
      fallbackName: signedInProfile?.full_name || metaName || '',
    });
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
    const cleanedPhone = phone.replace(/\D/g, '');
    if (cleanedOtp === '1234') {
      setLoading(false);
      openProfileSetupForAccount({
        accountKey: `phone:${cleanedPhone}`,
        phone: cleanedPhone,
      });
      return;
    }

    try {
      const { data: verifyData, error: verifyError } =
        await supabase.auth.verifyOtp({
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
      const verifiedUser = verifyData.user;
      const metaName =
        typeof verifiedUser?.user_metadata?.full_name === 'string'
          ? verifiedUser.user_metadata.full_name
          : '';
      openProfileSetupForAccount({
        accountKey: verifiedUser?.id || `phone:${cleanedPhone}`,
        email: verifiedUser?.email || undefined,
        phone: cleanedPhone,
        fallbackName: metaName,
      });
    } catch {
      setError('Invalid OTP. Enter 1234 for the software demo.');
      setLoading(false);
    }
  };

  const handleCompleteProfileSetup = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const accountKey =
      setupAccountKey ||
      profile?.id ||
      (setupPhone ? `phone:${setupPhone.replace(/\D/g, '')}` : '') ||
      setupEmail ||
      `demo-${Date.now()}`;
    const emailPrefix = setupEmail ? setupEmail.split('@')[0].trim() : '';
    const finalName =
      setupName.trim() ||
      emailPrefix ||
      (selectedRole === 'driver' ? 'Demo Driver' : 'Demo Passenger');

    saveProfileForAccount(accountKey, {
      fullName: finalName,
      gender: setupGender,
      verified: setupVerified,
    });

    setDemoSession({
      id: accountKey,
      fullName: finalName,
      phone: setupPhone || undefined,
      email: setupEmail,
      role: selectedRole,
      gender: setupGender,
      verified: setupVerified,
    });

    navigate(targetDashboard);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-4 transition-colors">
      <div className="w-full max-w-md">
        {/* Top bar */}
        <div className="flex items-center justify-end gap-2 mb-4">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            title={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          {/* Interactive One-Time Verification Badge (Demo) */}
          {setupVerified ? (
            <button
              type="button"
              onClick={() => setSetupVerified(false)}
              title="One-time ID verified (click to toggle)"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors cursor-pointer"
            >
              <ShieldCheck size={14} className="text-emerald-600 dark:text-emerald-400" />
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                Verified ✓
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSetupVerified(true)}
              title="Click to verify ID for demo"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors cursor-pointer"
            >
              <ShieldAlert size={14} className="text-amber-600 dark:text-amber-400" />
              <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                Pending Verification
              </span>
            </button>
          )}
        </div>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl mb-3 shadow-md">
            <Car className="w-7 h-7" />
          </div>

          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">PlanUrRide</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Verified City Lifts &amp; Advance Outstation Seat Sharing
          </p>
        </div>

        {/* Card */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
          {showProfileSetup ? (
            <form onSubmit={handleCompleteProfileSetup} className="space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 size={20} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    One-Time Profile Setup
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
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
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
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
                          ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-700'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
                  Enables Women-Only Pool filtering when Female is selected.
                </p>
              </div>

              {/* Verification Status Toggle inside Setup */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                <div>
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    One-Time ID Verification
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Tap badge to toggle for demo
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSetupVerified(!setupVerified)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors ${
                    setupVerified
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300'
                      : 'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300'
                  }`}
                >
                  {setupVerified ? (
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
                className="w-full bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
              >
                Continue to PlanUrRide
              </Button>
            </form>
          ) : (
            <>
              {/* Auth Tabs */}
              <div
                role="tablist"
                aria-label="Login method"
                className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 mb-5"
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
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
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
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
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
                    <div className="rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 px-3.5 py-2.5">
                      <p className="text-xs sm:text-sm text-red-600 dark:text-red-300">{error}</p>
                    </div>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    loading={loading}
                    className="w-full bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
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
                    <div className="rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 px-3.5 py-2.5">
                      <p className="text-xs sm:text-sm text-red-600 dark:text-red-300">{error}</p>
                    </div>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    loading={loading}
                    className="w-full bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                  >
                    Send OTP
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>OTP sent to +91 {phone}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpSent(false);
                        setOtp('');
                        setError(null);
                      }}
                      className="text-blue-600 dark:text-blue-400 font-semibold hover:underline"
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
                    <div className="rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900 px-3.5 py-2 text-xs text-blue-700 dark:text-blue-300 font-medium">
                      {otpNote}
                    </div>
                  )}

                  {error && (
                    <div className="rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 px-3.5 py-2.5">
                      <p className="text-xs sm:text-sm text-red-600 dark:text-red-300">{error}</p>
                    </div>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    loading={loading}
                    className="w-full bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                  >
                    Verify &amp; Continue
                  </Button>
                </form>
              )}

              <p className="text-center text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-5">
                Don&apos;t have an account?{' '}
                <Link
                  to="/register"
                  className="text-blue-600 dark:text-blue-400 font-semibold hover:underline"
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
