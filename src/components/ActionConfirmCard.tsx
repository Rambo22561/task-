import { AlertTriangle, Check, Trash2, X } from 'lucide-react';
import { ChatMessage, Task } from '../types';
import {
  checkDraftConflict,
  findPotentialDuplicate,
} from '../services/organization/taskOrganizer';
import { formatReminderOffset, formatShortDate, formatTime12h } from '../utils/dateUtils';

interface ActionConfirmCardProps {
  message: ChatMessage;
  existingTasks: Task[];
  onApprove: (messageId: string) => void;
  onCancel: (messageId: string) => void;
}

export function ActionConfirmCard({
  message,
  existingTasks,
  onApprove,
  onCancel,
}: ActionConfirmCardProps) {
  const payload = message.extractedPayload;
  if (!payload) return null;

  const targetTask = payload.targetTaskId
    ? existingTasks.find((t) => t.id === payload.targetTaskId)
    : null;

  if (message.actionStatus === 'applied') {
    return (
      <div className="mt-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-2">
        <Check className="h-3.5 w-3.5 shrink-0" />
        <span>
          {payload.intent === 'delete_task'
            ? 'Task removed.'
            : payload.intent === 'update_task'
              ? 'Task updated in your schedule.'
              : `${payload.tasks.length} ${payload.tasks.length === 1 ? 'task' : 'tasks'} added to your schedule.`}
        </span>
      </div>
    );
  }

  if (message.actionStatus === 'cancelled') {
    return (
      <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
        Action cancelled — no changes were made.
      </p>
    );
  }

  if (message.actionStatus !== 'awaiting_confirmation') return null;

  const isDelete = payload.intent === 'delete_task';
  const isUpdate = payload.intent === 'update_task';

  return (
    <div className="mt-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f131c] overflow-hidden">
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-slate-900 dark:text-white">
          {isDelete
            ? 'Confirm task deletion'
            : isUpdate
              ? 'Confirm task update'
              : `Ready to schedule ${payload.tasks.length} ${payload.tasks.length === 1 ? 'task' : 'tasks'}`}
        </p>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
        {isDelete ? (
          <div className="px-4 py-3 text-sm text-slate-700 dark:text-slate-200">
            Delete{' '}
            <span className="font-semibold text-slate-900 dark:text-white">
              {targetTask ? targetTask.title : 'this task'}
            </span>
            ?
          </div>
        ) : (
          payload.tasks.map((draft, idx) => {
            const duplicate = !isUpdate ? findPotentialDuplicate(draft, existingTasks) : null;
            const conflict = checkDraftConflict(draft, existingTasks);
            return (
              <div key={`${draft.title}_${idx}`} className="px-4 py-3 space-y-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {idx + 1}. {draft.title}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                  {draft.date ? formatShortDate(draft.date) : 'No date'}
                  {draft.time ? ` at ${formatTime12h(draft.time)}` : ''}{' '}
                  <span aria-hidden="true">·</span>{' '}
                  <span className="capitalize">{draft.priority} priority</span>{' '}
                  <span aria-hidden="true">·</span>{' '}
                  <span className="capitalize">{draft.category}</span>
                  {draft.reminders.length > 0 && (
                    <>
                      {' '}
                      <span aria-hidden="true">·</span>{' '}
                      {draft.reminders.map((m) => formatReminderOffset(m)).join(', ')}
                    </>
                  )}
                </p>
                {(duplicate || (conflict && (!targetTask || conflict.id !== targetTask.id))) && (
                  <p className="pt-1 inline-flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {duplicate
                        ? `Possible duplicate of "${duplicate.title}"`
                        : `Time overlap with "${conflict?.title}"`}
                    </span>
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>

      <div className="px-4 py-3 bg-slate-50 dark:bg-[#0b0e14] border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => onCancel(message.id)}
          className="h-8 px-3 inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 transition-colors"
        >
          <X className="h-3.5 w-3.5" />
          <span>Cancel</span>
        </button>
        <button
          type="button"
          onClick={() => onApprove(message.id)}
          className={`h-8 px-3.5 inline-flex items-center gap-1.5 rounded-lg text-white text-xs font-medium transition-colors ${
            isDelete ? 'bg-rose-600 hover:bg-rose-500' : 'bg-indigo-600 hover:bg-indigo-500'
          }`}
        >
          {isDelete ? <Trash2 className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
          <span>{isDelete ? 'Confirm Delete' : isUpdate ? 'Apply Update' : 'Approve & Save'}</span>
        </button>
      </div>
    </div>
  );
}
