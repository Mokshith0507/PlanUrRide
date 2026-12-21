import { useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Mail,
  Lock,
  User,
  Phone,
  Car,
  Sparkles,
  Eye,
  EyeOff,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export function Register() {
  const { signUp } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const generatePassword = () => {
    const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lower = 'abcdefghijkmnopqrstuvwxyz';
    const numbers = '23456789';
    const symbols = '@#$%&*!';

    const randomChar = (chars: string) =>
      chars[Math.floor(Math.random() * chars.length)];

    const generated =
      randomChar(upper) +
      randomChar(lower) +
      randomChar(lower) +
      randomChar(numbers) +
      randomChar(numbers) +
      randomChar(symbols) +
      randomChar(upper) +
      randomChar(lower) +
      randomChar(numbers) +
      randomChar(symbols) +
      randomChar(lower) +
      randomChar(numbers);

    setPassword(generated);
    setConfirmPassword(generated);
    setShowPassword(true);
    setShowConfirmPassword(true);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (!/^\d{10}$/.test(phone)) {
      setError('Phone number must be exactly 10 digits');
      return;
    }

    setLoading(true);

    const { error } = await signUp(
      email,
      password,
      fullName,
      phone,
    );

    setLoading(false);

    if (error) {
      setError(error);
    } else {
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-4 transition-colors">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-end mb-4">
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
        </div>

        {/* Header */}
        <div className="text-center mb-6">

          <div className="inline-flex items-center justify-center w-14 h-14 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl mb-3 shadow-md">
            <Car className="w-7 h-7" />
          </div>

          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            PlanUrRide
          </h1>

          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Verified City Lifts &amp; Advance Outstation Seat Sharing
          </p>

        </div>

        {/* Registration Card */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-6">

          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
            Create your account
          </h2>

          <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
            Get started with PlanUrRide — switch between Passenger &amp; Driver anytime
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">

            {/* Full Name */}
            <Input
              label="Full Name"
              type="text"
              placeholder="Rahul Sharma"
              icon={<User size={18} />}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              autoComplete="name"
            />

            {/* Email */}
            <Input
              label="Email"
              type="email"
              placeholder="you@example.com"
              icon={<Mail size={18} />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />

            {/* Phone */}
            <Input
              label="Phone Number"
              type="tel"
              placeholder="9876543210"
              icon={<Phone size={18} />}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              maxLength={10}
              autoComplete="tel"
            />

            {/* Password */}
            <div>
              <div className="relative">

                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Choose a password"
                  icon={<Lock size={18} />}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((value) => !value)
                  }
                  className="absolute right-3 bottom-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label={
                    showPassword
                      ? 'Hide password'
                      : 'Show password'
                  }
                >
                  {showPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>

              </div>

              <button
                type="button"
                onClick={generatePassword}
                className="flex items-center gap-1.5 mt-2 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
              >
                <Sparkles size={15} />
                Suggest a strong password
              </button>

              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                We&apos;ll create an easy-to-copy password for you.
              </p>

            </div>

            {/* Confirm Password */}
            <div className="relative">

              <Input
                label="Confirm Password"
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="Enter the same password"
                icon={<Lock size={18} />}
                value={confirmPassword}
                onChange={(e) =>
                  setConfirmPassword(e.target.value)
                }
                required
                autoComplete="new-password"
              />

              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword((value) => !value)
                }
                className="absolute right-3 bottom-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label={
                  showConfirmPassword
                    ? 'Hide confirm password'
                    : 'Show confirm password'
                }
              >
                {showConfirmPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>

            </div>

            {/* Error */}
            {error && (
              <div className="rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 px-3.5 py-2.5">
                <p className="text-xs sm:text-sm text-red-600 dark:text-red-300">
                  {error}
                </p>
              </div>
            )}

            {/* Create Account */}
            <Button
              type="submit"
              size="lg"
              loading={loading}
              className="w-full bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 border-0"
            >
              Create Account
            </Button>

          </form>

          {/* Sign In */}
          <p className="text-center text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-5">
            Already have an account?{' '}
            <Link
              to="/login"
              className="text-blue-600 dark:text-blue-400 font-semibold hover:underline"
            >
              Sign in
            </Link>
          </p>

        </div>
      </div>
    </div>
  );
}