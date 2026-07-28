import React from 'react';
import { useStore } from '../store/StoreProvider';
import { Card } from '../components/common/Card';
import { CategoryBreakdown } from '../components/common/CategoryBreakdown';
import { CrudModule } from '../components/crud/CrudModule';
import type { CrudColumn, CrudField } from '../components/crud/types';
import type { ExpenseItem } from '../store/StoreProvider';
import { fmtDate, fmtMoney, num, uid } from '../utils/format';
import { splitInstallments } from '../utils/installments';
import { inPeriod, type Period } from '../utils/period';

type ExpenseFormRow = ExpenseItem & { installmentsInput?: number };

const CURRENCIES = ['USD', 'ARS', 'EUR', 'BRL', 'CHF', 'GBP'];
const PERIODS: [Period, string][] = [['day', 'Día'], ['week', 'Semana'], ['month', 'Mes'], ['year', 'Año'], ['all', 'Todo']];

export const Expenses: React.FC = () => {
  const { db, updateDB } = useStore();
  const [period, setPeriod] = React.useState<Period>('month');
  const [category, setCategory] = React.useState('all');
  const [view, setView] = React.useState<'pie' | 'calendar'>('pie');

  const filterFn = React.useCallback(
    (r: ExpenseFormRow) => inPeriod(r.date, period) && (category === 'all' || r.category === category),
    [period, category]
  );
  const filteredRows = React.useMemo(() => db.expenses.filter(filterFn), [db.expenses, filterFn]);

  const fields: CrudField<ExpenseFormRow>[] = [
    { key: 'date', label: 'Fecha de compra', type: 'date', required: true },
    { key: 'category', label: 'Categoría', type: 'select', required: true, options: () => db.settings.expenseCategories },
    { key: 'amount', label: 'Monto total', type: 'number', required: true, step: 'any' },
    { key: 'currency', label: 'Moneda', type: 'select', required: true, options: CURRENCIES },
    { key: 'account', label: 'Cuenta', type: 'select', required: true, options: () => ['Efectivo', ...db.settings.bankAccounts] },
    { key: 'paymentMethod', label: 'Método de pago', type: 'select', required: true, options: ['Efectivo', 'Tarjeta de débito', 'Tarjeta de crédito'] },
    { key: 'installmentsInput', label: 'Cuotas (solo tarjeta de crédito)', type: 'number', step: '1', default: () => 1 },
    { key: 'description', label: 'Descripción', type: 'text' },
  ];

  const columns: CrudColumn<ExpenseFormRow>[] = [
    { key: 'date', label: 'Fecha', render: (r) => fmtDate(r.date) },
    { key: 'category', label: 'Categoría', render: (r) => r.category },
    { key: 'amount', label: 'Monto', render: (r) => <span className="text-red">{fmtMoney(r.amount, r.currency)}</span> },
    { key: 'paymentMethod', label: 'Método', render: (r) => r.paymentMethod },
    { key: 'installment', label: 'Cuota', render: (r) => (r.installmentNumber ? `${r.installmentNumber}/${r.installmentTotal}` : '—') },
    { key: 'description', label: 'Descripción', render: (r) => r.description },
  ];

  const handleSave = (row: ExpenseFormRow, isEdit: boolean) => {
    const installments = Math.max(1, Math.round(row.installmentsInput || 1));
    const rest: ExpenseFormRow = { ...row };
    delete rest.installmentsInput;
    const base: ExpenseItem = {
      ...rest,
      installmentNumber: rest.installmentNumber ?? null,
      installmentTotal: rest.installmentTotal ?? null,
      installmentGroupId: rest.installmentGroupId ?? null,
    };

    if (isEdit || base.paymentMethod !== 'Tarjeta de crédito' || installments <= 1) {
      updateDB((draft) => ({
        expenses: isEdit ? draft.expenses.map((e) => (e.id === base.id ? base : e)) : [...draft.expenses, base],
      }));
      return;
    }

    const groupId = uid();
    const newRows: ExpenseItem[] = splitInstallments(num(base.amount), installments, base.date).map((r) => ({
      ...base,
      id: uid(),
      date: r.date,
      amount: r.amount,
      installmentNumber: r.installmentNumber,
      installmentTotal: r.installmentTotal,
      installmentGroupId: groupId,
      description: `${base.description || ''} (Cuota ${r.installmentNumber}/${r.installmentTotal})`,
    }));
    updateDB((draft) => ({ expenses: [...draft.expenses, ...newRows] }));
  };

  const handleDelete = (id: string) => {
    updateDB((draft) => ({ expenses: draft.expenses.filter((e) => e.id !== id) }));
  };

  return (
    <section className="section active">
      <div className="topbar">
        <div>
          <h1 className="page-title">🧾 Gastos</h1>
          <div className="page-sub">Movimientos de gastos, con cuotas de tarjeta</div>
        </div>
      </div>

      <Card style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', marginBottom: 16 }}>
        <div className="seg">
          {PERIODS.map(([key, label]) => (
            <button key={key} className={period === key ? 'active' : ''} onClick={() => setPeriod(key)}>{label}</button>
          ))}
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} style={{ padding: '8px 10px', borderRadius: 9, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', fontFamily: 'inherit' }}>
          <option value="all">Todas las categorías</option>
          {db.settings.expenseCategories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </Card>

      <CrudModule
        title="Movimientos"
        singular="Gasto"
        rows={db.expenses}
        fields={fields}
        columns={columns}
        searchKeys={['category', 'description']}
        sortKey="date"
        sortDir="desc"
        filterFn={filterFn}
        emptyText="No hay gastos en este período/categoría."
        onSave={handleSave}
        onDelete={handleDelete}
      />

      <Card className="module-card">
        <div className="module-head">
          <div className="module-head-title">Desglose por categoría</div>
          <div className="tabs" style={{ margin: 0 }}>
            <button className={`tab-btn ${view === 'pie' ? 'active' : ''}`} onClick={() => setView('pie')}>Torta</button>
            <button className={`tab-btn ${view === 'calendar' ? 'active' : ''}`} onClick={() => setView('calendar')}>Calendario</button>
          </div>
        </div>
        <CategoryBreakdown rows={filteredRows} period={period} view={view} isIncome={false} fx={db.fx} fxRatesUSD={db.fxRatesUSD} />
      </Card>
    </section>
  );
};
