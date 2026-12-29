import { FormEvent, useState } from 'react';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { DEFAULT_USER_TIMEZONE } from '../config/constants';
import { BrandMark } from '../components/BrandMark';

interface AuthScreenProps {
  submitting: boolean;
  error: string | null;
  onClearError: () => void;
  onLogin: (payload: { email: string; password: string }) => Promise<unknown>;
  onRegister: (payload: { name: string; email: string; password: string; timezone: string }) => Promise<unknown>;
  onContinueAsGuest: () => void;
  onSuccess: () => void;
}

export function AuthScreen({
  submitting,
  error,
  onClearError,
  onLogin,
  onRegister,
  onContinueAsGuest,
  onSuccess,
}: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [timezone, setTimezone] = useState(DEFAULT_USER_TIMEZONE);
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const activeError = localError || error;

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setLocalError(null);
    onClearError();
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLocalError(null);
    onClearError();

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setLocalError('Please enter your email address.');
      return;
    }

    if (mode === 'register') {
      if (name.trim().length < 2) {
        setLocalError('Please enter your name (at least 2 characters).');
        return;
      }
      if (password.length < 6) {
        setLocalError('Password must be at least 6 characters.');
        return;
      }
      try {
        await onRegister({
          name: name.trim(),
          email: trimmedEmail,
          password,
          timezone: timezone.trim() || DEFAULT_USER_TIMEZONE,
        });
        onSuccess();
      } catch {
        // Error surfaced via hook
      }
      return;
    }

    if (!password) {
      setLocalError('Please enter your password.');
      return;
    }

    try {
      await onLogin({ email: trimmedEmail, password });
      onSuccess();
    } catch {
      // Error surfaced via hook
    }
  };

  return (
    <div className="animate-janan-in min-h-[calc(100vh-8rem)] flex items-center justify-center py-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111620] p-6 sm:p-8">
        <div className="mb-6">
          <BrandMark />
          <h2 className="mt-5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {mode === 'login' ? 'Sign in to your account' : 'Create your account'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Keep your tasks, chats, and reminders separated under your own profile.
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/70 mb-6">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'login'
                ? 'bg-white dark:bg-[#0f131c] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'register'
                ? 'bg-white dark:bg-[#0f131c] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-name"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Full name
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Salman Khan"
                className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0b0e14] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0b0e14] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'login' ? 'Enter password' : 'Minimum 6 characters'}
                className="w-full h-10 pl-3.5 pr-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0b0e14] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-timezone"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Timezone
              </label>
              <input
                id="auth-timezone"
                type="text"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0b0e14] text-sm font-mono-num text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}

          {activeError && (
            <p
              role="alert"
              className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2.5"
            >
              {activeError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-10 inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-medium transition-colors"
          >
            <span>
              {submitting
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </span>
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => {
              onContinueAsGuest();
              onSuccess();
            }}
            className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
          >
            Continue as Guest
          </button>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 text-center leading-relaxed">
            Local accounts are hashed on the server for this session. Since cloud setup was skipped, accounts reset when the server restarts.
          </p>
        </div>
      </div>
    </div>
  );
}
