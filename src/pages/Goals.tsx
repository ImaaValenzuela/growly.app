import React from 'react';
import { useStore } from '../store/StoreProvider';
import { CrudModule } from '../components/crud/CrudModule';
import type { CrudColumn, CrudField } from '../components/crud/types';
import type { Goal, RecurringGoal } from '../store/StoreProvider';
import { fmtDate, fmtMoney, num, todayStr } from '../utils/format';

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

const goalFields: CrudField<Goal>[] = [
  { key: 'name', label: 'Nombre de la meta', type: 'text', required: true },
  { key: 'category', label: 'Categoría', type: 'select', required: true, options: ['Comprar inmueble', 'Fondo de emergencia', 'Libertad financiera', 'Capital para retiro', 'Viaje', 'Otro'] },
  { key: 'targetAmount', label: 'Capital objetivo', type: 'number', required: true, step: 'any' },
  { key: 'currentAmount', label: 'Capital actual', type: 'number', required: true, step: 'any', default: () => 0 },
  { key: 'currency', label: 'Moneda', type: 'select', required: true, options: ['USD', 'ARS'] },
  { key: 'targetDate', label: 'Fecha objetivo', type: 'date' },
  { key: 'notes', label: 'Notas', type: 'textarea' },
];

const goalColumns: CrudColumn<Goal>[] = [
  { key: 'name', label: 'Meta', render: (r) => r.name },
  { key: 'category', label: 'Categoría', render: (r) => r.category },
  { key: 'currentAmount', label: 'Actual', render: (r) => fmtMoney(r.currentAmount, r.currency) },
  { key: 'targetAmount', label: 'Objetivo', render: (r) => fmtMoney(r.targetAmount, r.currency) },
  {
    key: 'progress', label: 'Progreso', render: (r) => {
      const pct = num(r.targetAmount) > 0 ? clamp01(num(r.currentAmount) / num(r.targetAmount)) * 100 : 0;
      return (
        <div>
          <div className="progress-track"><div className={`progress-fill${pct >= 100 ? ' done' : ''}`} style={{ width: `${pct.toFixed(0)}%` }} /></div>
          <div className="progress-label">{pct.toFixed(0)}%</div>
        </div>
      );
    },
  },
  { key: 'targetDate', label: 'Fecha objetivo', render: (r) => fmtDate(r.targetDate) },
];

const recurringFields: CrudField<RecurringGoal>[] = [
  { key: 'name', label: 'Nombre', type: 'text', required: true },
  { key: 'amount', label: 'Monto mensual', type: 'number', required: true, step: 'any' },
  { key: 'currency', label: 'Moneda', type: 'select', required: true, options: ['USD', 'ARS'] },
  { key: 'destination', label: 'Destino', type: 'select', required: true, options: ['Ahorro en efectivo/cuenta', 'Bitcoin', 'USDT', 'CEDEARs', 'Otro'] },
  { key: 'destinationDetail', label: 'Detalle (ticker si es CEDEAR, u otro)', type: 'text' },
  { key: 'dayOfMonth', label: 'Día del mes objetivo (1-28)', type: 'number', step: '1', default: () => 1 },
  { key: 'status', label: 'Estado', type: 'select', required: true, options: ['Activo', 'Pausado'] },
];

function currentMonthKey(): string {
  return todayStr().slice(0, 7);
}

export const Goals: React.FC = () => {
  const { db, updateDB } = useStore();

  const handleSaveGoal = (row: Goal, isEdit: boolean) => {
    updateDB((draft) => ({ goals: isEdit ? draft.goals.map((g) => (g.id === row.id ? row : g)) : [...draft.goals, row] }));
  };
  const handleDeleteGoal = (id: string) => {
    updateDB((draft) => ({ goals: draft.goals.filter((g) => g.id !== id) }));
  };

  const handleSaveRecurring = (row: RecurringGoal, isEdit: boolean) => {
    updateDB((draft) => ({ recurringGoals: isEdit ? draft.recurringGoals.map((p) => (p.id === row.id ? row : p)) : [...draft.recurringGoals, row] }));
  };
  const handleDeleteRecurring = (id: string) => {
    updateDB((draft) => ({ recurringGoals: draft.recurringGoals.filter((p) => p.id !== id) }));
  };

  const markContribution = (plan: RecurringGoal) => {
    const mk = currentMonthKey();
    updateDB((draft) => {
      const idx = draft.recurringContributions.findIndex((c) => c.planId === plan.id && c.month === mk);
      const entry = { planId: plan.id, month: mk, date: todayStr(), amount: num(plan.amount), currency: plan.currency };
      const next = idx >= 0
        ? draft.recurringContributions.map((c, i) => (i === idx ? entry : c))
        : [...draft.recurringContributions, entry];
      return { recurringContributions: next };
    });
  };

  const recurringGoalStatus = (plan: RecurringGoal) => {
    const mk = currentMonthKey();
    const contrib = db.recurringContributions.find((c) => c.planId === plan.id && c.month === mk);
    return { done: !!contrib };
  };

  const recurringGoalStreak = (plan: RecurringGoal): number => {
    let streak = 0;
    let d = new Date();
    while (true) {
      const mk = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const contrib = db.recurringContributions.find((c) => c.planId === plan.id && c.month === mk);
      if (!contrib) break;
      streak++;
      d = new Date(d.getFullYear(), d.getMonth() - 1, 1);
    }
    return streak;
  };

  const recurringColumns: CrudColumn<RecurringGoal>[] = [
    { key: 'name', label: 'Nombre', render: (r) => r.name },
    { key: 'amount', label: 'Monto', render: (r) => fmtMoney(r.amount, r.currency) },
    { key: 'destination', label: 'Destino', render: (r) => r.destination },
    { key: 'status', label: 'Estado', render: (r) => r.status },
    {
      key: 'thisMonth', label: 'Este mes', render: (r) => {
        const s = recurringGoalStatus(r);
        return s.done ? <span className="badge badge-pagado">Cumplido</span> : <span className="badge badge-enmora">Pendiente</span>;
      },
    },
    { key: 'streak', label: 'Racha', render: (r) => `${recurringGoalStreak(r)} meses` },
    {
      key: 'action', label: '', render: (r) => {
        const s = recurringGoalStatus(r);
        return <button className="btn btn-sm" disabled={s.done} onClick={() => markContribution(r)}>{s.done ? 'Ya marcado' : 'Marcar aporte de este mes'}</button>;
      },
    },
  ];

  return (
    <section className="section active">
      <div className="topbar">
        <div>
          <h1 className="page-title">🎯 Objetivos Financieros</h1>
          <div className="page-sub">Metas de capital y aportes recurrentes</div>
        </div>
      </div>

      <CrudModule
        title="Metas de capital único"
        singular="Objetivo"
        rows={db.goals}
        fields={goalFields}
        columns={goalColumns}
        searchKeys={['name']}
        sortKey="targetDate"
        sortDir="asc"
        onSave={handleSaveGoal}
        onDelete={handleDeleteGoal}
      />

      <CrudModule
        title="Planes recurrentes"
        singular="Plan"
        rows={db.recurringGoals}
        fields={recurringFields}
        columns={recurringColumns}
        searchKeys={['name', 'destinationDetail']}
        sortKey="name"
        sortDir="asc"
        onSave={handleSaveRecurring}
        onDelete={handleDeleteRecurring}
      />
    </section>
  );
};
