import React from 'react';
import { useStore } from '../store/StoreProvider';
import { CrudModule } from '../components/crud/CrudModule';
import type { CrudColumn, CrudField } from '../components/crud/types';
import type { Liability } from '../store/StoreProvider';
import { fmtDate, fmtMoney, num } from '../utils/format';

const CURRENCIES = ['USD', 'ARS', 'EUR', 'BRL', 'CHF', 'GBP'];
const STATUS_CLASS: Record<string, string> = { Activo: 'badge-activo', Pagado: 'badge-pagado', 'En mora': 'badge-enmora' };

const fields: CrudField<Liability>[] = [
  { key: 'name', label: 'Nombre', type: 'text', required: true },
  { key: 'type', label: 'Tipo', type: 'select', required: true, options: ['Tarjeta', 'Préstamo personal', 'Hipoteca', 'Crédito prendario', 'Deuda familiar', 'Deuda comercial'] },
  { key: 'creditor', label: 'Acreedor', type: 'text' },
  { key: 'originalAmount', label: 'Monto original', type: 'number', step: 'any' },
  { key: 'pendingBalance', label: 'Saldo pendiente', type: 'number', required: true, step: 'any' },
  { key: 'currency', label: 'Moneda', type: 'select', required: true, options: CURRENCIES },
  { key: 'rate', label: 'Tasa (TNA %)', type: 'number', step: 'any', default: () => 0 },
  { key: 'installment', label: 'Cuota', type: 'number', step: 'any', default: () => 0 },
  { key: 'nextDueDate', label: 'Próximo vencimiento', type: 'date' },
  { key: 'status', label: 'Estado', type: 'select', required: true, options: ['Activo', 'Pagado', 'En mora'] },
];

const columns: CrudColumn<Liability>[] = [
  { key: 'name', label: 'Nombre', render: (r) => r.name },
  { key: 'creditor', label: 'Acreedor', render: (r) => r.creditor },
  { key: 'pendingBalance', label: 'Saldo', render: (r) => fmtMoney(r.pendingBalance, r.currency) },
  { key: 'rate', label: 'Tasa', render: (r) => `${num(r.rate).toFixed(2)}%` },
  { key: 'nextDueDate', label: 'Vencimiento', render: (r) => fmtDate(r.nextDueDate) },
  { key: 'status', label: 'Estado', render: (r) => <span className={`badge ${STATUS_CLASS[r.status] || ''}`}>{r.status}</span> },
];

export const Liabilities: React.FC = () => {
  const { db, updateDB } = useStore();

  const handleSave = (row: Liability, isEdit: boolean) => {
    updateDB((draft) => ({ liabilities: isEdit ? draft.liabilities.map((l) => (l.id === row.id ? row : l)) : [...draft.liabilities, row] }));
  };
  const handleDelete = (id: string) => {
    updateDB((draft) => ({ liabilities: draft.liabilities.filter((l) => l.id !== id) }));
  };

  return (
    <section className="section active">
      <div className="topbar">
        <div>
          <h1 className="page-title">💳 Pasivos</h1>
          <div className="page-sub">Deudas y préstamos</div>
        </div>
      </div>

      <CrudModule
        title="Deudas y préstamos"
        singular="Pasivo"
        rows={db.liabilities}
        fields={fields}
        columns={columns}
        searchKeys={['name', 'creditor', 'type']}
        sortKey="nextDueDate"
        sortDir="asc"
        onSave={handleSave}
        onDelete={handleDelete}
      />
    </section>
  );
};
