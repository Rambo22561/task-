import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Task } from '../types';
import { STORAGE_PREFIX } from '../config/constants';
import { readStorage, writeStorage } from '../repositories/localStorageClient';
import {
  DEFAULT_REMINDER_SETTINGS,
  getNotificationPermission,
  playReminderSound,
  ReminderSettings,
  requestNotificationPermission,
  showBrowserNotification,
  triggerVibration,
} from '../services/reminders/reminderService';
import { formatReminderOffset, getTaskStartDateTime } from '../utils/dateUtils';

export interface ScheduledReminderItem {
  id: string;
  taskId: string;
  taskTitle: string;
  offsetMinutes: number;
  triggerAtMs: number;
  triggerIso: string;
  category: Task['category'];
  priority: Task['priority'];
}

interface UseRemindersOptions {
  tasks: Task[];
  onCompleteTask: (taskId: string) => void;
}

const SETTINGS_KEY = `${STORAGE_PREFIX}reminder_settings`;
const DISMISSED_KEY = `${STORAGE_PREFIX}reminder_dismissed`;

export function useReminders({ tasks, onCompleteTask }: UseRemindersOptions) {
  const [settings, setSettings] = useState<ReminderSettings>(() =>
    readStorage<ReminderSettings>(SETTINGS_KEY, DEFAULT_REMINDER_SETTINGS),
  );
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermission(),
  );
  const [dismissedIds, setDismissedIds] = useState<string[]>(() =>
    readStorage<string[]>(DISMISSED_KEY, []),
  );
  const [snoozedUntil, setSnoozedUntil] = useState<Record<string, number>>({});
  const [activeAlert, setActiveAlert] = useState<ScheduledReminderItem | null>(null);
  const lastSoundRef = useRef<number>(0);

  useEffect(() => {
    writeStorage(SETTINGS_KEY, settings);
  }, [settings]);

  useEffect(() => {
    writeStorage(DISMISSED_KEY, dismissedIds.slice(-400));
  }, [dismissedIds]);

  const scheduledReminders = useMemo<ScheduledReminderItem[]>(() => {
    const items: ScheduledReminderItem[] = [];
    for (const task of tasks) {
      if (task.status === 'completed' || task.status === 'cancelled') continue;
      if (!task.scheduledDate || !task.startTime) continue;
      const startDt = getTaskStartDateTime(task.scheduledDate, task.startTime);
      if (!startDt) continue;

      for (const offset of task.reminders) {
        const triggerMs = startDt.getTime() - offset * 60_000;
        const id = `${task.id}__${offset}__${task.scheduledDate}_${task.startTime}`;
        if (dismissedIds.includes(id)) continue;
        items.push({
          id,
          taskId: task.id,
          taskTitle: task.title,
          offsetMinutes: offset,
          triggerAtMs: snoozedUntil[id] ?? triggerMs,
          triggerIso: new Date(snoozedUntil[id] ?? triggerMs).toISOString(),
          category: task.category,
          priority: task.priority,
        });
      }
    }
    return items.sort((a, b) => a.triggerAtMs - b.triggerAtMs);
  }, [tasks, dismissedIds, snoozedUntil]);

  // Check for due reminders every 15 seconds while the app is open
  useEffect(() => {
    const checkDue = () => {
      const now = Date.now();
      const due = scheduledReminders.find(
        (item) => item.triggerAtMs <= now && now - item.triggerAtMs < 60 * 60_000,
      );

      if (!due) return;

      if (!activeAlert || activeAlert.id !== due.id) {
        setActiveAlert(due);
        playReminderSound(settings.sound);
        triggerVibration(settings.vibrationEnabled);
        showBrowserNotification(
          due.offsetMinutes === 0 ? `Time for: ${due.taskTitle}` : `Upcoming: ${due.taskTitle}`,
          due.offsetMinutes === 0
            ? 'It is time to start this task.'
            : `Starts in ${formatReminderOffset(due.offsetMinutes).replace(' before', '')}.`,
          due.id,
        );
        lastSoundRef.current = now;
      } else if (
        settings.repeatIfIgnored &&
        now - lastSoundRef.current >= Math.max(30, settings.repeatIntervalSeconds) * 1000
      ) {
        playReminderSound(settings.sound);
        triggerVibration(settings.vibrationEnabled);
        lastSoundRef.current = now;
      }
    };

    checkDue();
    const timer = window.setInterval(checkDue, 15_000);
    return () => window.clearInterval(timer);
  }, [scheduledReminders, activeAlert, settings]);

  const requestPermission = useCallback(async () => {
    const result = await requestNotificationPermission();
    setPermission(result);
    return result;
  }, []);

  const dismissReminder = useCallback((id: string) => {
    setDismissedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setActiveAlert((prev) => (prev?.id === id ? null : prev));
  }, []);

  const snoozeReminder = useCallback((id: string, minutes = 10) => {
    setSnoozedUntil((prev) => ({
      ...prev,
      [id]: Date.now() + minutes * 60_000,
    }));
    setActiveAlert((prev) => (prev?.id === id ? null : prev));
  }, []);

  const completeFromReminder = useCallback(
    (item: ScheduledReminderItem) => {
      dismissReminder(item.id);
      onCompleteTask(item.taskId);
    },
    [dismissReminder, onCompleteTask],
  );

  const updateSettings = useCallback((patch: Partial<ReminderSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const sendTestAlert = useCallback(() => {
    playReminderSound(settings.sound);
    triggerVibration(settings.vibrationEnabled);
    showBrowserNotification('JANAN AI Test Alert', 'Your reminder sound and alert are working.', 'janan-test');
    setActiveAlert({
      id: `test_${Date.now()}`,
      taskId: '',
      taskTitle: 'Sample reminder alert',
      offsetMinutes: 0,
      triggerAtMs: Date.now(),
      triggerIso: new Date().toISOString(),
      category: 'personal',
      priority: 'high',
    });
  }, [settings]);

  return {
    settings,
    updateSettings,
    permission,
    requestPermission,
    scheduledReminders,
    activeAlert,
    dismissReminder,
    snoozeReminder,
    completeFromReminder,
    sendTestAlert,
  };
}
