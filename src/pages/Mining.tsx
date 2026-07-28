import React from 'react';
import { useStore } from '../store/StoreProvider';
import { StatCard } from '../components/common/Card';
import { CrudModule } from '../components/crud/CrudModule';
import type { CrudColumn, CrudField } from '../components/crud/types';
import type { MiningEquipment } from '../store/StoreProvider';
import { computeBookValue, computeMiningTotals } from '../utils/mining';
import { fmtDate, fmtMoney } from '../utils/format';

const fields: CrudField<MiningEquipment>[] = [
  { key: 'name', label: 'Nombre', type: 'text', required: true },
  { key: 'equipType', label: 'Tipo', type: 'select', required: true, options: ['ASIC', 'GPU'] },
  { key: 'purchaseDate', label: 'Fecha de compra', type: 'date', required: true },
  { key: 'purchasePrice', label: 'Precio de compra (USD)', type: 'number', required: true, step: 'any' },
  { key: 'usefulLifeMonths', label: 'Vida útil (meses)', type: 'number', step: 'any', default: () => 36 },
  { key: 'watts', label: 'Consumo (W)', type: 'number', step: 'any' },
  { key: 'hashrate', label: 'Hashrate', type: 'text' },
  { key: 'minedCurrency', label: 'Moneda minada', type: 'text' },
  { key: 'dailyProduction', label: 'Producción diaria', type: 'number', step: 'any' },
  { key: 'electricityCostKwh', label: 'Costo electricidad ($/kWh ARS)', type: 'number', step: 'any' },
];

const columns: CrudColumn<MiningEquipment>[] = [
  { key: 'name', label: 'Nombre', render: (r) => r.name },
  { key: 'equipType', label: 'Tipo', render: (r) => r.equipType },
  { key: 'purchaseDate', label: 'Compra', render: (r) => fmtDate(r.purchaseDate) },
  { key: 'purchasePrice', label: 'Precio', render: (r) => fmtMoney(r.purchasePrice, 'USD') },
  { key: 'book', label: 'Valor de libro', render: (r) => fmtMoney(computeBookValue(r.purchasePrice, r.purchaseDate, r.usefulLifeMonths || 36), 'USD') },
  { key: 'watts', label: 'Consumo (W)', render: (r) => r.watts },
];

export const Mining: React.FC = () => {
  const { db, updateDB } = useStore();
  const totals = React.useMemo(() => computeMiningTotals(db.mining), [db.mining]);

  const handleSave = (row: MiningEquipment, isEdit: boolean) => {
    updateDB((draft) => ({
      mining: isEdit ? draft.mining.map((m) => (m.id === row.id ? row : m)) : [...draft.mining, row],
    }));
  };
  const handleDelete = (id: string) => {
    updateDB((draft) => ({ mining: draft.mining.filter((m) => m.id !== id) }));
  };

  return (
    <section className="section active">
      <div className="topbar">
        <div>
          <h1 className="page-title">⛏️ Minería</h1>
          <div className="page-sub">Equipos de minería y su valor de libro</div>
        </div>
      </div>

      <div className="grid-cards">
        <StatCard label="Inversión total" value={fmtMoney(totals.totalInvestment, 'USD')} />
        <StatCard label="Valor de libro" value={fmtMoney(totals.bookValue, 'USD')} valueColor="blue" />
        <StatCard label="Electricidad diaria" value={fmtMoney(totals.dailyElectricityARS, 'ARS')} />
      </div>

      <CrudModule
        title="Equipos"
        singular="Equipo"
        rows={db.mining}
        fields={fields}
        columns={columns}
        searchKeys={['name']}
        sortKey="purchaseDate"
        sortDir="desc"
        onSave={handleSave}
        onDelete={handleDelete}
      />
    </section>
  );
};
