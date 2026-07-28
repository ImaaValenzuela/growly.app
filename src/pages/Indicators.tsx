import React from 'react';
import { useStore } from '../store/StoreProvider';
import { Card, StatCard } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { RefreshIcon } from '../components/common/icons';
import { MultiLineChart } from '../components/charts/MultiLineChart';
import { fetchInflacion, fetchSP500, computeBenchmarkComparison } from '../utils/benchmarks';
import {
  computeCAGR, computeConcentration, computeInvestmentRanking, computeMaxDrawdown,
  computeSavingsRate12m, computeVolatilitySharpe, computeXIRR,
} from '../utils/indicators';
import { computeTotals } from '../utils/totals';
import { fmtDate } from '../utils/format';
import { Pct } from '../components/common/Pct';

function pctStr(v: number | null, digits = 2): string {
  if (v === null || v === undefined || isNaN(v)) return '—';
  return `${v >= 0 ? '+' : ''}${v.toFixed(digits)}%`;
}
function pctCls(v: number | null): string {
  if (v === null || v === undefined || isNaN(v)) return '';
  return v >= 0 ? 'green' : 'red';
}

export const Indicators: React.FC = () => {
  const { db, updateDB } = useStore();
  const [loading, setLoading] = React.useState(false);

  const cagr = React.useMemo(() => computeCAGR(db), [db]);
  const xirr = React.useMemo(() => computeXIRR(db), [db]);
  const vs = React.useMemo(() => computeVolatilitySharpe(db), [db]);
  const dd = React.useMemo(() => computeMaxDrawdown(db), [db]);
  const totals = React.useMemo(() => computeTotals(db), [db]);
  const savingsRate = React.useMemo(() => computeSavingsRate12m(db), [db]);
  const concentration = React.useMemo(() => computeConcentration(db), [db]);
  const ranking = React.useMemo(() => computeInvestmentRanking(db), [db]);
  const comp = React.useMemo(() => computeBenchmarkComparison(db.netWorthHistory, db.benchmarkCache), [db.netWorthHistory, db.benchmarkCache]);

  const liquidez = totals.totalAssetsUSD > 0 ? ((totals.savingsUsdUSD + totals.pesosUSD) / totals.totalAssetsUSD) * 100 : null;
  const ratioAL = totals.totalLiabilitiesUSD > 0 ? totals.totalAssetsUSD / totals.totalLiabilitiesUSD : null;

  const refreshBenchmarks = async () => {
    setLoading(true);
    const [sp500, inflacion] = await Promise.all([fetchSP500(), fetchInflacion()]);
    updateDB((draft) => ({
      benchmarkCache: {
        sp500: sp500.series ?? draft.benchmarkCache.sp500,
        sp500Failed: sp500.failed,
        inflacion: inflacion.series ?? draft.benchmarkCache.inflacion,
        inflacionFailed: inflacion.failed,
        updatedAt: Date.now(),
      },
    }));
    setLoading(false);
  };

  const t0 = comp ? new Date(comp.firstDate).getTime() : 0;
  const toDays = (d: string) => (new Date(d).getTime() - t0) / 86400000;
  const series = comp ? [
    { label: 'Tu patrimonio', color: '#409cff', points: comp.patrimonio.map((p) => ({ x: toDays(p.date), value: p.value })) },
    ...(comp.sp500 ? [{ label: 'S&P 500', color: '#e0b23d', points: comp.sp500.map((p) => ({ x: toDays(p.date), value: p.value })) }] : []),
    ...(comp.inflacion ? [{ label: 'Inflación (AR)', color: '#ff6259', dashed: true, points: comp.inflacion.map((p) => ({ x: toDays(p.date), value: p.value })) }] : []),
  ] : [];

  return (
    <section className="section active">
      <div className="topbar">
        <div>
          <h1 className="page-title">📊 Indicadores y Riesgo</h1>
          <div className="page-sub">Métricas de rendimiento, riesgo y comparación contra benchmarks</div>
        </div>
        <Button icon={<RefreshIcon />} onClick={refreshBenchmarks} disabled={loading}>{loading ? 'Actualizando...' : 'Actualizar benchmarks'}</Button>
      </div>

      <div className="grid-cards">
        <StatCard label="CAGR del patrimonio" value={pctStr(cagr !== null ? cagr * 100 : null)} valueColor={pctCls(cagr !== null ? cagr * 100 : null) as 'green' | 'red' | undefined} subtext="Anualizado desde tu primer registro" />
        <StatCard label="TIR (money-weighted)" value={pctStr(xirr !== null ? xirr * 100 : null)} valueColor={pctCls(xirr !== null ? xirr * 100 : null) as 'green' | 'red' | undefined} subtext="Cripto+Acciones+Inmuebles+Minería" />
        <StatCard label="Volatilidad anualizada" value={vs ? `${(vs.volatility * 100).toFixed(2)}%` : '—'} subtext={`Basada en ${vs ? vs.points : 0} puntos de historial`} />
        <StatCard label="Ratio de Sharpe" value={vs && vs.sharpe !== null ? vs.sharpe.toFixed(2) : '—'} subtext="Tasa libre de riesgo = 0%" />
        <StatCard label="Drawdown máximo" value={dd !== null ? pctStr(dd * 100) : '—'} valueColor={dd !== null && dd < 0 ? 'red' : undefined} subtext="Peor caída desde un máximo histórico" />
        <StatCard label="Liquidez inmediata" value={liquidez !== null ? `${liquidez.toFixed(1)}%` : '—'} subtext="(Ahorro USD + Pesos) / Activos totales" />
        <StatCard label="Ratio Activos/Pasivos" value={ratioAL !== null ? `${ratioAL.toFixed(2)}x` : (totals.totalLiabilitiesUSD <= 0 ? 'Sin deudas' : '—')} />
        <StatCard
          label="Tasa de ahorro (12m)"
          value={savingsRate ? `${savingsRate.rate.toFixed(1)}%` : '—'}
          valueColor={savingsRate ? (pctCls(savingsRate.rate) as 'green' | 'red') : undefined}
          subtext={savingsRate ? `Ingresos ${savingsRate.income.toFixed(0)} USD · Gastos ${savingsRate.expense.toFixed(0)} USD` : 'Sin ingresos en 12 meses'}
        />
      </div>

      <Card className="module-card">
        <div className="module-head"><div className="module-head-title">Concentración de activos</div></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Activo</th><th>% del patrimonio</th></tr></thead>
            <tbody>
              {concentration.length === 0 ? (
                <tr className="empty-row"><td colSpan={2}>Sin datos suficientes todavía.</td></tr>
              ) : (
                concentration.map((c) => {
                  const alert = c.pct > 30;
                  return (
                    <tr key={c.name}>
                      <td>{c.name}{alert && <span className="pill" style={{ background: 'var(--red-soft)', color: 'var(--red)', borderColor: 'var(--red)', marginLeft: 6 }}>⚠ concentración</span>}</td>
                      <td className={alert ? 'text-red' : ''}>{c.pct.toFixed(1)}%</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="module-card">
        <div className="module-head"><div className="module-head-title">Ranking de inversiones por ROI</div></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Activo</th><th>ROI</th></tr></thead>
            <tbody>
              {ranking.length === 0 ? (
                <tr className="empty-row"><td colSpan={2}>Sin posiciones con costo conocido.</td></tr>
              ) : (
                ranking.map((r) => <tr key={r.name}><td>{r.name}</td><td><Pct value={r.roi} /></td></tr>)
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="module-card">
        <div className="module-head"><div className="module-head-title">Patrimonio vs. benchmarks</div></div>
        <div className="info-note">
          {db.benchmarkCache.updatedAt ? `Actualizado: ${new Date(db.benchmarkCache.updatedAt).toLocaleString('es-AR')}` : 'Sin actualizar todavía.'}
          {db.benchmarkCache.sp500Failed && ' · ⚠ S&P 500 (Stooq) no disponible ahora.'}
          {db.benchmarkCache.inflacionFailed && ' · ⚠ Inflación (ArgentinaDatos) no disponible ahora.'}
        </div>
        {comp && comp.patrimonio.length >= 2 ? <MultiLineChart seriesList={series} /> : <div className="info-note">Necesitás al menos 2 días de historial.</div>}
        <div className="table-wrap" style={{ marginTop: 12 }}>
          <table>
            <thead><tr><th>Serie</th><th>Desde</th><th>Rendimiento</th></tr></thead>
            <tbody>
              {!comp || comp.patrimonio.length < 2 ? (
                <tr className="empty-row"><td colSpan={3}>Necesitás más historial de patrimonio.</td></tr>
              ) : (
                <>
                  <tr><td>Tu patrimonio</td><td>{fmtDate(comp.firstDate)}</td><td><Pct value={comp.patrimonio[comp.patrimonio.length - 1].value - 100} /></td></tr>
                  <tr><td>S&amp;P 500</td>{comp.sp500 ? <><td>{fmtDate(comp.sp500[0].date)}</td><td><Pct value={comp.sp500[comp.sp500.length - 1].value - 100} /></td></> : <td className="text-muted" colSpan={2}>No disponible</td>}</tr>
                  <tr><td>Inflación (Argentina)</td>{comp.inflacion ? <><td>{fmtDate(comp.inflacion[0].date)}</td><td><Pct value={comp.inflacion[comp.inflacion.length - 1].value - 100} /></td></> : <td className="text-muted" colSpan={2}>No disponible</td>}</tr>
                </>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </section>
  );
};
