import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RecurringRule,
  RepeatType,
  Task,
  TaskCategory,
  TaskPriority,
  TaskStatus,
} from '../types';
import { TASK_CATEGORIES, TASK_PRIORITIES } from '../config/constants';
import { createId } from '../repositories/localStorageClient';
import { localRecurringRepository, localTaskRepository } from '../repositories/taskRepository';
import { addDays, addMonths, getLocalDateString, isTaskOverdue } from '../utils/dateUtils';

export interface TaskFormInput {
  title: string;
  description: string;
  scheduledDate: string | null;
  startTime: string | null;
  deadline: string | null;
  durationMinutes: number;
  priority: TaskPriority;
  category: TaskCategory;
  status: TaskStatus;
  reminders: number[];
  repeatType: RepeatType;
  repeatInterval: number;
  repeatEndDate: string | null;
}

const PRIORITY_RANK = Object.fromEntries(
  TASK_PRIORITIES.map((p) => [p.id, p.rank]),
) as Record<TaskPriority, number>;

export function sortTasksChronologically(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    const dateA = a.scheduledDate ?? '9999-12-31';
    const dateB = b.scheduledDate ?? '9999-12-31';
    if (dateA !== dateB) return dateA.localeCompare(dateB);

    const timeA = a.startTime ?? '23:59';
    const timeB = b.startTime ?? '23:59';
    if (timeA !== timeB) return timeA.localeCompare(timeB);

    return (PRIORITY_RANK[b.priority] ?? 0) - (PRIORITY_RANK[a.priority] ?? 0);
  });
}

function getNextRecurringDate(
  currentDate: string,
  repeatType: RepeatType,
  interval: number,
): string {
  const safeInterval = Math.max(1, Math.floor(interval || 1));
  if (repeatType === 'daily') return addDays(currentDate, safeInterval);
  if (repeatType === 'weekly') return addDays(currentDate, 7 * safeInterval);
  if (repeatType === 'monthly') return addMonths(currentDate, safeInterval);
  return addDays(currentDate, safeInterval);
}

export function useTasks(userId: string) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [recurringRules, setRecurringRules] = useState<RecurringRule[]>([]);
  const [loading, setLoading] = useState(true);

  const loadForUser = useCallback(async () => {
    setLoading(true);
    try {
      const [loadedTasks, loadedRules] = await Promise.all([
        localTaskRepository.listByUser(userId),
        Promise.resolve(localRecurringRepository.listByUser(userId)),
      ]);
      setTasks(sortTasksChronologically(loadedTasks));
      setRecurringRules(loadedRules);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadForUser();
  }, [loadForUser]);

  const rulesByTaskId = useMemo(() => {
    const map = new Map<string, RecurringRule>();
    for (const rule of recurringRules) {
      map.set(rule.taskId, rule);
    }
    return map;
  }, [recurringRules]);

  const getRuleForTask = useCallback(
    (taskId: string) => rulesByTaskId.get(taskId) ?? null,
    [rulesByTaskId],
  );

  const createTask = useCallback(
    async (input: TaskFormInput): Promise<Task> => {
      const now = new Date().toISOString();
      const taskId = createId('task');
      const hasRepeat = input.repeatType !== 'none';
      const ruleId = hasRepeat ? createId('rec') : null;

      const task: Task = {
        id: taskId,
        userId,
        title: input.title.trim(),
        description: input.description.trim(),
        scheduledDate: input.scheduledDate || null,
        startTime: input.startTime || null,
        deadline: input.deadline || null,
        durationMinutes: Math.max(5, Math.min(1440, Math.round(input.durationMinutes || 30))),
        priority: input.priority,
        category: input.category,
        status: input.status,
        reminders: Array.from(new Set(input.reminders)).sort((a, b) => b - a),
        recurringRuleId: ruleId,
        createdAt: now,
        updatedAt: now,
      };

      await localTaskRepository.create(task);

      if (hasRepeat && ruleId) {
        const rule: RecurringRule = {
          id: ruleId,
          taskId,
          userId,
          repeatType: input.repeatType,
          repeatInterval: Math.max(1, Math.floor(input.repeatInterval || 1)),
          daysOfWeek: [],
          endDate: input.repeatEndDate || null,
          createdAt: now,
        };
        localRecurringRepository.save(rule);
        setRecurringRules((prev) => [...prev, rule]);
      }

      setTasks((prev) => sortTasksChronologically([...prev, task]));
      return task;
    },
    [userId],
  );

  const updateTask = useCallback(
    async (taskId: string, input: TaskFormInput): Promise<Task | null> => {
      const existing = tasks.find((t) => t.id === taskId && t.userId === userId);
      if (!existing) return null;

      const now = new Date().toISOString();
      const hasRepeat = input.repeatType !== 'none';
      const ruleId = hasRepeat ? existing.recurringRuleId ?? createId('rec') : null;

      const updated: Task = {
        ...existing,
        title: input.title.trim(),
        description: input.description.trim(),
        scheduledDate: input.scheduledDate || null,
        startTime: input.startTime || null,
        deadline: input.deadline || null,
        durationMinutes: Math.max(5, Math.min(1440, Math.round(input.durationMinutes || 30))),
        priority: input.priority,
        category: input.category,
        status: input.status,
        reminders: Array.from(new Set(input.reminders)).sort((a, b) => b - a),
        recurringRuleId: ruleId,
        updatedAt: now,
      };

      await localTaskRepository.update(updated);

      if (hasRepeat && ruleId) {
        const rule: RecurringRule = {
          id: ruleId,
          taskId,
          userId,
          repeatType: input.repeatType,
          repeatInterval: Math.max(1, Math.floor(input.repeatInterval || 1)),
          daysOfWeek: [],
          endDate: input.repeatEndDate || null,
          createdAt: now,
        };
        localRecurringRepository.save(rule);
        setRecurringRules((prev) => [
          ...prev.filter((r) => r.taskId !== taskId),
          rule,
        ]);
      } else {
        localRecurringRepository.deleteByTask(userId, taskId);
        setRecurringRules((prev) => prev.filter((r) => r.taskId !== taskId));
      }

      setTasks((prev) =>
        sortTasksChronologically(prev.map((item) => (item.id === taskId ? updated : item))),
      );
      return updated;
    },
    [tasks, userId],
  );

  const toggleComplete = useCallback(
    async (taskId: string) => {
      const existing = tasks.find((t) => t.id === taskId && t.userId === userId);
      if (!existing) return;

      const nextStatus: TaskStatus = existing.status === 'completed' ? 'pending' : 'completed';
      const now = new Date().toISOString();
      const updated: Task = {
        ...existing,
        status: nextStatus,
        updatedAt: now,
      };

      await localTaskRepository.update(updated);
      let nextList = tasks.map((item) => (item.id === taskId ? updated : item));

      // Generate the next occurrence when completing a recurring task
      if (nextStatus === 'completed' && existing.recurringRuleId && existing.scheduledDate) {
        const rule = rulesByTaskId.get(existing.id);
        if (rule) {
          const nextDate = getNextRecurringDate(
            existing.scheduledDate,
            rule.repeatType,
            rule.repeatInterval,
          );
          const withinEnd = !rule.endDate || nextDate <= rule.endDate;
          if (withinEnd) {
            const nextTaskId = createId('task');
            const nextRuleId = createId('rec');
            const nextTask: Task = {
              ...existing,
              id: nextTaskId,
              scheduledDate: nextDate,
              status: 'pending',
              recurringRuleId: nextRuleId,
              createdAt: now,
              updatedAt: now,
            };
            const nextRule: RecurringRule = {
              ...rule,
              id: nextRuleId,
              taskId: nextTaskId,
              createdAt: now,
            };
            await localTaskRepository.create(nextTask);
            localRecurringRepository.save(nextRule);
            nextList = [...nextList, nextTask];
            setRecurringRules((prev) => [...prev, nextRule]);
          }
        }
      }

      setTasks(sortTasksChronologically(nextList));
    },
    [tasks, userId, rulesByTaskId],
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      await localTaskRepository.delete(userId, taskId);
      localRecurringRepository.deleteByTask(userId, taskId);
      setTasks((prev) => prev.filter((item) => item.id !== taskId));
      setRecurringRules((prev) => prev.filter((rule) => rule.taskId !== taskId));
    },
    [userId],
  );

  const duplicateTask = useCallback(
    async (taskId: string): Promise<Task | null> => {
      const existing = tasks.find((t) => t.id === taskId && t.userId === userId);
      if (!existing) return null;
      const now = new Date().toISOString();
      const copy: Task = {
        ...existing,
        id: createId('task'),
        title: `${existing.title} (Copy)`,
        status: 'pending',
        recurringRuleId: null,
        createdAt: now,
        updatedAt: now,
      };
      await localTaskRepository.create(copy);
      setTasks((prev) => sortTasksChronologically([...prev, copy]));
      return copy;
    },
    [tasks, userId],
  );

  const rescheduleTask = useCallback(
    async (taskId: string, nextDate: string | null, nextTime: string | null) => {
      const existing = tasks.find((t) => t.id === taskId && t.userId === userId);
      if (!existing) return;
      const updated: Task = {
        ...existing,
        scheduledDate: nextDate,
        startTime: nextTime,
        updatedAt: new Date().toISOString(),
      };
      await localTaskRepository.update(updated);
      setTasks((prev) =>
        sortTasksChronologically(prev.map((item) => (item.id === taskId ? updated : item))),
      );
    },
    [tasks, userId],
  );

  const derived = useMemo(() => {
    const now = new Date();
    const todayStr = getLocalDateString(now);

    const enriched = tasks.map((task) => ({
      ...task,
      status: isTaskOverdue(task, now) ? ('overdue' as TaskStatus) : task.status,
    }));

    const todayTasks = enriched.filter((t) => t.scheduledDate === todayStr && t.status !== 'cancelled');
    const upcomingTasks = enriched.filter(
      (t) => t.scheduledDate !== null && t.scheduledDate > todayStr && t.status !== 'completed' && t.status !== 'cancelled',
    );
    const completedTasks = enriched.filter((t) => t.status === 'completed');
    const overdueTasks = enriched.filter((t) => t.status === 'overdue');
    const pendingToday = todayTasks.filter((t) => t.status !== 'completed').length;
    const completedToday = todayTasks.filter((t) => t.status === 'completed').length;
    const dailyProgress =
      todayTasks.length > 0 ? Math.round((completedToday / todayTasks.length) * 100) : 0;

    const categoryStats = TASK_CATEGORIES.map((cat) => {
      const items = enriched.filter((t) => t.category === cat.id);
      return {
        ...cat,
        total: items.length,
        completed: items.filter((t) => t.status === 'completed').length,
        pending: items.filter((t) => t.status !== 'completed' && t.status !== 'cancelled').length,
      };
    });

    return {
      tasks: enriched,
      todayTasks,
      upcomingTasks,
      completedTasks,
      overdueTasks,
      pendingToday,
      completedToday,
      dailyProgress,
      categoryStats,
    };
  }, [tasks]);

  return {
    ...derived,
    loading,
    getRuleForTask,
    createTask,
    updateTask,
    toggleComplete,
    deleteTask,
    duplicateTask,
    rescheduleTask,
    reloadTasks: loadForUser,
  };
}
