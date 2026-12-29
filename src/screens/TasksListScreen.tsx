import { useMemo, useState } from 'react';
import { ListTodo, Plus, Search } from 'lucide-react';
import { RecurringRule, Task, TaskCategory, TaskPriority, TaskStatus } from '../types';
import { TASK_CATEGORIES, TASK_PRIORITIES, TASK_STATUSES } from '../config/constants';
import { TaskRow } from '../components/TaskRow';

export type TaskListMode = 'all' | 'today' | 'upcoming' | 'completed';

interface TasksListScreenProps {
  mode: TaskListMode;
  tasks: Task[];
  initialCategoryFilter?: TaskCategory | 'all';
  getRuleForTask: (taskId: string) => RecurringRule | null;
  onAddTask: () => void;
  onToggleComplete: (taskId: string) => void;
  onEditTask: (task: Task) => void;
  onDuplicateTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
}

const MODE_COPY: Record<TaskListMode, { title: string; subtitle: string; emptyTitle: string; emptyBody: string }> = {
  all: {
    title: 'All Tasks',
    subtitle: 'Search, filter, sort, and manage every task in your workspace.',
    emptyTitle: 'No tasks yet',
    emptyBody: 'Create your first task manually to start organizing your schedule.',
  },
  today: {
    title: "Today's Tasks",
    subtitle: 'Focused timeline for tasks scheduled today.',
    emptyTitle: 'Nothing scheduled for today',
    emptyBody: 'Add a task for today or move an upcoming task to stay focused.',
  },
  upcoming: {
    title: 'Upcoming Tasks',
    subtitle: 'Everything coming up after today.',
    emptyTitle: 'No upcoming tasks',
    emptyBody: 'Tasks scheduled for future dates will automatically show up here.',
  },
  completed: {
    title: 'Completed Tasks',
    subtitle: 'Tasks you have checked off. Click any checkmark to restore a task.',
    emptyTitle: 'No completed tasks yet',
    emptyBody: 'When you finish tasks, they move here so you can track progress.',
  },
};

const PRIORITY_RANK = Object.fromEntries(TASK_PRIORITIES.map((p) => [p.id, p.rank])) as Record<
  TaskPriority,
  number
>;

export function TasksListScreen({
  mode,
  tasks,
  initialCategoryFilter = 'all',
  getRuleForTask,
  onAddTask,
  onToggleComplete,
  onEditTask,
  onDuplicateTask,
  onDeleteTask,
}: TasksListScreenProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<TaskCategory | 'all'>(initialCategoryFilter);
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [sortBy, setSortBy] = useState<'schedule' | 'priority' | 'created'>('schedule');

  const copy = MODE_COPY[mode];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = tasks.filter((task) => {
      if (categoryFilter !== 'all' && task.category !== categoryFilter) return false;
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;
      if (mode === 'all' && statusFilter !== 'all' && task.status !== statusFilter) return false;
      if (q) {
        const hay = `${task.title} ${task.description} ${task.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'priority') {
        return (PRIORITY_RANK[b.priority] ?? 0) - (PRIORITY_RANK[a.priority] ?? 0);
      }
      if (sortBy === 'created') {
        return b.createdAt.localeCompare(a.createdAt);
      }
      const dA = a.scheduledDate ?? '9999-12-31';
      const dB = b.scheduledDate ?? '9999-12-31';
      if (dA !== dB) return dA.localeCompare(dB);
      return (a.startTime ?? '23:59').localeCompare(b.startTime ?? '23:59');
    });
  }, [tasks, query, categoryFilter, priorityFilter, statusFilter, sortBy, mode]);

  const hasActiveFilters =
    query.trim() !== '' ||
    categoryFilter !== 'all' ||
    priorityFilter !== 'all' ||
    (mode === 'all' && statusFilter !== 'all');

  const clearFilters = () => {
    setQuery('');
    setCategoryFilter('all');
    setPriorityFilter('all');
    setStatusFilter('all');
  };

  const controlClass =
    'h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111620] text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500';

  return (
    <div className="animate-janan-in space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {copy.title}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {copy.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={onAddTask}
          className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>New Task</span>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111620] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as TaskCategory | 'all')}
          className={controlClass}
        >
          <option value="all">All categories</option>
          {TASK_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'all')}
          className={controlClass}
        >
          <option value="all">All priorities</option>
          {TASK_PRIORITIES.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>

        {mode === 'all' && (
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as TaskStatus | 'all')}
            className={controlClass}
          >
            <option value="all">All statuses</option>
            {TASK_STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        )}

        <select
          aria-label="Sort tasks"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'schedule' | 'priority' | 'created')}
          className={controlClass}
        >
          <option value="schedule">Sort: Schedule</option>
          <option value="priority">Sort: Priority</option>
          <option value="created">Sort: Newest</option>
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="h-9 px-3 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Results Count */}
      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
        Showing {filtered.length} {filtered.length === 1 ? 'task' : 'tasks'}
      </p>

      {/* List Container */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111620] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-14 px-6">
            <div className="h-12 w-12 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center">
              <ListTodo className="h-6 w-6" />
            </div>
            <p className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">
              {hasActiveFilters ? 'No matching tasks' : copy.emptyTitle}
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-sm">
              {hasActiveFilters
                ? 'Try clearing or adjusting your search and filter options.'
                : copy.emptyBody}
            </p>
            {!hasActiveFilters && mode !== 'completed' && (
              <button
                type="button"
                onClick={onAddTask}
                className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-medium hover:opacity-90 transition-opacity"
              >
                <Plus className="h-4 w-4" />
                <span>Add Task</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
            {filtered.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                rule={getRuleForTask(task.id)}
                onToggleComplete={onToggleComplete}
                onEdit={onEditTask}
                onDuplicate={onDuplicateTask}
                onDelete={onDeleteTask}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
