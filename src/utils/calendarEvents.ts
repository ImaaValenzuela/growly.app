import type { DBState } from '../store/StoreProvider';
import { fmtMoney, num, todayStr } from './format';
import { addMonthsClamped, parseLocalDate } from './period';

export type CalendarEvent = { date: string; event: string; detail: string; amount: string };

function currentMonthKey(): string {
  return todayStr().slice(0, 7);
}

export function daysUntilLabel(dateStr: string): string {
  const d = parseLocalDate(dateStr);
  if (!d) return '—';
  const today = parseLocalDate(todayStr())!;
  const diffDays = Math.round((d.getTime() - today.getTime()) / 86400000);
  if (diffDays === 0) return 'Hoy';
  if (diffDays < 0) return `Vencido hace ${Math.abs(diffDays)} día(s)`;
  return `En ${diffDays} día(s)`;
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function computeCalendarEvents(db: DBState): CalendarEvent[] {
  const events: CalendarEvent[] = [];

  db.liabilities.filter((l) => l.status === 'Activo' && l.nextDueDate).forEach((l) => {
    events.push({ date: l.nextDueDate, event: `Vencimiento: ${l.name}`, detail: l.creditor || '', amount: fmtMoney(l.installment || l.pendingBalance, l.currency) });
  });

  db.goals.forEach((g) => {
    if (g.targetDate) {
      const restante = num(g.targetAmount) - num(g.currentAmount);
      events.push({ date: g.targetDate, event: `Meta: ${g.name}`, detail: 'Capital restante', amount: fmtMoney(restante, g.currency) });
    }
  });

  const today = parseLocalDate(todayStr())!;
  db.realEstate.forEach((r) => {
    if (num(r.monthlyRent) > 0) {
      const next = new Date(today.getFullYear(), today.getMonth() + 1, 1);
      const ds = `${next.getFullYear()}-${pad(next.getMonth() + 1)}-01`;
      events.push({ date: ds, event: `Cobro de alquiler: ${r.name}`, detail: 'Proyectado', amount: fmtMoney(r.monthlyRent, r.currency) });
    }
  });

  const mk = currentMonthKey();
  db.recurringGoals.filter((p) => p.status === 'Activo').forEach((p) => {
    const done = db.recurringContributions.some((c) => c.planId === p.id && c.month === mk);
    const day = Math.min(28, Math.max(1, num(p.dayOfMonth) || 1));
    const dueMonth = done ? new Date(today.getFullYear(), today.getMonth() + 1, day) : new Date(today.getFullYear(), today.getMonth(), day);
    const ds = `${dueMonth.getFullYear()}-${pad(dueMonth.getMonth() + 1)}-${pad(dueMonth.getDate())}`;
    events.push({ date: ds, event: `Aporte recurrente: ${p.name}`, detail: done ? 'Próximo mes' : 'Pendiente este mes', amount: fmtMoney(p.amount, p.currency) });
  });

  const subsCats = ['Suscripciones', 'Servicios'];
  const groups: Record<string, (typeof db.expenses)[number]> = {};
  db.expenses.filter((e) => subsCats.includes(e.category)).forEach((e) => {
    const key = `${e.category}|${e.description || ''}`;
    if (!groups[key] || groups[key].date < e.date) groups[key] = e;
  });
  Object.values(groups).forEach((e) => {
    const lastDate = parseLocalDate(e.date);
    if (!lastDate) return;
    const next = addMonthsClamped(lastDate, 1);
    const ds = `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`;
    events.push({ date: ds, event: `Suscripción/Servicio: ${e.description || e.category}`, detail: e.category, amount: fmtMoney(e.amount, e.currency) });
  });

  return events.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
}
