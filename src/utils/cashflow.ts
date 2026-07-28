import type { DBState } from '../store/StoreProvider';
import { convertToUSD } from './fx';

export type CashflowColumn = { label: string; income: number; expense: number };

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function computeCashflow12m(db: DBState): CashflowColumn[] {
  const months: string[] = [];
  const now = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`);
  }

  const incomeByMonth: Record<string, number> = {};
  const expenseByMonth: Record<string, number> = {};

  [...db.incomes, ...db.dividends.map((d) => ({ date: d.date, amount: d.amount, currency: d.currency }))].forEach((i) => {
    const mk = (i.date || '').slice(0, 7);
    const v = convertToUSD(i.amount, i.currency, db.fx, db.fxRatesUSD);
    if (v !== null) incomeByMonth[mk] = (incomeByMonth[mk] || 0) + v;
  });
  db.expenses.forEach((e) => {
    const mk = (e.date || '').slice(0, 7);
    const v = convertToUSD(e.amount, e.currency, db.fx, db.fxRatesUSD);
    if (v !== null) expenseByMonth[mk] = (expenseByMonth[mk] || 0) + v;
  });

  return months.map((m) => {
    const [y, mo] = m.split('-');
    const d = new Date(parseInt(y, 10), parseInt(mo, 10) - 1, 1);
    const label = d.toLocaleDateString('es-AR', { month: 'short', year: '2-digit' });
    return { label, income: incomeByMonth[m] || 0, expense: expenseByMonth[m] || 0 };
  });
}
