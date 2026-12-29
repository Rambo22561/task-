import { FormEvent, useEffect, useState } from 'react';
import { LogIn, LogOut, Save } from 'lucide-react';
import { AuthUserDTO } from '../repositories/authClient';
import { DEFAULT_USER_TIMEZONE } from '../config/constants';
import { ScreenId } from '../types/navigation';

interface ProfileScreenProps {
  user: AuthUserDTO | null;
  isAuthenticated: boolean;
  submitting: boolean;
  error: string | null;
  onUpdateProfile: (payload: { name: string; timezone: string }) => Promise<unknown>;
  onLogout: () => Promise<void>;
  onNavigate: (screen: ScreenId) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'G';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ProfileScreen({
  user,
  isAuthenticated,
  submitting,
  error,
  onUpdateProfile,
  onLogout,
  onNavigate,
}: ProfileScreenProps) {
  const [name, setName] = useState(user?.name ?? '');
  const [timezone, setTimezone] = useState(user?.timezone ?? DEFAULT_USER_TIMEZONE);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setName(user?.name ?? '');
    setTimezone(user?.timezone ?? DEFAULT_USER_TIMEZONE);
  }, [user]);

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSavedNotice(false);
    try {
      await onUpdateProfile({ name: name.trim(), timezone: timezone.trim() || DEFAULT_USER_TIMEZONE });
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 3000);
    } catch {
      // Handled via hook error
    }
  };

  if (!isAuthenticated || !user) {
    return (
      <div className="animate-janan-in max-w-2xl space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Profile
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            You are currently using the Guest workspace on this device.
          </p>
        </div>

        <section className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111620] p-6 sm:p-8">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center text-lg font-bold">
              G
            </div>
            <div>
              <p className="text-base font-semibold text-slate-900 dark:text-white">
                Guest Workspace
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Timezone: <span className="font-mono-num">{DEFAULT_USER_TIMEZONE}</span>
              </p>
            </div>
          </div>

          <p className="mt-5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Create an account or sign in to separate your tasks, chat history, and reminders under your own personal profile.
          </p>

          <div className="mt-6">
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors whitespace-nowrap"
            >
              <LogIn className="h-4 w-4" />
              <span>Sign In or Create Account</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="animate-janan-in max-w-2xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Profile
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage your display name, timezone, and active session.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111620] p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800/80">
          <div className="flex items-center gap-4 min-w-0">
            <div className="h-14 w-14 shrink-0 rounded-full bg-indigo-600 text-white flex items-center justify-center text-lg font-bold">
              {getInitials(user.name)}
            </div>
            <div className="min-w-0">
              <p className="text-base font-semibold text-slate-900 dark:text-white truncate">
                {user.name}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400 truncate">
                {user.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={async () => {
              await onLogout();
              onNavigate('dashboard');
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="profile-name"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Display name
            </label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0b0e14] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label
              htmlFor="profile-timezone"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Timezone
            </label>
            <input
              id="profile-timezone"
              type="text"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0b0e14] text-sm font-mono-num text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2.5"
            >
              {error}
            </p>
          )}

          {savedNotice && (
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              Profile updated.
            </p>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-medium transition-colors whitespace-nowrap"
            >
              <Save className="h-4 w-4" />
              <span>{submitting ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
