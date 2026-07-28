import type { DBState } from '../store/StoreProvider';
import { computeCryptoPositions } from './crypto';
import { convertToUSD } from './fx';
import { computeBookValue } from './mining';
import { num } from './format';
import { realEstateCurrentValue } from './realEstate';
import { computeStockPositions } from './stocks';
import { computeTotals } from './totals';

export function computeCAGR(db: DBState): number | null {
  const hist = db.netWorthHistory.filter((h) => h.netWorthUSD > 0);
  if (hist.length < 2) return null;
  const first = hist[0], last = hist[hist.length - 1];
  const days = (new Date(last.date).getTime() - new Date(first.date).getTime()) / 86400000;
  if (days < 7) return null;
  const years = days / 365.25;
  return Math.pow(last.netWorthUSD / first.netWorthUSD, 1 / years) - 1;
}

type Cashflow = { date: Date; amount: number };

function xirrNewton(cashflows: Cashflow[]): number | null {
  if (cashflows.length < 2) return null;
  const hasPos = cashflows.some((c) => c.amount > 0);
  const hasNeg = cashflows.some((c) => c.amount < 0);
  if (!hasPos || !hasNeg) return null;
  const t0 = cashflows[0].date;
  const npv = (rate: number) => cashflows.reduce((s, cf) => {
    const d = (cf.date.getTime() - t0.getTime()) / 86400000;
    return s + cf.amount / Math.pow(1 + rate, d / 365);
  }, 0);
  const dnpv = (rate: number) => cashflows.reduce((s, cf) => {
    const d = (cf.date.getTime() - t0.getTime()) / 86400000;
    const t = d / 365;
    if (t === 0) return s;
    return s - (t * cf.amount) / Math.pow(1 + rate, t + 1);
  }, 0);
  let rate = 0.1, converged = false;
  for (let i = 0; i < 200; i++) {
    const f = npv(rate), fp = dnpv(rate);
    if (Math.abs(fp) < 1e-12) break;
    let nr = rate - f / fp;
    if (!isFinite(nr) || nr <= -0.999) nr = (rate - 0.999) / 2;
    if (Math.abs(nr - rate) < 1e-9) { rate = nr; converged = true; break; }
    rate = nr;
  }
  if (!converged || !isFinite(rate) || Math.abs(npv(rate)) > 1) return null;
  return rate;
}

export function computeXIRR(db: DBState): number | null {
  const flows: Cashflow[] = [];
  db.crypto.forEach((t) => {
    const qty = num(t.quantity), price = num(t.price), fee = num(t.fee);
    if (t.type === 'BUY') flows.push({ date: new Date(t.date), amount: -(qty * price + fee) });
    else if (t.type === 'SELL') flows.push({ date: new Date(t.date), amount: qty * price - fee });
  });
  db.stocks.forEach((t) => {
    const qty = num(t.quantity), price = num(t.price), fee = num(t.fee);
    const amt = qty * price + (t.type === 'BUY' ? fee : -fee);
    const usd = convertToUSD(amt, t.currency, db.fx, db.fxRatesUSD);
    if (usd === null) return;
    flows.push({ date: new Date(t.date), amount: t.type === 'BUY' ? -usd : usd });
  });
  db.realEstate.forEach((r) => {
    if (!r.purchaseDate) return;
    const usd = convertToUSD(num(r.purchasePrice), r.currency, db.fx, db.fxRatesUSD);
    if (usd === null) return;
    flows.push({ date: new Date(r.purchaseDate), amount: -usd });
  });
  db.mining.forEach((m) => {
    if (!m.purchaseDate) return;
    flows.push({ date: new Date(m.purchaseDate), amount: -num(m.purchasePrice) });
  });
  const validFlows = flows.filter((f) => f.date instanceof Date && !isNaN(f.date.getTime()));
  if (!validFlows.length) return null;
  const totals = computeTotals(db);
  const terminal = totals.cryptoUSD + totals.stocksUSD + totals.realEstateUSD + totals.miningUSD;
  validFlows.push({ date: new Date(), amount: terminal });
  validFlows.sort((a, b) => a.date.getTime() - b.date.getTime());
  return xirrNewton(validFlows);
}

export function computeVolatilitySharpe(db: DBState): { volatility: number; sharpe: number | null; points: number } | null {
  const hist = db.netWorthHistory.filter((h) => h.netWorthUSD > 0);
  if (hist.length < 3) return null;
  const returns: { r: number; days: number }[] = [];
  let totalDays = 0;
  for (let i = 1; i < hist.length; i++) {
    const prev = hist[i - 1], cur = hist[i];
    const days = (new Date(cur.date).getTime() - new Date(prev.date).getTime()) / 86400000;
    if (days <= 0) continue;
    returns.push({ r: (cur.netWorthUSD - prev.netWorthUSD) / prev.netWorthUSD, days });
    totalDays += days;
  }
  if (returns.length < 2) return null;
  const avgDays = totalDays / returns.length;
  const mean = returns.reduce((a, x) => a + x.r, 0) / returns.length;
  const variance = returns.reduce((a, x) => a + Math.pow(x.r - mean, 2), 0) / (returns.length - 1);
  const stdPerPeriod = Math.sqrt(variance);
  const periodsPerYear = 365 / avgDays;
  const annualizedVol = stdPerPeriod * Math.sqrt(periodsPerYear);
  const annualizedReturn = mean * periodsPerYear;
  return { volatility: annualizedVol, sharpe: annualizedVol > 0 ? annualizedReturn / annualizedVol : null, points: hist.length };
}

export function computeMaxDrawdown(db: DBState): number | null {
  const hist = db.netWorthHistory.filter((h) => h.netWorthUSD > 0);
  if (!hist.length) return null;
  let peak = -Infinity, maxDD = 0;
  hist.forEach((h) => {
    if (h.netWorthUSD > peak) peak = h.netWorthUSD;
    if (peak > 0) { const dd = (h.netWorthUSD - peak) / peak; if (dd < maxDD) maxDD = dd; }
  });
  return maxDD;
}

export function computeSavingsRate12m(db: DBState): { rate: number; income: number; expense: number } | null {
  const cutoff = new Date();
  cutoff.setFullYear(cutoff.getFullYear() - 1);
  const cutoffStr = cutoff.toISOString().slice(0, 10);
  const incomeItems = [
    ...db.incomes.filter((i) => (i.date || '') >= cutoffStr),
    ...db.dividends.filter((d) => (d.date || '') >= cutoffStr).map((d) => ({ amount: d.amount, currency: d.currency })),
  ];
  let income = 0;
  incomeItems.forEach((i) => { const v = convertToUSD(i.amount, i.currency, db.fx, db.fxRatesUSD); if (v !== null) income += v; });
  let expense = 0;
  db.expenses.filter((e) => (e.date || '') >= cutoffStr).forEach((e) => { const v = convertToUSD(e.amount, e.currency, db.fx, db.fxRatesUSD); if (v !== null) expense += v; });
  if (income <= 0) return null;
  return { rate: ((income - expense) / income) * 100, income, expense };
}

export function computeConcentration(db: DBState): { name: string; value: number; pct: number }[] {
  const totals = computeTotals(db);
  const total = totals.totalAssetsUSD;
  if (total <= 0) return [];
  const holdings: { name: string; value: number }[] = [];
  computeCryptoPositions(db.crypto, db.cryptoPricesCache).forEach((p) => { if (p.qty > 0) holdings.push({ name: `Cripto: ${p.symbol}`, value: p.marketValue }); });
  computeStockPositions(db.stocks, db.dividends, db.stockPricesCache, db.fx, db.fxRatesUSD).forEach((p) => {
    if (p.qty > 0) { const v = convertToUSD(p.marketValue, p.currency, db.fx, db.fxRatesUSD); if (v !== null) holdings.push({ name: `Acción: ${p.ticker}`, value: v }); }
  });
  db.realEstate.forEach((r) => { const v = convertToUSD(realEstateCurrentValue(r), r.currency, db.fx, db.fxRatesUSD); if (v !== null) holdings.push({ name: `Inmueble: ${r.name}`, value: v }); });
  db.savings.forEach((s) => { const v = convertToUSD(s.balance, s.currency, db.fx, db.fxRatesUSD); if (v !== null) holdings.push({ name: `Ahorro: ${s.name}`, value: v }); });
  db.mining.forEach((m) => { holdings.push({ name: `Minería: ${m.name}`, value: computeBookValue(num(m.purchasePrice), m.purchaseDate, num(m.usefulLifeMonths) || 36) }); });
  if (totals.zurichUSD > 0) holdings.push({ name: 'Zurich', value: totals.zurichUSD });
  return holdings
    .filter((h) => h.value > 0)
    .map((h) => ({ name: h.name, value: h.value, pct: (h.value / total) * 100 }))
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 8);
}

export function computeInvestmentRanking(db: DBState): { name: string; roi: number }[] {
  const items: { name: string; roi: number }[] = [];
  computeCryptoPositions(db.crypto, db.cryptoPricesCache).forEach((p) => { if (p.qty > 0 && p.roi !== null) items.push({ name: `Cripto: ${p.symbol}`, roi: p.roi }); });
  computeStockPositions(db.stocks, db.dividends, db.stockPricesCache, db.fx, db.fxRatesUSD).forEach((p) => {
    if (p.qty > 0 && p.priceSource !== 'costo' && p.roi !== null) items.push({ name: `Acción: ${p.ticker}`, roi: p.roi });
  });
  db.realEstate.forEach((r) => {
    const vc = num(r.purchasePrice);
    if (vc <= 0) return;
    const va = realEstateCurrentValue(r);
    items.push({ name: `Inmueble: ${r.name}`, roi: ((va - vc) / vc) * 100 });
  });
  return items.sort((a, b) => b.roi - a.roi);
}
