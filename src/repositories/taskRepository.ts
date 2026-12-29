import { ITaskRepository, RecurringRule, Task } from '../types';
import { STORAGE_KEYS } from '../config/constants';
import { readStorage, writeStorage } from './localStorageClient';

export const localTaskRepository: ITaskRepository = {
  async listByUser(userId: string): Promise<Task[]> {
    const all = readStorage<Task[]>(STORAGE_KEYS.tasks, []);
    return all.filter((task) => task.userId === userId);
  },

  async create(task: Task): Promise<Task> {
    const all = readStorage<Task[]>(STORAGE_KEYS.tasks, []);
    all.push(task);
    writeStorage(STORAGE_KEYS.tasks, all);
    return task;
  },

  async update(task: Task): Promise<Task> {
    const all = readStorage<Task[]>(STORAGE_KEYS.tasks, []);
    const index = all.findIndex((item) => item.id === task.id && item.userId === task.userId);
    if (index >= 0) {
      all[index] = task;
    } else {
      all.push(task);
    }
    writeStorage(STORAGE_KEYS.tasks, all);
    return task;
  },

  async delete(userId: string, taskId: string): Promise<void> {
    const all = readStorage<Task[]>(STORAGE_KEYS.tasks, []);
    const next = all.filter((item) => !(item.userId === userId && item.id === taskId));
    writeStorage(STORAGE_KEYS.tasks, next);
  },
};

export const localRecurringRepository = {
  listByUser(userId: string): RecurringRule[] {
    const all = readStorage<RecurringRule[]>(STORAGE_KEYS.recurringRules, []);
    return all.filter((rule) => rule.userId === userId);
  },

  save(rule: RecurringRule): RecurringRule {
    const all = readStorage<RecurringRule[]>(STORAGE_KEYS.recurringRules, []);
    const idx = all.findIndex((item) => item.id === rule.id && item.userId === rule.userId);
    if (idx >= 0) {
      all[idx] = rule;
    } else {
      all.push(rule);
    }
    writeStorage(STORAGE_KEYS.recurringRules, all);
    return rule;
  },

  deleteByTask(userId: string, taskId: string): void {
    const all = readStorage<RecurringRule[]>(STORAGE_KEYS.recurringRules, []);
    const next = all.filter((item) => !(item.userId === userId && item.taskId === taskId));
    writeStorage(STORAGE_KEYS.recurringRules, next);
  },
};
