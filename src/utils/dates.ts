import { RecurrenceConfig, TaskStatus } from '../types/task';

export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDateES(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function isOverdue(dueDate: string | null | undefined, status: TaskStatus): boolean {
  if (!dueDate || status === 'Respondido/Resuelto') return false;
  return dueDate < getTodayISO();
}

function parseISODateLocal(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function toISODateLocal(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getNextDueDate(
  baseDueDate: string | null | undefined,
  recurrence: RecurrenceConfig,
): string | null {
  if (!recurrence || recurrence.frequency === 'none') return null;

  const today = getTodayISO();
  const baseStr = baseDueDate && baseDueDate >= today ? baseDueDate : today;
  const base = parseISODateLocal(baseStr);

  if (recurrence.frequency === 'daily') {
    base.setDate(base.getDate() + 1);
    return toISODateLocal(base);
  }

  if (recurrence.frequency === 'interval_days') {
    const step = Math.max(1, recurrence.intervalDays || 1);
    base.setDate(base.getDate() + step);
    return toISODateLocal(base);
  }

  if (recurrence.frequency === 'weekly') {
    const days = (recurrence.weekdays || []).filter((d) => d >= 0 && d <= 6);
    if (days.length === 0) {
      base.setDate(base.getDate() + 7);
      return toISODateLocal(base);
    }
    for (let offset = 1; offset <= 7; offset++) {
      const candidate = new Date(base);
      candidate.setDate(base.getDate() + offset);
      if (days.includes(candidate.getDay())) {
        return toISODateLocal(candidate);
      }
    }
  }

  if (recurrence.frequency === 'monthly') {
    const targetDay = Math.min(31, Math.max(1, recurrence.monthDay || base.getDate()));
    const nextMonth = new Date(base.getFullYear(), base.getMonth() + 1, 1);
    const lastDayOfNextMonth = new Date(
      nextMonth.getFullYear(),
      nextMonth.getMonth() + 1,
      0,
    ).getDate();
    nextMonth.setDate(Math.min(targetDay, lastDayOfNextMonth));
    return toISODateLocal(nextMonth);
  }

  return null;
}

const WEEKDAY_SHORT: Record<number, string> = {
  1: 'L',
  2: 'M',
  3: 'X',
  4: 'J',
  5: 'V',
  6: 'S',
  0: 'D',
};

export function formatRecurrenceLabel(recurrence?: RecurrenceConfig): string | null {
  if (!recurrence || recurrence.frequency === 'none') return null;

  switch (recurrence.frequency) {
    case 'daily':
      return 'Todos los días';
    case 'interval_days': {
      const n = recurrence.intervalDays || 2;
      return n === 1 ? 'Todos los días' : `Cada ${n} días`;
    }
    case 'weekly': {
      const order = [1, 2, 3, 4, 5, 6, 0];
      const sorted = order.filter((d) => recurrence.weekdays?.includes(d));
      if (sorted.length === 0) return 'Semanal';
      return `Semanal (${sorted.map((d) => WEEKDAY_SHORT[d]).join(', ')})`;
    }
    case 'monthly':
      return `Mensual (día ${recurrence.monthDay || 1})`;
    default:
      return null;
  }
}
