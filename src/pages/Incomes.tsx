import React from 'react';
import { useStore } from '../store/StoreProvider';
import { Card } from '../components/common/Card';
import { CategoryBreakdown } from '../components/common/CategoryBreakdown';
import { CrudModule } from '../components/crud/CrudModule';
import type { CrudColumn, CrudField } from '../components/crud/types';
import type { IncomeItem } from '../store/StoreProvider';
import { fmtDate, fmtMoney } from '../utils/format';
import { inPeriod, type Period } from '../utils/period';

const CURRENCIES = ['USD', 'ARS', 'EUR', 'BRL', 'CHF', 'GBP'];
const PERIODS: [Period, string][] = [['day', 'Día'], ['week', 'Semana'], ['month', 'Mes'], ['year', 'Año'], ['all', 'Todo']];

export const Incomes: React.FC = () => {
  const { db, updateDB } = useStore();
  const [period, setPeriod] = React.useState<Period>('month');
  const [category, setCategory] = React.useState('all');
  const [view, setView] = React.useState<'pie' | 'calendar'>('pie');

  const filterFn = React.useCallback(
    (r: IncomeItem) => inPeriod(r.date, period) && (category === 'all' || r.category === category),
    [period, category]
  );
  const filteredRows = React.useMemo(() => db.incomes.filter(filterFn), [db.incomes, filterFn]);

  const fields: CrudField<IncomeItem>[] = [
    { key: 'date', label: 'Fecha', type: 'date', required: true },
    { key: 'category', label: 'Categoría', type: 'select', required: true, options: () => db.settings.incomeCategories },
    { key: 'amount', label: 'Monto', type: 'number', required: true, step: 'any' },
    { key: 'currency', label: 'Moneda', type: 'select', required: true, options: CURRENCIES },
    { key: 'account', label: 'Cuenta', type: 'select', required: true, options: () => ['Efectivo', ...db.settings.bankAccounts] },
    { key: 'description', label: 'Descripción', type: 'text' },
  ];

  const columns: CrudColumn<IncomeItem>[] = [
    { key: 'date', label: 'Fecha', render: (r) => fmtDate(r.date) },
    { key: 'category', label: 'Categoría', render: (r) => r.category },
    { key: 'amount', label: 'Monto', render: (r) => <span className="text-green">{fmtMoney(r.amount, r.currency)}</span> },
    { key: 'account', label: 'Cuenta', render: (r) => r.account },
    { key: 'description', label: 'Descripción', render: (r) => r.description },
  ];

  const handleSave = (row: IncomeItem, isEdit: boolean) => {
    updateDB((draft) => ({ incomes: isEdit ? draft.incomes.map((i) => (i.id === row.id ? row : i)) : [...draft.incomes, row] }));
  };
  const handleDelete = (id: string) => {
    updateDB((draft) => ({ incomes: draft.incomes.filter((i) => i.id !== id) }));
  };

  return (
    <section className="section active">
      <div className="topbar">
        <div>
          <h1 className="page-title">💵 Ingresos</h1>
          <div className="page-sub">Movimientos de ingresos</div>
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
          {db.settings.incomeCategories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </Card>

      <CrudModule
        title="Movimientos"
        singular="Ingreso"
        rows={db.incomes}
        fields={fields}
        columns={columns}
        searchKeys={['category', 'description']}
        sortKey="date"
        sortDir="desc"
        filterFn={filterFn}
        emptyText="No hay ingresos en este período/categoría."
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
        <CategoryBreakdown rows={filteredRows} period={period} view={view} isIncome fx={db.fx} fxRatesUSD={db.fxRatesUSD} />
      </Card>
    </section>
  );
};
