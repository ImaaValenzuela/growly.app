import React from 'react';
import { useStore } from '../store/StoreProvider';
import { StatCard } from '../components/common/Card';
import { CrudModule } from '../components/crud/CrudModule';
import type { CrudColumn, CrudField } from '../components/crud/types';
import type { ZurichContribution } from '../store/StoreProvider';
import { computeZurichTotals } from '../utils/zurich';
import { fmtDate, fmtMoney } from '../utils/format';
import { Pct } from '../components/common/Pct';

const fields: CrudField<ZurichContribution>[] = [
  { key: 'date', label: 'Fecha', type: 'date', required: true },
  { key: 'amount', label: 'Monto', type: 'number', required: true, step: 'any', default: () => 300 },
  { key: 'currency', label: 'Moneda', type: 'select', required: true, options: ['USD', 'ARS'] },
  { key: 'fund', label: 'Fondo', type: 'select', required: true, options: ['Fondo 1', 'Fondo 2', 'Ambos'] },
  { key: 'notes', label: 'Notas', type: 'textarea' },
];

const columns: CrudColumn<ZurichContribution>[] = [
  { key: 'date', label: 'Fecha', render: (r) => fmtDate(r.date) },
  { key: 'amount', label: 'Monto', render: (r) => fmtMoney(r.amount, r.currency) },
  { key: 'fund', label: 'Fondo', render: (r) => r.fund },
  { key: 'notes', label: 'Notas', render: (r) => r.notes },
];

export const Zurich: React.FC = () => {
  const { db, updateDB } = useStore();
  const [valorInput, setValorInput] = React.useState('');
  const [editingValor, setEditingValor] = React.useState(false);

  const totals = React.useMemo(
    () => computeZurichTotals(db.zurich, db.zurichValorActual, db.fx, db.fxRatesUSD),
    [db.zurich, db.zurichValorActual, db.fx, db.fxRatesUSD]
  );
  const hasValor = typeof db.zurichValorActual.value === 'number';
  const gp = totals.valorActualUSD - totals.aportadoUSD;
  const roi = totals.aportadoUSD > 0 ? (gp / totals.aportadoUSD) * 100 : null;

  const handleSave = (row: ZurichContribution, isEdit: boolean) => {
    updateDB((draft) => ({ zurich: isEdit ? draft.zurich.map((z) => (z.id === row.id ? row : z)) : [...draft.zurich, row] }));
  };
  const handleDelete = (id: string) => {
    updateDB((draft) => ({ zurich: draft.zurich.filter((z) => z.id !== id) }));
  };

  const saveValorActual = () => {
    const n = parseFloat(valorInput);
    updateDB(() => ({ zurichValorActual: { value: isNaN(n) ? null : n, updatedAt: Date.now() } }));
    setEditingValor(false);
  };

  return (
    <section className="section active">
      <div className="topbar">
        <div>
          <h1 className="page-title">🛡️ Zurich</h1>
          <div className="page-sub">Aportes y valor actual del plan</div>
        </div>
      </div>

      <div className="grid-cards">
        <StatCard label="Aportado" value={fmtMoney(totals.aportadoUSD, 'USD')} />
        <StatCard
          label="Valor actual"
          value={hasValor ? fmtMoney(db.zurichValorActual.value as number, 'USD') : `${fmtMoney(totals.aportadoUSD, 'USD')} (ref. = aportado)`}
        />
        <StatCard label="G/P" value={fmtMoney(gp, 'USD')} valueColor={gp >= 0 ? 'green' : 'red'} />
        <StatCard label="ROI" value={hasValor ? <Pct value={roi} /> : 'Cargá el valor actual para ver el ROI real'} />
      </div>

      <div className="card" style={{ marginBottom: 16, display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <div className="field" style={{ maxWidth: 220 }}>
          <label>Valor actual (USD)</label>
          <input
            type="number"
            step="any"
            value={editingValor ? valorInput : (hasValor ? String(db.zurichValorActual.value) : '')}
            onFocus={() => { setEditingValor(true); setValorInput(hasValor ? String(db.zurichValorActual.value) : ''); }}
            onChange={(e) => setValorInput(e.target.value)}
          />
        </div>
        <button className="btn btn-primary btn-sm" onClick={saveValorActual}>Guardar valor actual</button>
      </div>

      <CrudModule
        title="Aportes"
        singular="Aporte"
        rows={db.zurich}
        fields={fields}
        columns={columns}
        searchKeys={['fund', 'notes']}
        sortKey="date"
        sortDir="desc"
        onSave={handleSave}
        onDelete={handleDelete}
      />
    </section>
  );
};
