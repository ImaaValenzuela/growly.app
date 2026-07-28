import React from 'react';
import { useStore } from '../store/StoreProvider';
import { CrudModule } from '../components/crud/CrudModule';
import type { CrudColumn, CrudField } from '../components/crud/types';
import type { SavingsAccount } from '../store/StoreProvider';
import { fmtMoney } from '../utils/format';

const CURRENCIES = ['USD', 'ARS', 'EUR', 'BRL', 'CHF', 'GBP'];

const fields: CrudField<SavingsAccount>[] = [
  { key: 'name', label: 'Nombre', type: 'text', required: true },
  { key: 'type', label: 'Tipo', type: 'select', required: true, options: ['Caja de ahorro', 'Efectivo físico', 'Caja de seguridad', 'Stablecoins', 'Money Market', 'Pesos cash'] },
  { key: 'currency', label: 'Moneda', type: 'select', required: true, options: CURRENCIES },
  { key: 'balance', label: 'Saldo', type: 'number', required: true, step: 'any' },
  { key: 'entity', label: 'Entidad/Wallet', type: 'text' },
  { key: 'notes', label: 'Notas', type: 'textarea' },
];

const columns: CrudColumn<SavingsAccount>[] = [
  { key: 'name', label: 'Nombre', render: (r) => r.name },
  { key: 'type', label: 'Tipo', render: (r) => r.type },
  { key: 'balance', label: 'Saldo', render: (r) => fmtMoney(r.balance, r.currency) },
  { key: 'entity', label: 'Entidad', render: (r) => r.entity },
];

export const Savings: React.FC = () => {
  const { db, updateDB } = useStore();

  const handleSave = (row: SavingsAccount, isEdit: boolean) => {
    updateDB((draft) => ({ savings: isEdit ? draft.savings.map((s) => (s.id === row.id ? row : s)) : [...draft.savings, row] }));
  };
  const handleDelete = (id: string) => {
    updateDB((draft) => ({ savings: draft.savings.filter((s) => s.id !== id) }));
  };

  return (
    <section className="section active">
      <div className="topbar">
        <div>
          <h1 className="page-title">💰 Ahorro en USD y Efectivo</h1>
          <div className="page-sub">Cuentas, efectivo y equivalentes</div>
        </div>
      </div>

      <CrudModule
        title="Cuentas"
        singular="Cuenta"
        rows={db.savings}
        fields={fields}
        columns={columns}
        searchKeys={['name', 'type', 'entity']}
        sortKey="name"
        sortDir="asc"
        onSave={handleSave}
        onDelete={handleDelete}
      />
    </section>
  );
};
