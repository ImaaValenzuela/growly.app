import { todayStr } from './format';

export type Period = 'day' | 'week' | 'month' | 'year' | 'all';

function parseLocalDate(dateStr?: string | null): Date | null {
  if (!dateStr) return null;
  const parts = String(dateStr).slice(0, 10).split('-');
  if (parts.length !== 3) return null;
  const y = parseInt(parts[0], 10), m = parseInt(parts[1], 10), d = parseInt(parts[2], 10);
  if (isNaN(y) || isNaN(m) || isNaN(d)) return null;
  return new Date(y, m - 1, d);
}

export function getPeriodRange(period: Period): { start: Date; end: Date } | null {
  const today = parseLocalDate(todayStr())!;
  if (period === 'day') return { start: today, end: today };
  if (period === 'week') {
    const dow = today.getDay();
    const mondayOffset = dow === 0 ? -6 : 1 - dow;
    const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() + mondayOffset);
    const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
    return { start: monday, end: sunday };
  }
  if (period === 'month') return { start: new Date(today.getFullYear(), today.getMonth(), 1), end: new Date(today.getFullYear(), today.getMonth() + 1, 0) };
  if (period === 'year') return { start: new Date(today.getFullYear(), 0, 1), end: new Date(today.getFullYear(), 11, 31) };
  return null;
}

export function inPeriod(dateStr: string | undefined, period: Period): boolean {
  if (period === 'all') return true;
  const range = getPeriodRange(period);
  const d = parseLocalDate(dateStr);
  if (!d || !range) return false;
  return d >= range.start && d <= range.end;
}

export function todayLocal(): Date {
  return parseLocalDate(todayStr())!;
}

export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function addMonthsClamped(baseDate: Date, monthsToAdd: number): Date {
  const y = baseDate.getFullYear();
  const m = baseDate.getMonth() + monthsToAdd;
  const targetYear = y + Math.floor(m / 12);
  const targetMonth = ((m % 12) + 12) % 12;
  const day = Math.min(baseDate.getDate(), daysInMonth(targetYear, targetMonth));
  return new Date(targetYear, targetMonth, day);
}

export { parseLocalDate };
