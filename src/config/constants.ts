import { TaskCategory, TaskPriority, TaskStatus } from '../types';

export const APP_NAME = 'JANAN AI';

export const STORAGE_PREFIX = 'janan_ai_v1_';

export const STORAGE_KEYS = {
  users: `${STORAGE_PREFIX}users`,
  currentUserId: `${STORAGE_PREFIX}current_user_id`,
  tasks: `${STORAGE_PREFIX}tasks`,
  reminders: `${STORAGE_PREFIX}reminders`,
  recurringRules: `${STORAGE_PREFIX}recurring_rules`,
  chatMessages: `${STORAGE_PREFIX}chat_messages`,
} as const;

export const TASK_CATEGORIES: Array<{
  id: TaskCategory;
  label: string;
  color: string;
}> = [
  { id: 'personal', label: 'Personal', color: '#818cf8' },
  { id: 'education', label: 'Education', color: '#38bdf8' },
  { id: 'work', label: 'Work', color: '#a78bfa' },
  { id: 'business', label: 'Business', color: '#f59e0b' },
  { id: 'health', label: 'Health', color: '#34d399' },
  { id: 'shopping', label: 'Shopping', color: '#fb7185' },
  { id: 'family', label: 'Family', color: '#fbbf24' },
  { id: 'other', label: 'Other', color: '#94a3b8' },
];

export const TASK_PRIORITIES: Array<{
  id: TaskPriority;
  label: string;
  rank: number;
  color: string;
}> = [
  { id: 'urgent', label: 'Urgent', rank: 4, color: '#ef4444' },
  { id: 'high', label: 'High', rank: 3, color: '#f97316' },
  { id: 'medium', label: 'Medium', rank: 2, color: '#eab308' },
  { id: 'low', label: 'Low', rank: 1, color: '#22c55e' },
];

export const TASK_STATUSES: Array<{
  id: TaskStatus;
  label: string;
}> = [
  { id: 'pending', label: 'Pending' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'completed', label: 'Completed' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'cancelled', label: 'Cancelled' },
];

export const REMINDER_PRESETS: Array<{ offsetMinutes: number; label: string }> = [
  { offsetMinutes: 0, label: 'At task time' },
  { offsetMinutes: 5, label: '5 minutes before' },
  { offsetMinutes: 10, label: '10 minutes before' },
  { offsetMinutes: 15, label: '15 minutes before' },
  { offsetMinutes: 30, label: '30 minutes before' },
  { offsetMinutes: 60, label: '1 hour before' },
];

export const DEFAULT_USER_TIMEZONE = (() => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
})();
