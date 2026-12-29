export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  return getLocalDateString(dt);
}

export function addMonths(dateStr: string, months: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setMonth(dt.getMonth() + months);
  return getLocalDateString(dt);
}

export function formatShortDate(dateStr: string | null): string {
  if (!dateStr) return 'No date';
  const today = getLocalDateString();
  const tomorrow = addDays(today, 1);
  const yesterday = addDays(today, -1);

  if (dateStr === today) return 'Today';
  if (dateStr === tomorrow) return 'Tomorrow';
  if (dateStr === yesterday) return 'Yesterday';

  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      ...(y !== new Date().getFullYear() ? { year: 'numeric' } : {}),
    }).format(dt);
  } catch {
    return dateStr;
  }
}

export function formatTime12h(timeStr: string | null): string {
  if (!timeStr) return '';
  const [hStr, mStr] = timeStr.split(':');
  const hour = Number(hStr);
  const minute = Number(mStr);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return timeStr;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${String(minute).padStart(2, '0')} ${suffix}`;
}

export function formatReminderOffset(minutes: number): string {
  if (minutes === 0) return 'At time';
  if (minutes === 60) return '1h before';
  if (minutes > 60 && minutes % 60 === 0) return `${minutes / 60}h before`;
  return `${minutes}m before`;
}

export function getTaskStartDateTime(dateStr: string | null, timeStr: string | null): Date | null {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return null;
  if (timeStr) {
    const [hh, mm] = timeStr.split(':').map(Number);
    return new Date(y, m - 1, d, Number.isNaN(hh) ? 9 : hh, Number.isNaN(mm) ? 0 : mm, 0, 0);
  }
  return new Date(y, m - 1, d, 23, 59, 0, 0);
}

export function isTaskOverdue(
  task: { status: string; scheduledDate: string | null; startTime: string | null; deadline: string | null },
  now: Date = new Date(),
): boolean {
  if (task.status === 'completed' || task.status === 'cancelled') {
    return false;
  }
  if (task.deadline) {
    const dl = new Date(task.deadline);
    if (!Number.isNaN(dl.getTime()) && dl.getTime() < now.getTime()) {
      return true;
    }
  }
  const dt = getTaskStartDateTime(task.scheduledDate, task.startTime);
  if (!dt) return false;
  if (task.startTime) {
    return dt.getTime() < now.getTime();
  }
  return (task.scheduledDate ?? '') < getLocalDateString(now);
}
