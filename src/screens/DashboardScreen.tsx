import { ArrowRight, Bell, CalendarDays, Check, MessageSquare, Mic, Plus } from 'lucide-react';
import { ScreenId } from '../types/navigation';
import { Task } from '../types';
import { DEFAULT_USER_TIMEZONE } from '../config/constants';
import { formatReminderOffset, formatShortDate, formatTime12h } from '../utils/dateUtils';

interface DashboardScreenProps {
  onNavigate: (screen: ScreenId) => void;
  userName?: string | null;
  timezone?: string;
  todayTasks: Task[];
  overdueCount: number;
  pendingToday: number;
  completedToday: number;
  dailyProgress: number;
  allTasks: Task[];
  onAddTask: () => void;
  onToggleComplete: (taskId: string) => void;
  onEditTask: (task: Task) => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatToday(): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date());
  } catch {
    return new Date().toDateString();
  }
}

export function DashboardScreen({
  onNavigate,
  userName,
  timezone,
  todayTasks,
  overdueCount,
  pendingToday,
  completedToday,
  dailyProgress,
  allTasks,
  onAddTask,
  onToggleComplete,
  onEditTask,
}: DashboardScreenProps) {
  const greeting = getGreeting();
  const formattedDate = formatToday();
  const firstName = userName?.trim().split(/\s+/)[0] || '';
  const displayTimezone = timezone || DEFAULT_USER_TIMEZONE;

  const upcomingReminders = allTasks
    .filter((t) => t.status !== 'completed' && t.status !== 'cancelled' && t.scheduledDate && t.reminders.length > 0)
    .slice(0, 5);

  const metrics = [
    {
      label: "Today's tasks",
      value: todayTasks.length,
      note: 'Scheduled for today',
      accent: 'text-slate-900 dark:text-white',
    },
    {
      label: 'Completed',
      value: completedToday,
      note: 'Marked done today',
      accent: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'Pending',
      value: pendingToday,
      note: 'Remaining today',
      accent: 'text-amber-600 dark:text-amber-400',
    },
    {
      label: 'Overdue',
      value: overdueCount,
      note: 'Past deadline',
      accent: 'text-rose-600 dark:text-rose-400',
    },
  ];

  return (
    <div className="animate-janan-in space-y-8">
      {/* Header Row */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {formattedDate} <span aria-hidden="true">·</span> {displayTimezone}
          </p>
          <h2 className="mt-1.5 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
            {firstName ? `${greeting}, ${firstName}` : greeting}
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-xl">
            Manage your schedule manually, chat naturally, or record voice notes to stay ahead of your day.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('ai_chat')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors whitespace-nowrap"
          >
            <MessageSquare className="h-4 w-4" />
            <span>Ask Assistant</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('voice')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111620] hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200 text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Mic className="h-4 w-4" />
            <span>Voice Input</span>
          </button>
        </div>
      </section>

      {/* Summary Strip */}
      <section
        aria-label="Daily task summary"
        className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800/80 rounded-2xl bg-white dark:bg-[#111620] divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800/80 overflow-hidden"
      >
        {metrics.map((item) => (
          <div key={item.label} className="p-5 sm:p-6">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{item.label}</p>
            <p className={`mt-2 text-3xl font-bold font-mono-num ${item.accent}`}>{item.value}</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.note}</p>
          </div>
        ))}
      </section>

      {/* Daily Progress */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111620] p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Daily progress
            </h3>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400 font-mono-num">
              {completedToday} of {todayTasks.length} scheduled tasks completed today
            </p>
          </div>
          <span className="text-2xl font-bold font-mono-num text-slate-900 dark:text-white">
            {dailyProgress}%
          </span>
        </div>
        <div className="mt-4 h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${dailyProgress}%` }}
          />
        </div>
      </section>

      {/* Two-Column Schedule & Reminders */}
      <section className="grid lg:grid-cols-3 gap-6 items-stretch">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111620] p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800/80">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Today’s schedule
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('today')}
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {todayTasks.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-12 px-4">
              <div className="h-12 w-12 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 flex items-center justify-center">
                <CalendarDays className="h-6 w-6" />
              </div>
              <p className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">
                No tasks scheduled for today
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-sm">
                Add a task manually to start building today’s chronological schedule.
              </p>
              <button
                type="button"
                onClick={onAddTask}
                className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>Add Task</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
              {todayTasks.slice(0, 8).map((task) => {
                const done = task.status === 'completed';
                return (
                  <div key={task.id} className="flex items-center justify-between gap-4 py-3.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => onToggleComplete(task.id)}
                        aria-label={done ? `Mark "${task.title}" pending` : `Complete "${task.title}"`}
                        className={`h-5 w-5 shrink-0 rounded-md border flex items-center justify-center transition-colors ${
                          done
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-slate-300 dark:border-slate-600 hover:border-indigo-500'
                        }`}
                      >
                        {done && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
                      </button>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onEditTask(task)}
                          className={`text-sm font-medium text-left truncate block hover:underline ${
                            done
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {task.title}
                        </button>
                        <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                          {task.category} <span aria-hidden="true">·</span> {task.priority} priority
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400 shrink-0 whitespace-nowrap">
                      {task.startTime ? formatTime12h(task.startTime) : 'Anytime'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111620] p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800/80">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Upcoming reminders
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
            >
              <span>Manage</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {upcomingReminders.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-12 px-4">
              <div className="h-12 w-12 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 flex items-center justify-center">
                <Bell className="h-6 w-6" />
              </div>
              <p className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">
                No reminders queued
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Add reminder offsets to a task to preview them here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
              {upcomingReminders.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => onEditTask(task)}
                  className="w-full text-left py-3.5 hover:opacity-80 transition-opacity"
                >
                  <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                    {task.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                    {formatShortDate(task.scheduledDate)}
                    {task.startTime ? ` ${formatTime12h(task.startTime)}` : ''}{' '}
                    <span aria-hidden="true">·</span>{' '}
                    {task.reminders.map((m) => formatReminderOffset(m)).join(', ')}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
