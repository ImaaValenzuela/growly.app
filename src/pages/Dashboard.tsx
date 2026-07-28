import React from 'react';
import { useStore } from '../store/StoreProvider';
import { StatCard } from '../components/common/Card';
import { Button } from '../components/common/Button';

export const Dashboard: React.FC = () => {
  const { db } = useStore();

  // En el HTML original había un sistema complejo de cálculo de assets y liabilities.
  // Como estamos portando, aquí puedes usar placeholders e ir integrando la lógica después.
  
  // Fake calculation based on what we would have read from DB
  const totalAssets = 0; // db.crypto + db.stocks + db.realEstate etc.
  const totalLiabilities = 0; // db.liabilities.reduce(...)
  const netWorth = totalAssets - totalLiabilities;
  const monthBalance = 0; // incomes - expenses current month

  const formatUsd = (val: number) => `$ ${val.toFixed(2)}`;

  return (
    <section className="section active">
      <div className="topbar">
        <div>
          <h1 className="page-title">🏠 Dashboard</h1>
          <div className="page-sub">Resumen de tu patrimonio</div>
        </div>
        <Button 
          icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7"/><polyline points="21,3 21,9 15,9"/></svg>}
          onClick={() => console.log("Refresh requested")}
        >
          Actualizar cotizaciones
        </Button>
      </div>

      <div className="grid-cards">
        <StatCard 
          label="💎 Patrimonio Neto" 
          value={formatUsd(netWorth)} 
          valueColor="blue" 
          subtext="≈ ARS 0" 
        />
        <StatCard 
          label="📈 Activos Totales" 
          value={formatUsd(totalAssets)} 
          valueColor="green" 
          subtext="Cripto + Minería + Acciones + Inmuebles + Zurich + Ahorros" 
        />
        <StatCard 
          label="📉 Pasivos Totales" 
          value={formatUsd(totalLiabilities)} 
          valueColor="red" 
          subtext="0 deuda(s) activa(s)" 
        />
        <StatCard 
          label="🗓️ Balance del Mes" 
          value={formatUsd(monthBalance)} 
          subtext="Ingresos vs. gastos (incl. dividendos)" 
        />
      </div>

      <div className="charts-row">
        <div className="chart-card">
          <div className="chart-card-head">
            <div className="chart-title">Evolución del patrimonio</div>
            <div className="seg" id="historyRangeSeg">
              <button data-range="7">Semana</button>
              <button data-range="30" className="active">Mes</button>
              <button data-range="365">Año</button>
              <button data-range="all">Todo</button>
            </div>
          </div>
          <div id="historyChartWrap" style={{ minHeight: '230px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-tertiary)' }}>
            Gráfico de evolución
          </div>
        </div>
        <div className="chart-card">
          <div className="chart-card-head">
            <div className="chart-title">Distribución del patrimonio</div>
          </div>
          <div id="allocationChartWrap" style={{ minHeight: '230px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-tertiary)' }}>
            Gráfico de torta
          </div>
        </div>
      </div>
    </section>
  );
};
