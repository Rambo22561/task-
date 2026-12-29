import { BellRing, Check, Clock, X } from 'lucide-react';
import { ScheduledReminderItem } from '../hooks/useReminders';
import { formatReminderOffset } from '../utils/dateUtils';

interface ActiveAlertBannerProps {
  alert: ScheduledReminderItem | null;
  onDismiss: (id: string) => void;
  onSnooze: (id: string, minutes: number) => void;
  onComplete: (item: ScheduledReminderItem) => void;
}

export function ActiveAlertBanner({
  alert,
  onDismiss,
  onSnooze,
  onComplete,
}: ActiveAlertBannerProps) {
  if (!alert) return null;

  const isTest = !alert.taskId;

  return (
    <div
      role="alertdialog"
      aria-live="assertive"
      className="fixed top-20 right-4 sm:right-6 z-50 w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-indigo-500/40 bg-white dark:bg-[#111620] p-4 shadow-2xl animate-janan-in"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="h-9 w-9 shrink-0 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
            <BellRing className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
              {isTest
                ? 'Test Reminder'
                : alert.offsetMinutes === 0
                  ? 'Due now'
                  : `Starts ${formatReminderOffset(alert.offsetMinutes).replace(' before', ' from now')}`}
            </p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white truncate">
              {alert.taskTitle}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onDismiss(alert.id)}
          aria-label="Dismiss reminder"
          className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {!isTest && (
          <button
            type="button"
            onClick={() => onComplete(alert)}
            className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition-colors"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Mark done</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => onSnooze(alert.id, 10)}
          className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <Clock className="h-3.5 w-3.5" />
          <span>Snooze 10m</span>
        </button>
        <button
          type="button"
          onClick={() => onDismiss(alert.id)}
          className="h-8 px-3 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
