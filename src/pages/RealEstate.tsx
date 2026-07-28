import React from 'react';
import { useStore } from '../store/StoreProvider';
import { CrudModule } from '../components/crud/CrudModule';
import type { CrudColumn, CrudField } from '../components/crud/types';
import type { RealEstateProperty } from '../store/StoreProvider';
import { realEstateCurrentValue } from '../utils/realEstate';
import { fmtMoney, num } from '../utils/format';
import { Pct } from '../components/common/Pct';

const CURRENCIES = ['USD', 'ARS', 'EUR', 'BRL', 'CHF', 'GBP'];

const fields: CrudField<RealEstateProperty>[] = [
  { key: 'name', label: 'Nombre', type: 'text', required: true },
  { key: 'type', label: 'Tipo', type: 'select', required: true, options: ['Casa', 'Departamento', 'Terreno', 'Local', 'Otro'] },
  { key: 'address', label: 'Dirección', type: 'text' },
  { key: 'purchaseDate', label: 'Fecha de compra', type: 'date' },
  { key: 'purchasePrice', label: 'Valor de compra', type: 'number', required: true, step: 'any' },
  { key: 'currentValueManual', label: 'Valor actual manual', type: 'number', step: 'any' },
  { key: 'currency', label: 'Moneda', type: 'select', required: true, options: CURRENCIES },
  { key: 'monthlyRent', label: 'Alquiler mensual', type: 'number', step: 'any', default: () => 0 },
  { key: 'monthlyExpenses', label: 'Gastos mensuales', type: 'number', step: 'any', default: () => 0 },
  { key: 'annualTaxes', label: 'Impuestos anuales', type: 'number', step: 'any', default: () => 0 },
  { key: 'cultivo', label: 'Cultivo (revalorización automática)', type: 'select', options: ['Ninguno', 'Nogales', 'Pistachos'] },
  { key: 'plantingYear', label: 'Año de plantación (si hay cultivo)', type: 'number', step: '1' },
  { key: 'hectareas', label: 'Hectáreas (si hay cultivo)', type: 'number', step: 'any', default: () => 0.5 },
  { key: 'notes', label: 'Notas', type: 'textarea' },
];

const columns: CrudColumn<RealEstateProperty>[] = [
  { key: 'name', label: 'Nombre', render: (r) => <>{r.cultivo && r.cultivo !== 'Ninguno' ? '🌱 ' : ''}{r.name}</> },
  { key: 'type', label: 'Tipo', render: (r) => r.type },
  { key: 'valorActual', label: 'Valor actual', render: (r) => fmtMoney(realEstateCurrentValue(r), r.currency) },
  { key: 'monthlyRent', label: 'Alquiler/mes', render: (r) => fmtMoney(r.monthlyRent, r.currency) },
  {
    key: 'roi', label: 'ROI', render: (r) => {
      const vc = num(r.purchasePrice);
      if (vc <= 0) return '—';
      const va = realEstateCurrentValue(r);
      const roi = ((num(r.monthlyRent) * 12 - num(r.monthlyExpenses) * 12 - num(r.annualTaxes)) + (va - vc)) / vc * 100;
      return <Pct value={roi} />;
    },
  },
];

export const RealEstate: React.FC = () => {
  const { db, updateDB } = useStore();

  const handleSave = (row: RealEstateProperty, isEdit: boolean) => {
    updateDB((draft) => ({ realEstate: isEdit ? draft.realEstate.map((r) => (r.id === row.id ? row : r)) : [...draft.realEstate, row] }));
  };
  const handleDelete = (id: string) => {
    updateDB((draft) => ({ realEstate: draft.realEstate.filter((r) => r.id !== id) }));
  };

  return (
    <section className="section active">
      <div className="topbar">
        <div>
          <h1 className="page-title">🏡 Bienes Raíces</h1>
          <div className="page-sub">Propiedades y su valor actual</div>
        </div>
      </div>

      <CrudModule
        title="Propiedades"
        singular="Propiedad"
        rows={db.realEstate}
        fields={fields}
        columns={columns}
        searchKeys={['name', 'address']}
        sortKey="name"
        sortDir="asc"
        onSave={handleSave}
        onDelete={handleDelete}
      />
    </section>
  );
};
