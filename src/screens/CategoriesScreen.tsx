import { ArrowRight, Plus } from 'lucide-react';
import { TaskCategory } from '../types';

interface CategoryStat {
  id: TaskCategory;
  label: string;
  color: string;
  total: number;
  completed: number;
  pending: number;
}

interface CategoriesScreenProps {
  stats: CategoryStat[];
  onOpenCategory: (category: TaskCategory) => void;
  onAddTaskForCategory: (category: TaskCategory) => void;
}

export function CategoriesScreen({
  stats,
  onOpenCategory,
  onAddTaskForCategory,
}: CategoriesScreenProps) {
  return (
    <div className="animate-janan-in space-y-6">
      <div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Categories
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Browse tasks grouped by area of life or add a task directly to a category.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((cat) => {
          const pct = cat.total > 0 ? Math.round((cat.completed / cat.total) * 100) : 0;
          return (
            <div
              key={cat.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111620] p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-semibold text-slate-900 dark:text-white">
                    {cat.label}
                  </span>
                  <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                    {cat.total}
                  </span>
                </div>

                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                  {cat.pending} pending <span aria-hidden="true">·</span> {cat.completed} done
                </p>

                <div className="mt-4 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${pct}%`, backgroundColor: cat.color }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/70">
                <button
                  type="button"
                  onClick={() => onOpenCategory(cat.id)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
                >
                  <span>View tasks</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onAddTaskForCategory(cat.id)}
                  aria-label={`Add task to ${cat.label}`}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
