import { DragEvent, useMemo, useState } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Task } from '../types';
import {
  detectScheduleConflicts,
  findFreeTimeSlots,
  formatSlotLabel,
} from '../services/organization/taskOrganizer';
import { addDays, formatShortDate, formatTime12h, getLocalDateString } from '../utils/dateUtils';

interface CalendarScreenProps {
  tasks: Task[];
  onAddTask: (defaultDate?: string) => void;
  onEditTask: (task: Task) => void;
  onReschedule: (taskId: string, nextDate: string | null, nextTime: string | null) => void;
}

type CalendarView = 'day' | 'week' | 'month';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_HOURS = Array.from({ length: 15 }, (_, i) => i + 7); // 7 AM - 9 PM

function startOfWeek(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() - dt.getDay());
  return getLocalDateString(dt);
}

function getMonthGrid(anchorDate: string): string[] {
  const [y, m] = anchorDate.split('-').map(Number);
  const first = new Date(y, (m || 1) - 1, 1);
  const start = new Date(first);
  start.setDate(first.getDate() - first.getDay());
  return Array.from({ length: 42 }, (_, idx) => {
    const dt = new Date(start);
    dt.setDate(start.getDate() + idx);
    return getLocalDateString(dt);
  });
}

export function CalendarScreen({
  tasks,
  onAddTask,
  onEditTask,
  onReschedule,
}: CalendarScreenProps) {
  const todayStr = getLocalDateString();
  const [view, setView] = useState<CalendarView>('month');
  const [anchorDate, setAnchorDate] = useState(todayStr);
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);

  const conflicts = useMemo(() => detectScheduleConflicts(tasks), [tasks]);
  const freeSlots = useMemo(() => findFreeTimeSlots(tasks, anchorDate), [tasks, anchorDate]);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const task of tasks) {
      if (!task.scheduledDate || task.status === 'cancelled') continue;
      const list = map.get(task.scheduledDate) ?? [];
      list.push(task);
      map.set(task.scheduledDate, list);
    }
    return map;
  }, [tasks]);

  const upcomingDeadlines = useMemo(
    () =>
      tasks
        .filter((t) => t.deadline && t.status !== 'completed' && t.status !== 'cancelled')
        .sort((a, b) => (a.deadline ?? '').localeCompare(b.deadline ?? ''))
        .slice(0, 5),
    [tasks],
  );

  const shiftAnchor = (dir: -1 | 1) => {
    if (view === 'day') {
      setAnchorDate((prev) => addDays(prev, dir));
    } else if (view === 'week') {
      setAnchorDate((prev) => addDays(prev, dir * 7));
    } else {
      const [y, m] = anchorDate.split('-').map(Number);
      const dt = new Date(y, (m || 1) - 1 + dir, 1);
      setAnchorDate(getLocalDateString(dt));
    }
  };

  const monthHeading = useMemo(() => {
    const [y, m, d] = anchorDate.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    return new Intl.DateTimeFormat(undefined, {
      month: 'long',
      year: 'numeric',
      ...(view === 'day' ? { day: 'numeric', weekday: 'long' } : {}),
    }).format(dt);
  }, [anchorDate, view]);

  const handleDragStart = (e: DragEvent, taskId: string) => {
    setDragTaskId(taskId);
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDropOnDate = (e: DragEvent, dateStr: string, timeStr?: string) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || dragTaskId;
    setDropTarget(null);
    setDragTaskId(null);
    if (!id) return;
    const target = tasks.find((t) => t.id === id);
    if (!target) return;
    onReschedule(id, dateStr, timeStr ?? target.startTime);
  };

  const weekStart = startOfWeek(anchorDate);
  const weekDates = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const monthDates = getMonthGrid(anchorDate);
  const anchorMonth = anchorDate.slice(0, 7);

  return (
    <div className="animate-janan-in space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Calendar
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Drag tasks onto any day or hour slot to reschedule. Conflicts and free slots update live.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800/70">
            {(['day', 'week', 'month'] as CalendarView[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setView(mode)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
                  view === mode
                    ? 'bg-white dark:bg-[#0f131c] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-[#111620] p-0.5">
            <button
              type="button"
              onClick={() => shiftAnchor(-1)}
              aria-label="Previous"
              className="h-8 w-8 inline-flex items-center justify-center rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setAnchorDate(todayStr)}
              className="px-2.5 h-8 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => shiftAnchor(1)}
              aria-label="Next"
              className="h-8 w-8 inline-flex items-center justify-center rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onAddTask(anchorDate)}
            className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Schedule Task</span>
          </button>
        </div>
      </div>

      <p className="text-base font-semibold text-slate-900 dark:text-white">{monthHeading}</p>

      <div className="grid xl:grid-cols-4 gap-6 items-start">
        {/* Calendar Surface */}
        <div className="xl:col-span-3 rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111620] overflow-hidden">
          {view === 'month' && (
            <>
              <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-[#0f131c]">
                {WEEKDAYS.map((day) => (
                  <div
                    key={day}
                    className="py-2.5 text-center text-xs font-medium text-slate-500 dark:text-slate-400"
                  >
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 divide-x divide-y divide-slate-200 dark:divide-slate-800/80">
                {monthDates.map((dateStr) => {
                  const isCurrentMonth = dateStr.startsWith(anchorMonth);
                  const isToday = dateStr === todayStr;
                  const items = tasksByDate.get(dateStr) ?? [];
                  const dayNum = Number(dateStr.slice(-2));
                  return (
                    <div
                      key={dateStr}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDropTarget(dateStr);
                      }}
                      onDragLeave={() => setDropTarget(null)}
                      onDrop={(e) => handleDropOnDate(e, dateStr)}
                      className={`min-h-[96px] p-2 transition-colors ${
                        !isCurrentMonth ? 'bg-slate-50/70 dark:bg-[#0b0e14]/50' : ''
                      } ${dropTarget === dateStr ? 'bg-indigo-500/10' : ''}`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <button
                          type="button"
                          onClick={() => {
                            setAnchorDate(dateStr);
                            setView('day');
                          }}
                          className={`text-xs font-mono-num h-6 w-6 rounded-md flex items-center justify-center ${
                            isToday
                              ? 'bg-indigo-600 text-white font-semibold'
                              : isCurrentMonth
                                ? 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                                : 'text-slate-400 dark:text-slate-600'
                          }`}
                        >
                          {dayNum}
                        </button>
                      </div>
                      <div className="space-y-1">
                        {items.slice(0, 3).map((task) => (
                          <button
                            key={task.id}
                            type="button"
                            draggable
                            onDragStart={(e) => handleDragStart(e, task.id)}
                            onClick={() => onEditTask(task)}
                            className={`w-full text-left text-[11px] px-1.5 py-1 rounded truncate font-medium cursor-grab active:cursor-grabbing ${
                              task.status === 'completed'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 line-through'
                                : task.priority === 'urgent'
                                  ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                  : 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300'
                            }`}
                          >
                            {task.startTime ? `${task.startTime} ` : ''}
                            {task.title}
                          </button>
                        ))}
                        {items.length > 3 && (
                          <p className="text-[10px] text-slate-500 font-mono-num px-1">
                            +{items.length - 3} more
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {view === 'week' && (
            <div className="grid grid-cols-1 md:grid-cols-7 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800/80">
              {weekDates.map((dateStr) => {
                const items = tasksByDate.get(dateStr) ?? [];
                const isToday = dateStr === todayStr;
                return (
                  <div
                    key={dateStr}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDropTarget(dateStr);
                    }}
                    onDragLeave={() => setDropTarget(null)}
                    onDrop={(e) => handleDropOnDate(e, dateStr)}
                    className={`min-h-[260px] p-3 flex flex-col gap-2 ${
                      dropTarget === dateStr ? 'bg-indigo-500/10' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800/70">
                      <button
                        type="button"
                        onClick={() => {
                          setAnchorDate(dateStr);
                          setView('day');
                        }}
                        className={`text-xs font-semibold ${
                          isToday ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {formatShortDate(dateStr)}
                      </button>
                      <button
                        type="button"
                        onClick={() => onAddTask(dateStr)}
                        aria-label={`Add task for ${dateStr}`}
                        className="text-slate-400 hover:text-indigo-600"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="space-y-2 flex-1">
                      {items.map((task) => (
                        <button
                          key={task.id}
                          type="button"
                          draggable
                          onDragStart={(e) => handleDragStart(e, task.id)}
                          onClick={() => onEditTask(task)}
                          className="w-full text-left p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0e14] hover:border-indigo-500/60 cursor-grab"
                        >
                          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {task.title}
                          </p>
                          <p className="mt-0.5 text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                            {task.startTime ? formatTime12h(task.startTime) : 'Anytime'}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {view === 'day' && (
            <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
              {DAY_HOURS.map((hour) => {
                const hh = String(hour).padStart(2, '0');
                const slotKey = `${anchorDate}_${hh}`;
                const hourTasks = (tasksByDate.get(anchorDate) ?? []).filter((t) =>
                  t.startTime ? Number(t.startTime.split(':')[0]) === hour : hour === 9 && false,
                );
                return (
                  <div
                    key={hour}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDropTarget(slotKey);
                    }}
                    onDragLeave={() => setDropTarget(null)}
                    onDrop={(e) => handleDropOnDate(e, anchorDate, `${hh}:00`)}
                    className={`flex gap-4 px-4 py-3 min-h-[60px] transition-colors ${
                      dropTarget === slotKey ? 'bg-indigo-500/10' : ''
                    }`}
                  >
                    <span className="w-16 shrink-0 text-xs font-mono-num text-slate-500 dark:text-slate-400 pt-0.5">
                      {formatTime12h(`${hh}:00`)}
                    </span>
                    <div className="flex-1 space-y-2">
                      {hourTasks.map((task) => (
                        <button
                          key={task.id}
                          type="button"
                          draggable
                          onDragStart={(e) => handleDragStart(e, task.id)}
                          onClick={() => onEditTask(task)}
                          className="w-full text-left px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-indigo-500/10 text-indigo-900 dark:text-indigo-200 cursor-grab"
                        >
                          <p className="text-sm font-semibold">{task.title}</p>
                          <p className="text-xs font-mono-num opacity-80">
                            {formatTime12h(task.startTime)} · {task.durationMinutes} min · {task.category}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Organization Insights Rail */}
        <aside className="space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111620] p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <span>Conflicts</span>
            </h3>
            {conflicts.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                No overlapping tasks detected.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                {conflicts.slice(0, 5).map((c, idx) => (
                  <div key={`${c.taskA.id}_${c.taskB.id}_${idx}`} className="text-xs space-y-0.5">
                    <p className="font-medium text-amber-700 dark:text-amber-300">
                      {formatShortDate(c.date)} · {c.overlapMinutes} min overlap
                    </p>
                    <p className="text-slate-600 dark:text-slate-400">
                      {c.taskA.title} ↔ {c.taskB.title}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111620] p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Free slots ({formatShortDate(anchorDate)})
            </h3>
            {freeSlots.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                No open 30+ min blocks left between 8 AM and 10 PM.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {freeSlots.slice(0, 5).map((slot, idx) => (
                  <p
                    key={`${slot.startTime}_${idx}`}
                    className="text-xs font-mono-num text-slate-600 dark:text-slate-300"
                  >
                    {formatSlotLabel(slot)}
                  </p>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111620] p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Upcoming deadlines
            </h3>
            {upcomingDeadlines.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                No deadlines set on active tasks.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {upcomingDeadlines.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onEditTask(t)}
                    className="w-full text-left hover:opacity-80"
                  >
                    <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {t.title}
                    </p>
                    <p className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                      {t.deadline ? new Date(t.deadline).toLocaleString() : ''}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
