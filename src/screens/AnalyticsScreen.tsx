import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Task } from '../types';
import { TASK_CATEGORIES } from '../config/constants';
import { addDays, getLocalDateString } from '../utils/dateUtils';

interface AnalyticsScreenProps {
  tasks: Task[];
}

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function AnalyticsScreen({ tasks }: AnalyticsScreenProps) {
  const analytics = useMemo(() => {
    const todayStr = getLocalDateString();
    const weekAgoStr = addDays(todayStr, -6);
    const monthPrefix = todayStr.slice(0, 7);

    const activeAll = tasks.filter((t) => t.status !== 'cancelled');
    const todayItems = activeAll.filter((t) => t.scheduledDate === todayStr);
    const weekItems = activeAll.filter(
      (t) => t.scheduledDate && t.scheduledDate >= weekAgoStr && t.scheduledDate <= todayStr,
    );
    const monthItems = activeAll.filter(
      (t) => t.scheduledDate && t.scheduledDate.startsWith(monthPrefix),
    );

    const pct = (list: Task[]) =>
      list.length === 0
        ? 0
        : Math.round((list.filter((t) => t.status === 'completed').length / list.length) * 100);

    const completedTotal = activeAll.filter((t) => t.status === 'completed').length;
    const missedTotal = activeAll.filter((t) => t.status === 'overdue').length;

    // 7-day trend
    const dailyTrend = Array.from({ length: 7 }, (_, i) => {
      const dateStr = addDays(weekAgoStr, i);
      const dayTasks = activeAll.filter((t) => t.scheduledDate === dateStr);
      const dt = new Date(`${dateStr}T12:00:00`);
      return {
        day: WEEKDAY_NAMES[dt.getDay()],
        scheduled: dayTasks.length,
        completed: dayTasks.filter((t) => t.status === 'completed').length,
      };
    });

    // Most productive weekday based on completed tasks
    const weekdayCounts = new Map<string, number>();
    for (const t of activeAll) {
      if (t.status !== 'completed' || !t.scheduledDate) continue;
      const dt = new Date(`${t.scheduledDate}T12:00:00`);
      const label = WEEKDAY_NAMES[dt.getDay()];
      weekdayCounts.set(label, (weekdayCounts.get(label) ?? 0) + 1);
    }
    let bestDay = '—';
    let bestCount = 0;
    for (const [label, count] of weekdayCounts.entries()) {
      if (count > bestCount) {
        bestCount = count;
        bestDay = label;
      }
    }

    // Category breakdown
    const categoryData = TASK_CATEGORIES.map((cat) => {
      const items = activeAll.filter((t) => t.category === cat.id);
      return {
        name: cat.label,
        total: items.length,
        completed: items.filter((t) => t.status === 'completed').length,
      };
    }).filter((c) => c.total > 0);

    return {
      dailyPct: pct(todayItems),
      weeklyPct: pct(weekItems),
      monthlyPct: pct(monthItems),
      completedTotal,
      missedTotal,
      bestDay,
      bestCount,
      dailyTrend,
      categoryData,
    };
  }, [tasks]);

  const summary = [
    { label: 'Daily completion', value: `${analytics.dailyPct}%`, note: 'Scheduled today' },
    { label: 'Weekly completion', value: `${analytics.weeklyPct}%`, note: 'Past 7 days' },
    { label: 'Monthly completion', value: `${analytics.monthlyPct}%`, note: 'Current month' },
    { label: 'Completed total', value: String(analytics.completedTotal), note: 'All time' },
    { label: 'Missed / overdue', value: String(analytics.missedTotal), note: 'Needs attention' },
    {
      label: 'Most productive day',
      value: analytics.bestDay,
      note: analytics.bestCount > 0 ? `${analytics.bestCount} tasks completed` : 'No data yet',
    },
  ];

  return (
    <div className="animate-janan-in space-y-6">
      <div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Analytics & Productivity
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Every percentage and chart below is computed live from your real tasks.
        </p>
      </div>

      {/* KPI Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-3 border border-slate-200 dark:border-slate-800/80 rounded-2xl bg-white dark:bg-[#111620] divide-y divide-x divide-slate-200 dark:divide-slate-800/80 overflow-hidden">
        {summary.map((item) => (
          <div key={item.label} className="p-5 sm:p-6">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{item.label}</p>
            <p className="mt-2 text-2xl sm:text-3xl font-bold font-mono-num text-slate-900 dark:text-white">
              {item.value}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.note}</p>
          </div>
        ))}
      </section>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111620] p-6">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            7-day activity
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 mb-5">
            Scheduled vs. completed tasks over the past week
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.dailyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111620',
                    border: '1px solid #334155',
                    borderRadius: '10px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="scheduled" name="Scheduled" fill="#6366f1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111620] p-6">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Category breakdown
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 mb-5">
            Total vs. completed tasks across active categories
          </p>
          {analytics.categoryData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
              Add tasks to see category productivity charts.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.categoryData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111620',
                      border: '1px solid #334155',
                      borderRadius: '10px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="total" name="Total" fill="#818cf8" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="completed" name="Completed" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
