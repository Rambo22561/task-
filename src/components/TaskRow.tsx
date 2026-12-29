import { useState } from 'react';
import { Check, Copy, Pencil, Trash2 } from 'lucide-react';
import { RecurringRule, Task } from '../types';
import { TASK_CATEGORIES, TASK_PRIORITIES, TASK_STATUSES } from '../config/constants';
import { formatShortDate, formatTime12h } from '../utils/dateUtils';

interface TaskRowProps {
  task: Task;
  rule?: RecurringRule | null;
  onToggleComplete: (taskId: string) => void;
  onEdit: (task: Task) => void;
  onDuplicate: (taskId: string) => void;
  onDelete: (taskId: string) => void;
}

const CATEGORY_LABEL = Object.fromEntries(TASK_CATEGORIES.map((c) => [c.id, c.label]));
const PRIORITY_LABEL = Object.fromEntries(TASK_PRIORITIES.map((p) => [p.id, p.label]));
const STATUS_LABEL = Object.fromEntries(TASK_STATUSES.map((s) => [s.id, s.label]));

const PRIORITY_TEXT_CLASS: Record<Task['priority'], string> = {
  urgent: 'text-rose-600 dark:text-rose-400',
  high: 'text-orange-600 dark:text-orange-400',
  medium: 'text-amber-600 dark:text-amber-400',
  low: 'text-emerald-600 dark:text-emerald-400',
};

export function TaskRow({
  task,
  rule,
  onToggleComplete,
  onEdit,
  onDuplicate,
  onDelete,
}: TaskRowProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const completed = task.status === 'completed';
  const overdue = task.status === 'overdue';

  const dateLabel = formatShortDate(task.scheduledDate);
  const timeLabel = formatTime12h(task.startTime);

  return (
    <div className="flex items-start justify-between gap-4 px-4 sm:px-5 py-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/35 transition-colors">
      <div className="flex items-start gap-3.5 min-w-0 flex-1">
        <button
          type="button"
          onClick={() => onToggleComplete(task.id)}
          aria-label={completed ? `Mark "${task.title}" incomplete` : `Mark "${task.title}" complete`}
          className={`mt-0.5 h-5 w-5 shrink-0 rounded-md border flex items-center justify-center transition-colors ${
            completed
              ? 'bg-emerald-600 border-emerald-600 text-white'
              : 'border-slate-300 dark:border-slate-600 hover:border-indigo-500'
          }`}
        >
          {completed && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => onEdit(task)}
              className={`text-sm font-semibold text-left hover:underline ${
                completed
                  ? 'line-through text-slate-400 dark:text-slate-500'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {task.title}
            </button>
          </div>

          {task.description && (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
              {task.description}
            </p>
          )}

          {/* Clean unboxed inline metadata */}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono-num">
              {dateLabel}
              {timeLabel ? ` at ${timeLabel}` : ''}
            </span>
            <span aria-hidden="true">·</span>
            <span>{CATEGORY_LABEL[task.category] ?? task.category}</span>
            <span aria-hidden="true">·</span>
            <span className={`font-medium ${PRIORITY_TEXT_CLASS[task.priority]}`}>
              {PRIORITY_LABEL[task.priority]} priority
            </span>
            {overdue && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-rose-600 dark:text-rose-400">Overdue</span>
              </>
            )}
            {!overdue && task.status !== 'pending' && (
              <>
                <span aria-hidden="true">·</span>
                <span>{STATUS_LABEL[task.status]}</span>
              </>
            )}
            {rule && rule.repeatType !== 'none' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="capitalize">Repeats {rule.repeatType}</span>
              </>
            )}
            {task.reminders.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">
                  {task.reminders.length} {task.reminders.length === 1 ? 'reminder' : 'reminders'}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 shrink-0">
        {confirmDelete ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onDelete(task.id)}
              className="px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium whitespace-nowrap"
            >
              Delete
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap"
            >
              Cancel
            </button>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onEdit(task)}
              aria-label={`Edit "${task.title}"`}
              title="Edit task"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-slate-800 transition-colors"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDuplicate(task.id)}
              aria-label={`Duplicate "${task.title}"`}
              title="Duplicate task"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-slate-800 transition-colors"
            >
              <Copy className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label={`Delete "${task.title}"`}
              title="Delete task"
              className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
