import { ChangeEvent, useRef, useState } from 'react';
import { Download, Moon, RotateCcw, Sun, Upload } from 'lucide-react';
import { LanguageCode, Task, ThemeMode } from '../types';
import { DEFAULT_USER_TIMEZONE, STORAGE_KEYS } from '../config/constants';
import { readStorage, writeStorage } from '../repositories/localStorageClient';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface SettingsScreenProps {
  userId: string;
  tasks: Task[];
  theme: ThemeMode;
  language: LanguageCode;
  voiceReplyEnabled: boolean;
  onChangeTheme: (theme: ThemeMode) => void;
  onChangeLanguage: (language: LanguageCode) => void;
  onToggleVoiceReply: () => void;
  onReloadTasks: () => Promise<void>;
  onReplaySplash: () => void;
  onReplayOnboarding: () => void;
}

const LANGUAGE_OPTIONS: Array<{ code: LanguageCode; label: string; note: string }> = [
  { code: 'en', label: 'English', note: 'Default assistant responses and labels' },
  { code: 'ur-rom', label: 'Roman Urdu', note: 'Conversational Urdu in Latin script' },
  { code: 'ur', label: 'Urdu', note: 'Right-to-left Urdu script understanding' },
];

export function SettingsScreen({
  userId,
  tasks,
  theme,
  language,
  voiceReplyEnabled,
  onChangeTheme,
  onChangeLanguage,
  onToggleVoiceReply,
  onReloadTasks,
  onReplaySplash,
  onReplayOnboarding,
}: SettingsScreenProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const handleExport = () => {
    const payload = {
      app: 'JANAN AI',
      exportedAt: new Date().toISOString(),
      tasks: tasks.map((t) => ({ ...t, userId })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `janan-ai-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setBackupError(null);
    setBackupNotice(`Exported ${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}.`);
  };

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBackupError(null);
    setBackupNotice(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { tasks?: Task[] };
      if (!Array.isArray(parsed.tasks)) {
        throw new Error('Invalid backup file format.');
      }
      const existing = readStorage<Task[]>(STORAGE_KEYS.tasks, []);
      const existingIds = new Set(existing.map((t) => `${t.userId}:${t.id}`));
      let added = 0;
      for (const item of parsed.tasks) {
        if (!item || typeof item.title !== 'string' || !item.id) continue;
        const normalized: Task = { ...item, userId };
        const key = `${userId}:${normalized.id}`;
        if (!existingIds.has(key)) {
          existing.push(normalized);
          existingIds.add(key);
          added += 1;
        }
      }
      writeStorage(STORAGE_KEYS.tasks, existing);
      await onReloadTasks();
      setBackupNotice(`Imported ${added} new ${added === 1 ? 'task' : 'tasks'}.`);
    } catch (err: unknown) {
      setBackupError(err instanceof Error ? err.message : 'Could not read backup file.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="animate-janan-in max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Settings
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Appearance, language, voice replies, backup & restore, and install options.
        </p>
      </div>

      {/* Appearance */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111620] p-6">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">Appearance</h3>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onChangeTheme('dark')}
            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-sm font-medium transition-colors ${
              theme === 'dark'
                ? 'border-indigo-600 bg-indigo-600/10 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-500/15 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
            }`}
          >
            <Moon className="h-4 w-4" />
            <span>Dark Mode</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeTheme('light')}
            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-sm font-medium transition-colors ${
              theme === 'light'
                ? 'border-indigo-600 bg-indigo-600/10 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-500/15 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
            }`}
          >
            <Sun className="h-4 w-4" />
            <span>Light Mode</span>
          </button>
        </div>
      </section>

      {/* Language & Voice */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111620] p-6 space-y-5">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Assistant language
          </h3>
          <div className="mt-3 divide-y divide-slate-200 dark:divide-slate-800/80 border border-slate-200 dark:border-slate-800/80 rounded-xl overflow-hidden">
            {LANGUAGE_OPTIONS.map((option) => {
              const active = language === option.code;
              return (
                <button
                  key={option.code}
                  type="button"
                  onClick={() => onChangeLanguage(option.code)}
                  className={`w-full flex items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors ${
                    active
                      ? 'bg-indigo-600/8 dark:bg-indigo-500/12'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      {option.label}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{option.note}</p>
                  </div>
                  <span
                    className={`text-xs font-medium whitespace-nowrap ${
                      active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {active ? 'Selected' : 'Select'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <label className="pt-4 border-t border-slate-200 dark:border-slate-800/80 flex items-start justify-between gap-4 cursor-pointer">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-white">
              Spoken AI responses
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Automatically read AI assistant replies aloud when supported.
            </p>
          </div>
          <input
            type="checkbox"
            checked={voiceReplyEnabled}
            onChange={onToggleVoiceReply}
            className="mt-1 h-4 w-4 accent-indigo-600"
          />
        </label>
      </section>

      {/* Data Backup */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111620] p-6 space-y-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Data backup & restore
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Export your tasks as a JSON file or restore tasks from a previous backup.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="h-9 px-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export JSON Backup</span>
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="h-9 px-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import Backup</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            onChange={handleImport}
            className="hidden"
          />
        </div>

        {backupNotice && (
          <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
            {backupNotice}
          </p>
        )}
        {backupError && (
          <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
            {backupError}
          </p>
        )}
      </section>

      {/* Timezone, Install & Startup */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111620] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800/80">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">Timezone</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Relative dates and reminders resolve in this timezone.
            </p>
          </div>
          <span className="text-sm font-medium font-mono-num text-slate-900 dark:text-white">
            {DEFAULT_USER_TIMEZONE}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={install}
              className="h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium whitespace-nowrap"
            >
              Install App
            </button>
          )}
          {!isInstalled && !isInstallable && isIOS && (
            <button
              type="button"
              onClick={() => setShowIOSGuide((prev) => !prev)}
              className="h-9 px-4 rounded-lg border border-indigo-500/40 text-indigo-600 dark:text-indigo-400 text-xs font-medium whitespace-nowrap"
            >
              How to install on iOS
            </button>
          )}
          <button
            type="button"
            onClick={onReplaySplash}
            className="h-9 px-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Preview Splash</span>
          </button>
          <button
            type="button"
            onClick={onReplayOnboarding}
            className="h-9 px-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Replay Onboarding</span>
          </button>
        </div>

        {showIOSGuide && (
          <p className="text-xs text-slate-600 dark:text-slate-300 pt-1">
            In Safari, tap Share and choose <strong>Add to Home Screen</strong> to install JANAN AI.
          </p>
        )}
      </section>
    </div>
  );
}
