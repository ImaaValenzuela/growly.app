import type { DBState, NetWorthSnapshot } from '../store/StoreProvider';
import { computeCryptoPositions } from './crypto';
import { convertToUSD, type Unconverted } from './fx';
import { computeMiningTotals } from './mining';
import { num, todayStr } from './format';
import { realEstateCurrentValue } from './realEstate';
import { computeStockPositions } from './stocks';
import { computeZurichTotals } from './zurich';

export type Totals = {
  cryptoUSD: number;
  miningUSD: number;
  stocksUSD: number;
  realEstateUSD: number;
  zurichUSD: number;
  zurichAportadoUSD: number;
  savingsUsdUSD: number;
  pesosUSD: number;
  otrosUSD: number;
  totalAssetsUSD: number;
  totalLiabilitiesUSD: number;
  netWorthUSD: number;
  monthIncome: number;
  monthExpense: number;
  monthBalance: number;
  liabCount: number;
  unconverted: Unconverted[];
};

export function computeTotals(db: DBState): Totals {
  const { fx, fxRatesUSD } = db;
  let unconvertedAll: Unconverted[] = [];

  let cryptoUSD = 0;
  computeCryptoPositions(db.crypto, db.cryptoPricesCache).forEach((p) => { if (p.qty > 0) cryptoUSD += p.marketValue; });

  const mining = computeMiningTotals(db.mining);
  const miningUSD = mining.bookValue;

  let stocksUSD = 0;
  computeStockPositions(db.stocks, db.dividends, db.stockPricesCache, fx, fxRatesUSD).forEach((p) => {
    if (p.qty <= 0) return;
    const v = convertToUSD(p.marketValue, p.currency, fx, fxRatesUSD);
    if (v === null) unconvertedAll.push({ label: `Acción ${p.ticker}`, currency: p.currency, amount: p.marketValue });
    else stocksUSD += v;
  });

  let realEstateUSD = 0;
  db.realEstate.forEach((r) => {
    const val = realEstateCurrentValue(r);
    const v = convertToUSD(val, r.currency || 'USD', fx, fxRatesUSD);
    if (v === null) unconvertedAll.push({ label: `Inmueble ${r.name}`, currency: r.currency, amount: val });
    else realEstateUSD += v;
  });

  const zurich = computeZurichTotals(db.zurich, db.zurichValorActual, fx, fxRatesUSD);
  unconvertedAll = unconvertedAll.concat(zurich.unconverted);
  const zurichUSD = zurich.valorActualUSD;

  let savingsUsdUSD = 0, pesosUSD = 0, otrosUSD = 0;
  db.savings.forEach((s) => {
    const cur = (s.currency || 'USD').toUpperCase();
    if (cur === 'USD') {
      savingsUsdUSD += num(s.balance);
    } else if (cur === 'ARS') {
      const v = convertToUSD(s.balance, 'ARS', fx, fxRatesUSD);
      if (v === null) unconvertedAll.push({ label: `Ahorro ${s.name}`, currency: 'ARS', amount: s.balance });
      else pesosUSD += v;
    } else {
      const v = convertToUSD(s.balance, cur, fx, fxRatesUSD);
      if (v === null) unconvertedAll.push({ label: `Ahorro ${s.name}`, currency: cur, amount: s.balance });
      else otrosUSD += v;
    }
  });

  const totalAssetsUSD = cryptoUSD + miningUSD + stocksUSD + realEstateUSD + zurichUSD + savingsUsdUSD + pesosUSD + otrosUSD;

  const liabItems = db.liabilities.filter((l) => l.status === 'Activo' && num(l.pendingBalance) > 0);
  let totalLiabilitiesUSD = 0;
  liabItems.forEach((l) => {
    const v = convertToUSD(l.pendingBalance, l.currency, fx, fxRatesUSD);
    if (v === null) unconvertedAll.push({ label: `Pasivo ${l.name}`, currency: l.currency, amount: l.pendingBalance });
    else totalLiabilitiesUSD += v;
  });

  const netWorthUSD = totalAssetsUSD - totalLiabilitiesUSD;

  const thisMonth = todayStr().slice(0, 7);
  const monthIncomeItems = db.incomes.filter((i) => (i.date || '').slice(0, 7) === thisMonth);
  const monthDivItems = db.dividends
    .filter((d) => (d.date || '').slice(0, 7) === thisMonth)
    .map((d) => ({ amount: d.amount, currency: d.currency }));
  let monthIncome = 0;
  [...monthIncomeItems, ...monthDivItems].forEach((i) => {
    const v = convertToUSD(i.amount, i.currency, fx, fxRatesUSD);
    if (v !== null) monthIncome += v;
    else unconvertedAll.push({ label: 'Ingreso/Dividendo', currency: i.currency, amount: i.amount });
  });
  const monthExpenseItems = db.expenses.filter((e) => (e.date || '').slice(0, 7) === thisMonth);
  let monthExpense = 0;
  monthExpenseItems.forEach((e) => {
    const v = convertToUSD(e.amount, e.currency, fx, fxRatesUSD);
    if (v !== null) monthExpense += v;
    else unconvertedAll.push({ label: 'Gasto', currency: e.currency, amount: e.amount });
  });

  return {
    cryptoUSD, miningUSD, stocksUSD, realEstateUSD,
    zurichUSD, zurichAportadoUSD: zurich.aportadoUSD, savingsUsdUSD, pesosUSD, otrosUSD,
    totalAssetsUSD, totalLiabilitiesUSD, netWorthUSD,
    monthIncome, monthExpense, monthBalance: monthIncome - monthExpense,
    liabCount: liabItems.length, unconverted: unconvertedAll,
  };
}

export function upsertTodaySnapshot(history: NetWorthSnapshot[], totals: Totals): NetWorthSnapshot[] {
  const today = todayStr();
  const point: NetWorthSnapshot = {
    date: today,
    netWorthUSD: totals.netWorthUSD,
    totalAssetsUSD: totals.totalAssetsUSD,
    totalLiabilitiesUSD: totals.totalLiabilitiesUSD,
    breakdown: {
      crypto: totals.cryptoUSD, mining: totals.miningUSD, stocks: totals.stocksUSD, realEstate: totals.realEstateUSD,
      zurich: totals.zurichUSD, savingsUsd: totals.savingsUsdUSD, pesos: totals.pesosUSD, otros: totals.otrosUSD,
    },
  };
  const idx = history.findIndex((h) => h.date === today);
  const next = idx >= 0 ? history.map((h, i) => (i === idx ? point : h)) : [...history, point];
  return next.sort((a, b) => a.date.localeCompare(b.date));
}
