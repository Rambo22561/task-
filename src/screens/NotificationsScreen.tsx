import { Bell, Check, Clock, Play, Volume2, X } from 'lucide-react';
import { ScheduledReminderItem } from '../hooks/useReminders';
import {
  playReminderSound,
  REMINDER_SOUNDS,
  ReminderSettings,
  ReminderSoundId,
} from '../services/reminders/reminderService';
import { formatReminderOffset } from '../utils/dateUtils';

interface NotificationsScreenProps {
  settings: ReminderSettings;
  permission: NotificationPermission | 'unsupported';
  reminders: ScheduledReminderItem[];
  onUpdateSettings: (patch: Partial<ReminderSettings>) => void;
  onRequestPermission: () => void;
  onSendTestAlert: () => void;
  onSnooze: (id: string, minutes: number) => void;
  onDismiss: (id: string) => void;
  onComplete: (item: ScheduledReminderItem) => void;
}

function formatTriggerTime(ms: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toLocaleString();
  }
}

export function NotificationsScreen({
  settings,
  permission,
  reminders,
  onUpdateSettings,
  onRequestPermission,
  onSendTestAlert,
  onSnooze,
  onDismiss,
  onComplete,
}: NotificationsScreenProps) {
  return (
    <div className="animate-janan-in max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Reminders & Alerts
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage notification permissions, alert sounds, vibration, snooze, and upcoming scheduled reminders.
          </p>
        </div>

        <button
          type="button"
          onClick={onSendTestAlert}
          className="h-10 px-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <Volume2 className="h-4 w-4" />
          <span>Test Alert</span>
        </button>
      </div>

      {/* Browser Permission */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111620] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Browser notifications
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {permission === 'granted'
              ? 'Enabled — alerts appear while the app is open or running in a background tab.'
              : permission === 'denied'
                ? 'Blocked in browser settings. In-app sound and banner alerts still work.'
                : permission === 'unsupported'
                  ? 'Not supported on this browser. In-app alerts remain active.'
                  : 'Enable notifications so JANAN AI can alert you outside the active tab.'}
          </p>
        </div>
        {permission === 'default' && (
          <button
            type="button"
            onClick={onRequestPermission}
            className="h-9 px-4 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium whitespace-nowrap shrink-0"
          >
            Enable Notifications
          </button>
        )}
      </section>

      {/* Sound & Behavior */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111620] p-6 space-y-6">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Notification sound
          </h3>
          <div className="mt-3 grid sm:grid-cols-2 gap-3">
            {REMINDER_SOUNDS.map((sound) => {
              const selected = settings.sound === sound.id;
              return (
                <div
                  key={sound.id}
                  className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-colors ${
                    selected
                      ? 'border-indigo-600 bg-indigo-600/8 dark:border-indigo-500 dark:bg-indigo-500/12'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ sound: sound.id as ReminderSoundId })}
                    className="text-left min-w-0 flex-1"
                  >
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {sound.label}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {sound.description}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => playReminderSound(sound.id)}
                    aria-label={`Preview ${sound.label}`}
                    className="h-8 w-8 shrink-0 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Play className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 grid sm:grid-cols-2 gap-4">
          <label className="flex items-start justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">Vibration</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Vibrate on supported mobile devices when an alert triggers.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.vibrationEnabled}
              onChange={(e) => onUpdateSettings({ vibrationEnabled: e.target.checked })}
              className="mt-1 h-4 w-4 accent-indigo-600"
            />
          </label>

          <label className="flex items-start justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Repeat if ignored
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Re-play the alert every minute until snoozed, dismissed, or completed.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.repeatIfIgnored}
              onChange={(e) => onUpdateSettings({ repeatIfIgnored: e.target.checked })}
              className="mt-1 h-4 w-4 accent-indigo-600"
            />
          </label>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Web browser note: alerts fire reliably while JANAN AI is open or in a background tab. OS-level alarms when a phone is fully closed require a native mobile build (such as Flutter or Capacitor).
        </p>
      </section>

      {/* Scheduled Queue */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111620] overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Scheduled alerts
          </h3>
          <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
            {reminders.length} queued
          </span>
        </div>

        {reminders.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-12 px-6">
            <div className="h-12 w-12 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center">
              <Bell className="h-6 w-6" />
            </div>
            <p className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">
              No scheduled alerts
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-sm">
              Add a date, start time, and reminder offset to any task to populate this queue.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
            {reminders.map((item) => (
              <div
                key={item.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {item.taskTitle}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                    {formatTriggerTime(item.triggerAtMs)} <span aria-hidden="true">·</span>{' '}
                    {formatReminderOffset(item.offsetMinutes)} <span aria-hidden="true">·</span>{' '}
                    <span className="capitalize">{item.category}</span>
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onComplete(item)}
                    className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg bg-emerald-600/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600/20 text-xs font-medium"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Done</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSnooze(item.id, 10)}
                    className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    <span>+10m</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDismiss(item.id)}
                    aria-label={`Dismiss reminder for ${item.taskTitle}`}
                    className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-500/10"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
