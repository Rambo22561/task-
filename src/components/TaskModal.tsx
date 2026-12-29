import { FormEvent, useEffect, useState } from 'react';
import { X, Plus } from 'lucide-react';
import {
  RecurringRule,
  RepeatType,
  Task,
  TaskCategory,
  TaskPriority,
  TaskStatus,
} from '../types';
import {
  REMINDER_PRESETS,
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '../config/constants';
import { TaskFormInput } from '../hooks/useTasks';
import { formatReminderOffset, getLocalDateString } from '../utils/dateUtils';

interface TaskModalProps {
  open: boolean;
  initialTask?: Task | null;
  initialRule?: RecurringRule | null;
  defaultDate?: string | null;
  defaultCategory?: TaskCategory;
  onClose: () => void;
  onSave: (input: TaskFormInput, existingTaskId?: string) => Promise<void>;
}

const REPEAT_OPTIONS: Array<{ id: RepeatType; label: string }> = [
  { id: 'none', label: 'Does not repeat' },
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'custom', label: 'Custom (every N days)' },
];

export function TaskModal({
  open,
  initialTask,
  initialRule,
  defaultDate,
  defaultCategory,
  onClose,
  onSave,
}: TaskModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [scheduledDate, setScheduledDate] = useState<string>(getLocalDateString());
  const [startTime, setStartTime] = useState('');
  const [deadline, setDeadline] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [category, setCategory] = useState<TaskCategory>('personal');
  const [status, setStatus] = useState<TaskStatus>('pending');
  const [reminders, setReminders] = useState<number[]>([30, 10]);
  const [customReminder, setCustomReminder] = useState('');
  const [repeatType, setRepeatType] = useState<RepeatType>('none');
  const [repeatInterval, setRepeatInterval] = useState(1);
  const [repeatEndDate, setRepeatEndDate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialTask) {
      setTitle(initialTask.title);
      setDescription(initialTask.description);
      setScheduledDate(initialTask.scheduledDate ?? '');
      setStartTime(initialTask.startTime ?? '');
      setDeadline(initialTask.deadline ? initialTask.deadline.slice(0, 16) : '');
      setDurationMinutes(initialTask.durationMinutes || 30);
      setPriority(initialTask.priority);
      setCategory(initialTask.category);
      setStatus(initialTask.status === 'overdue' ? 'pending' : initialTask.status);
      setReminders(initialTask.reminders ?? []);
      setRepeatType(initialRule?.repeatType ?? 'none');
      setRepeatInterval(initialRule?.repeatInterval ?? 1);
      setRepeatEndDate(initialRule?.endDate ?? '');
    } else {
      setTitle('');
      setDescription('');
      setScheduledDate(defaultDate !== undefined ? (defaultDate ?? '') : getLocalDateString());
      setStartTime('');
      setDeadline('');
      setDurationMinutes(30);
      setPriority('medium');
      setCategory(defaultCategory ?? 'personal');
      setStatus('pending');
      setReminders([30, 10]);
      setRepeatType('none');
      setRepeatInterval(1);
      setRepeatEndDate('');
    }
    setCustomReminder('');
  }, [open, initialTask, initialRule, defaultDate, defaultCategory]);

  if (!open) return null;

  const toggleReminder = (offset: number) => {
    setReminders((prev) =>
      prev.includes(offset) ? prev.filter((item) => item !== offset) : [...prev, offset].sort((a, b) => b - a),
    );
  };

  const addCustomReminder = () => {
    const mins = Number(customReminder);
    if (Number.isNaN(mins) || mins < 0 || mins > 10080) {
      setError('Custom reminder must be between 0 and 10,080 minutes.');
      return;
    }
    setError(null);
    if (!reminders.includes(Math.round(mins))) {
      setReminders((prev) => [...prev, Math.round(mins)].sort((a, b) => b - a));
    }
    setCustomReminder('');
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a task title.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onSave(
        {
          title: title.trim(),
          description: description.trim(),
          scheduledDate: scheduledDate || null,
          startTime: startTime || null,
          deadline: deadline ? new Date(deadline).toISOString() : null,
          durationMinutes: Number(durationMinutes) || 30,
          priority,
          category,
          status,
          reminders,
          repeatType,
          repeatInterval: Math.max(1, Number(repeatInterval) || 1),
          repeatEndDate: repeatEndDate || null,
        },
        initialTask?.id,
      );
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save task.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0b0e14] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500';
  const labelClass = 'block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
        className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111620] shadow-2xl overflow-hidden animate-janan-in"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <h2 id="task-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">
            {initialTask ? 'Edit Task' : 'New Task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-5">
          <div>
            <label htmlFor="task-title" className={labelClass}>
              Title
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Complete university assignment"
              className={inputClass}
              autoFocus
            />
          </div>

          <div>
            <label htmlFor="task-desc" className={labelClass}>
              Description (optional)
            </label>
            <textarea
              id="task-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add notes, links, or details..."
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0b0e14] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="task-date" className={labelClass}>
                Date
              </label>
              <input
                id="task-date"
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className={`${inputClass} font-mono-num`}
              />
            </div>
            <div>
              <label htmlFor="task-time" className={labelClass}>
                Start time
              </label>
              <input
                id="task-time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className={`${inputClass} font-mono-num`}
              />
            </div>
            <div>
              <label htmlFor="task-duration" className={labelClass}>
                Duration (min)
              </label>
              <input
                id="task-duration"
                type="number"
                min={5}
                max={1440}
                step={5}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className={`${inputClass} font-mono-num`}
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="task-deadline" className={labelClass}>
                Deadline (optional)
              </label>
              <input
                id="task-deadline"
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className={`${inputClass} font-mono-num`}
              />
            </div>
            <div>
              <label htmlFor="task-status" className={labelClass}>
                Status
              </label>
              <select
                id="task-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className={inputClass}
              >
                {TASK_STATUSES.filter((s) => s.id !== 'overdue').map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="task-priority" className={labelClass}>
                Priority
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className={inputClass}
              >
                {TASK_PRIORITIES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="task-category" className={labelClass}>
                Category
              </label>
              <select
                id="task-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as TaskCategory)}
                className={inputClass}
              >
                {TASK_CATEGORIES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Reminders */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <p className={labelClass}>Reminders</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {REMINDER_PRESETS.map((preset) => {
                const selected = reminders.includes(preset.offsetMinutes);
                return (
                  <button
                    key={preset.offsetMinutes}
                    type="button"
                    onClick={() => toggleReminder(preset.offsetMinutes)}
                    className={`h-9 px-3 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap truncate ${
                      selected
                        ? 'border-indigo-600 bg-indigo-600/10 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-500/15 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex items-center gap-2">
              <input
                type="number"
                min={0}
                max={10080}
                value={customReminder}
                onChange={(e) => setCustomReminder(e.target.value)}
                placeholder="Custom minutes before (e.g., 45)"
                className={`${inputClass} h-9 font-mono-num`}
              />
              <button
                type="button"
                onClick={addCustomReminder}
                className="h-9 px-3 inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </div>

            {reminders.length > 0 && (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Active alerts: {reminders.map((m) => formatReminderOffset(m)).join(' · ')}
              </p>
            )}
          </div>

          {/* Repeat Settings */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 grid sm:grid-cols-3 gap-4">
            <div className={repeatType === 'none' ? 'sm:col-span-3' : ''}>
              <label htmlFor="task-repeat" className={labelClass}>
                Repeat
              </label>
              <select
                id="task-repeat"
                value={repeatType}
                onChange={(e) => setRepeatType(e.target.value as RepeatType)}
                className={inputClass}
              >
                {REPEAT_OPTIONS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            {repeatType !== 'none' && (
              <>
                <div>
                  <label htmlFor="task-interval" className={labelClass}>
                    Interval
                  </label>
                  <input
                    id="task-interval"
                    type="number"
                    min={1}
                    max={365}
                    value={repeatInterval}
                    onChange={(e) => setRepeatInterval(Number(e.target.value))}
                    className={`${inputClass} font-mono-num`}
                  />
                </div>
                <div>
                  <label htmlFor="task-repeat-end" className={labelClass}>
                    End date (optional)
                  </label>
                  <input
                    id="task-repeat-end"
                    type="date"
                    value={repeatEndDate}
                    onChange={(e) => setRepeatEndDate(e.target.value)}
                    className={`${inputClass} font-mono-num`}
                  />
                </div>
              </>
            )}
          </div>

          {error && (
            <p
              role="alert"
              className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2"
            >
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 px-5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-medium transition-colors"
            >
              {saving ? 'Saving...' : initialTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
