import React from 'react';
import type { Currency } from '../../store/StoreProvider';
import { convertToUSD, type FxRatesUSDState, type FxState } from '../../utils/fx';
import { fmtDate, fmtMoney } from '../../utils/format';
import { colorForCategory } from '../../utils/palette';
import { daysInMonth, getPeriodRange, todayLocal, type Period } from '../../utils/period';
import { CalendarGrid, type CalendarCell } from '../charts/CalendarGrid';
import { PieChart } from '../charts/PieChart';

type Row = { date: string; category: string; amount: number; currency: Currency };

type CategoryBreakdownProps = {
  rows: Row[];
  period: Period;
  view: 'pie' | 'calendar';
  isIncome: boolean;
  fx: FxState;
  fxRatesUSD: FxRatesUSDState;
};

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export const CategoryBreakdown: React.FC<CategoryBreakdownProps> = ({ rows, period, view, isIncome, fx, fxRatesUSD }) => {
  const totalArs = rows.filter((r) => (r.currency || 'USD') === 'ARS').reduce((a, r) => a + r.amount, 0);
  const totalUsd = rows.filter((r) => (r.currency || 'USD') === 'USD').reduce((a, r) => a + r.amount, 0);
  const cls = isIncome ? 'text-green' : 'text-red';

  return (
    <div>
      <div style={{ display: 'flex', gap: 16, marginBottom: 12, fontSize: 13 }}>
        <span>Total ARS: <span className={cls}>{fmtMoney(totalArs, 'ARS')}</span></span>
        <span>Total USD: <span className={cls}>{fmtMoney(totalUsd, 'USD')}</span></span>
      </div>
      {view === 'pie' ? <PieBreakdown rows={rows} fx={fx} fxRatesUSD={fxRatesUSD} /> : <CalendarBreakdown rows={rows} period={period} fx={fx} fxRatesUSD={fxRatesUSD} />}
    </div>
  );
};

const PieBreakdown: React.FC<{ rows: Row[]; fx: FxState; fxRatesUSD: FxRatesUSDState }> = ({ rows, fx, fxRatesUSD }) => {
  const byCategory: Record<string, number> = {};
  rows.forEach((r) => {
    const v = convertToUSD(r.amount, r.currency, fx, fxRatesUSD);
    if (v === null) return;
    byCategory[r.category] = (byCategory[r.category] || 0) + v;
  });
  const entries = Object.keys(byCategory).map((c) => ({ label: c, value: byCategory[c], color: colorForCategory(c) }));
  return <PieChart entries={entries} />;
};

const CalendarBreakdown: React.FC<{ rows: Row[]; period: Period; fx: FxState; fxRatesUSD: FxRatesUSDState }> = ({ rows, period, fx, fxRatesUSD }) => {
  if (period === 'day' || period === 'all') {
    if (!rows.length) return <div className="info-note">Sin movimientos en este rango.</div>;
    const sorted = [...rows].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    return (
      <div className="table-wrap">
        <table>
          <thead><tr><th>Fecha</th><th>Categoría</th><th>Monto</th></tr></thead>
          <tbody>
            {sorted.map((r, i) => <tr key={i}><td>{fmtDate(r.date)}</td><td>{r.category}</td><td>{fmtMoney(r.amount, r.currency)}</td></tr>)}
          </tbody>
        </table>
      </div>
    );
  }

  const totalsByDay: Record<string, number> = {};
  rows.forEach((r) => { const v = convertToUSD(r.amount, r.currency, fx, fxRatesUSD); if (v !== null) totalsByDay[r.date] = (totalsByDay[r.date] || 0) + v; });

  let cells: CalendarCell[] = [];
  let monthsMode = false;

  if (period === 'week') {
    const range = getPeriodRange('week')!;
    const labels = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    cells = labels.map((label, i) => {
      const d = new Date(range.start.getFullYear(), range.start.getMonth(), range.start.getDate() + i);
      const ds = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      return { label, value: totalsByDay[ds] ? fmtMoney(totalsByDay[ds], 'USD') : '—' };
    });
  } else if (period === 'month') {
    const today = todayLocal();
    const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startPad = firstOfMonth.getDay() === 0 ? 6 : firstOfMonth.getDay() - 1;
    const totalDays = daysInMonth(today.getFullYear(), today.getMonth());
    for (let i = 0; i < startPad; i++) cells.push({ empty: true });
    for (let day = 1; day <= totalDays; day++) {
      const ds = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(day)}`;
      cells.push({ label: String(day), value: totalsByDay[ds] ? fmtMoney(totalsByDay[ds], 'USD') : '—' });
    }
  } else if (period === 'year') {
    monthsMode = true;
    const totalsByMonth: Record<string, number> = {};
    rows.forEach((r) => { const v = convertToUSD(r.amount, r.currency, fx, fxRatesUSD); if (v !== null) { const mk = (r.date || '').slice(0, 7); totalsByMonth[mk] = (totalsByMonth[mk] || 0) + v; } });
    const y = todayLocal().getFullYear();
    const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    cells = monthNames.map((label, m) => {
      const mk = `${y}-${pad(m + 1)}`;
      return { label, value: totalsByMonth[mk] ? fmtMoney(totalsByMonth[mk], 'USD') : '—' };
    });
  }

  return <CalendarGrid cells={cells} monthsMode={monthsMode} />;
};
