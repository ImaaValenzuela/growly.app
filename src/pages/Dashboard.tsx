import React from 'react';
import { useStore } from '../store/StoreProvider';
import { StatCard } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { RefreshIcon, WarningIcon } from '../components/common/icons';
import { BarChart } from '../components/charts/BarChart';
import { LineAreaChart } from '../components/charts/LineAreaChart';
import { MultiLineChart } from '../components/charts/MultiLineChart';
import { PieChart } from '../components/charts/PieChart';
import { fetchCryptoPrices, computeCryptoPositions } from '../utils/crypto';
import { fetchDolarRates, fetchFxRatesUSD } from '../utils/dolar';
import { fetchStockPrices, computeStockPositions } from '../utils/stocks';
import { computeCashflow12m } from '../utils/cashflow';
import { computeBenchmarkComparison } from '../utils/benchmarks';
import { computeTotals, upsertTodaySnapshot } from '../utils/totals';
import { fmtMoney } from '../utils/format';
import { CATEGORY_PALETTE } from '../utils/palette';

const HISTORY_RANGES: [string, string][] = [['7', 'Semana'], ['30', 'Mes'], ['365', 'Año'], ['all', 'Todo']];

export const Dashboard: React.FC = () => {
  const { db, updateDB } = useStore();
  const [historyRange, setHistoryRange] = React.useState('30');
  const [refreshing, setRefreshing] = React.useState(false);

  const totals = React.useMemo(() => computeTotals(db), [db]);

  React.useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    const existing = db.netWorthHistory.find((h) => h.date === today);
    if (existing && existing.netWorthUSD === totals.netWorthUSD && existing.totalAssetsUSD === totals.totalAssetsUSD && existing.totalLiabilitiesUSD === totals.totalLiabilitiesUSD) {
      return;
    }
    updateDB((draft) => ({ netWorthHistory: upsertTodaySnapshot(draft.netWorthHistory, totals) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totals.netWorthUSD, totals.totalAssetsUSD, totals.totalLiabilitiesUSD]);

  const refreshAll = async () => {
    setRefreshing(true);
    const cryptoPositions = computeCryptoPositions(db.crypto, db.cryptoPricesCache);
    const stockPositions = computeStockPositions(db.stocks, db.dividends, db.stockPricesCache, db.fx, db.fxRatesUSD);
    const [dolar, rates, crypto, stocks] = await Promise.all([
      fetchDolarRates(),
      fetchFxRatesUSD(),
      fetchCryptoPrices(cryptoPositions),
      fetchStockPrices(stockPositions, db.fx, db.fxRatesUSD, db.settings.twelveDataApiKey, db.settings.finnhubApiKey, db.settings.cedearMap),
    ]);
    updateDB((draft) => ({
      fx: { mep: dolar.mep, oficial: dolar.oficial, updatedAt: Date.now(), fetchFailed: dolar.failed },
      fxRatesUSD: { EUR: rates.EUR, BRL: rates.BRL, CHF: rates.CHF, GBP: rates.GBP, updatedAt: Date.now(), fetchFailed: rates.failed },
      cryptoFetchFailed: crypto.failed,
      ...(crypto.data ? { cryptoPricesCache: crypto.data, cryptoPricesUpdatedAt: Date.now() } : {}),
      stockFetchFailed: stocks.failed,
      stockPricesUpdatedAt: Date.now(),
      stockPricesCache: { ...draft.stockPricesCache, ...stocks.updates },
    }));
    setRefreshing(false);
  };

  const mep = db.fx.mep || db.fx.oficial || 1000;

  const allocationEntries = [
    { label: 'Criptomonedas', value: totals.cryptoUSD, color: CATEGORY_PALETTE[0] },
    { label: 'Minería', value: totals.miningUSD, color: CATEGORY_PALETTE[8] },
    { label: 'Acciones/CEDEARs', value: totals.stocksUSD, color: CATEGORY_PALETTE[1] },
    { label: 'Bienes Raíces', value: totals.realEstateUSD, color: CATEGORY_PALETTE[2] },
    { label: 'Zurich', value: totals.zurichUSD, color: CATEGORY_PALETTE[3] },
    { label: 'Ahorro USD', value: totals.savingsUsdUSD, color: CATEGORY_PALETTE[4] },
    { label: 'Pesos', value: totals.pesosUSD, color: CATEGORY_PALETTE[5] },
    { label: 'Otros', value: totals.otrosUSD, color: CATEGORY_PALETTE[6] },
  ];

  const historyPoints = React.useMemo(() => {
    let hist = db.netWorthHistory;
    if (historyRange !== 'all') {
      const days = parseInt(historyRange, 10);
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - days);
      const cutoffStr = cutoff.toISOString().slice(0, 10);
      hist = hist.filter((h) => h.date >= cutoffStr);
    }
    return hist.map((h) => ({ date: h.date, value: h.netWorthUSD }));
  }, [db.netWorthHistory, historyRange]);

  const cashflowCols = React.useMemo(() => computeCashflow12m(db).map((c) => ({
    label: c.label, bars: [{ value: c.income, color: '#34d17a' }, { value: c.expense, color: '#ff6259' }],
  })), [db]);

  const comp = React.useMemo(() => computeBenchmarkComparison(db.netWorthHistory, db.benchmarkCache), [db.netWorthHistory, db.benchmarkCache]);
  const benchmarkSeries = React.useMemo(() => {
    if (!comp) return [];
    const t0 = new Date(comp.firstDate).getTime();
    const toDays = (d: string) => (new Date(d).getTime() - t0) / 86400000;
    return [
      { label: 'Tu patrimonio', color: '#409cff', points: comp.patrimonio.map((p) => ({ x: toDays(p.date), value: p.value })) },
      ...(comp.sp500 ? [{ label: 'S&P 500', color: '#e0b23d', points: comp.sp500.map((p) => ({ x: toDays(p.date), value: p.value })) }] : []),
      ...(comp.inflacion ? [{ label: 'Inflación (AR)', color: '#ff6259', dashed: true, points: comp.inflacion.map((p) => ({ x: toDays(p.date), value: p.value })) }] : []),
    ];
  }, [comp]);

  return (
    <section className="section active">
      <div className="topbar">
        <div>
          <h1 className="page-title">🏠 Dashboard</h1>
          <div className="page-sub">Resumen de tu patrimonio</div>
        </div>
        <Button icon={<RefreshIcon />} onClick={refreshAll} disabled={refreshing}>
          {refreshing ? 'Actualizando...' : 'Actualizar cotizaciones'}
        </Button>
      </div>

      {(db.fx.fetchFailed || !mep) && (
        <div className="banner"><WarningIcon /><span>No se pudo actualizar el dólar MEP en vivo. Usando el último valor disponible.</span></div>
      )}
      {totals.unconverted.length > 0 && (
        <div className="banner">
          <WarningIcon />
          <span>No se pudieron convertir a USD (tasa no disponible), NO incluidos en los totales: {totals.unconverted.slice(0, 6).map((u) => `${u.label} (${u.currency})`).join(', ')}.</span>
        </div>
      )}

      <div className="grid-cards">
        <StatCard label="💎 Patrimonio Neto" value={fmtMoney(totals.netWorthUSD, 'USD')} valueColor="blue" subtext={`≈ ${fmtMoney(totals.netWorthUSD * mep, 'ARS')}`} />
        <StatCard label="📈 Activos Totales" value={fmtMoney(totals.totalAssetsUSD, 'USD')} valueColor="green" subtext="Cripto + Minería + Acciones + Inmuebles + Zurich + Ahorros" />
        <StatCard label="📉 Pasivos Totales" value={fmtMoney(totals.totalLiabilitiesUSD, 'USD')} valueColor="red" subtext={`${totals.liabCount} deuda(s) activa(s)`} />
        <StatCard label="🗓️ Balance del Mes" value={fmtMoney(totals.monthBalance, 'USD')} valueColor={totals.monthBalance >= 0 ? 'green' : 'red'} subtext={`Ingresos ${fmtMoney(totals.monthIncome, 'USD')} · Gastos ${fmtMoney(totals.monthExpense, 'USD')}`} />
      </div>

      <div className="charts-row">
        <div className="chart-card">
          <div className="chart-card-head">
            <div className="chart-title">Evolución del patrimonio</div>
            <div className="seg">
              {HISTORY_RANGES.map(([key, label]) => (
                <button key={key} className={historyRange === key ? 'active' : ''} onClick={() => setHistoryRange(key)}>{label}</button>
              ))}
            </div>
          </div>
          <LineAreaChart series={historyPoints} color="#409cff" />
        </div>
        <div className="chart-card">
          <div className="chart-card-head"><div className="chart-title">Distribución del patrimonio</div></div>
          <PieChart entries={allocationEntries} />
        </div>
      </div>

      <div className="charts-row">
        <div className="chart-card">
          <div className="chart-card-head"><div className="chart-title">Ingresos vs. Gastos (12 meses)</div></div>
          <BarChart cols={cashflowCols} />
        </div>
        <div className="chart-card">
          <div className="chart-card-head"><div className="chart-title">Patrimonio vs. benchmarks</div></div>
          {comp && comp.patrimonio.length >= 2 ? <MultiLineChart seriesList={benchmarkSeries} /> : <div className="info-note">Necesitás al menos 2 días de historial. Actualizá los benchmarks desde Indicadores.</div>}
        </div>
      </div>
    </section>
  );
};
