import { ExtractedTaskDraft, Task } from '../../types';
import { formatTime12h } from '../../utils/dateUtils';

export interface ScheduleConflict {
  taskA: Task;
  taskB: Task;
  date: string;
  overlapMinutes: number;
}

export interface FreeTimeSlot {
  date: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationMinutes: number;
}

function toMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return (Number.isNaN(h) ? 0 : h) * 60 + (Number.isNaN(m) ? 0 : m);
}

function fromMinutes(total: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, total));
  const h = String(Math.floor(clamped / 60)).padStart(2, '0');
  const m = String(clamped % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06ff\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function detectScheduleConflicts(tasks: Task[]): ScheduleConflict[] {
  const active = tasks.filter(
    (t) => t.status !== 'completed' && t.status !== 'cancelled' && t.scheduledDate && t.startTime,
  );

  const byDate = new Map<string, Task[]>();
  for (const task of active) {
    const dateKey = task.scheduledDate!;
    const bucket = byDate.get(dateKey) ?? [];
    bucket.push(task);
    byDate.set(dateKey, bucket);
  }

  const conflicts: ScheduleConflict[] = [];
  for (const [date, items] of byDate.entries()) {
    const sorted = [...items].sort(
      (a, b) => toMinutes(a.startTime!) - toMinutes(b.startTime!),
    );
    for (let i = 0; i < sorted.length; i++) {
      const a = sorted[i];
      const startA = toMinutes(a.startTime!);
      const endA = startA + Math.max(15, a.durationMinutes || 30);

      for (let j = i + 1; j < sorted.length; j++) {
        const b = sorted[j];
        const startB = toMinutes(b.startTime!);
        if (startB >= endA) break;
        const endB = startB + Math.max(15, b.durationMinutes || 30);
        const overlap = Math.min(endA, endB) - startB;
        if (overlap > 0) {
          conflicts.push({ taskA: a, taskB: b, date, overlapMinutes: overlap });
        }
      }
    }
  }

  return conflicts;
}

export function findFreeTimeSlots(
  tasks: Task[],
  date: string,
  dayStartHour = 8,
  dayEndHour = 22,
  minSlotMinutes = 30,
): FreeTimeSlot[] {
  const busy = tasks
    .filter(
      (t) =>
        t.scheduledDate === date &&
        t.startTime &&
        t.status !== 'completed' &&
        t.status !== 'cancelled',
    )
    .map((t) => {
      const start = toMinutes(t.startTime!);
      const end = start + Math.max(15, t.durationMinutes || 30);
      return { start, end };
    })
    .sort((a, b) => a.start - b.start);

  const slots: FreeTimeSlot[] = [];
  let cursor = dayStartHour * 60;
  const limit = dayEndHour * 60;

  for (const block of busy) {
    if (block.end <= cursor) continue;
    if (block.start > cursor) {
      const gapEnd = Math.min(block.start, limit);
      const duration = gapEnd - cursor;
      if (duration >= minSlotMinutes) {
        slots.push({
          date,
          startTime: fromMinutes(cursor),
          endTime: fromMinutes(gapEnd),
          durationMinutes: duration,
        });
      }
    }
    cursor = Math.max(cursor, block.end);
    if (cursor >= limit) break;
  }

  if (cursor < limit) {
    const duration = limit - cursor;
    if (duration >= minSlotMinutes) {
      slots.push({
        date,
        startTime: fromMinutes(cursor),
        endTime: fromMinutes(limit),
        durationMinutes: duration,
      });
    }
  }

  return slots;
}

export function findPotentialDuplicate(
  draft: ExtractedTaskDraft,
  existingTasks: Task[],
): Task | null {
  const normDraft = normalizeTitle(draft.title);
  if (!normDraft) return null;

  for (const task of existingTasks) {
    if (task.status === 'cancelled') continue;
    const normExisting = normalizeTitle(task.title);
    const sameTitle =
      normExisting === normDraft ||
      (normDraft.length >= 5 && normExisting.includes(normDraft)) ||
      (normExisting.length >= 5 && normDraft.includes(normExisting));
    const sameDate = !draft.date || task.scheduledDate === draft.date;
    const sameTime = !draft.time || task.startTime === draft.time;
    if (sameTitle && sameDate && sameTime) {
      return task;
    }
  }
  return null;
}

export function checkDraftConflict(
  draft: ExtractedTaskDraft,
  existingTasks: Task[],
): Task | null {
  if (!draft.date || !draft.time) return null;
  const startDraft = toMinutes(draft.time);
  const endDraft = startDraft + Math.max(15, draft.durationMinutes || 30);

  for (const task of existingTasks) {
    if (
      task.status === 'completed' ||
      task.status === 'cancelled' ||
      task.scheduledDate !== draft.date ||
      !task.startTime
    ) {
      continue;
    }
    const startExisting = toMinutes(task.startTime);
    const endExisting = startExisting + Math.max(15, task.durationMinutes || 30);
    if (Math.max(startDraft, startExisting) < Math.min(endDraft, endExisting)) {
      return task;
    }
  }
  return null;
}

export function formatSlotLabel(slot: FreeTimeSlot): string {
  return `${formatTime12h(slot.startTime)} – ${formatTime12h(slot.endTime)} (${slot.durationMinutes} min)`;
}
