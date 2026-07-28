import type { Currency, Dividend, StockPriceCacheEntry, StockTx } from '../store/StoreProvider';
import { convertToUSD, type FxRatesUSDState, type FxState } from './fx';
import { num } from './format';

// Live prices are only trusted if within 20x of avg cost, to guard against a bad/stale API response silently corrupting valuations.
function isPlausiblePrice(livePrice: number, avgCost: number): boolean {
  if (!(livePrice > 0)) return false;
  if (!(avgCost > 0)) return true;
  const ratio = livePrice / avgCost;
  return ratio >= 1 / 20 && ratio <= 20;
}

export type StockPosition = {
  key: string;
  ticker: string;
  market: string;
  instrumentType: string;
  qty: number;
  totalCost: number;
  realizedPL: number;
  currency: Currency;
  avgCost: number;
  currentPrice: number;
  priceSource: string;
  marketValue: number;
  unrealizedPL: number;
  roi: number | null;
  dividendYield: number | null;
};

function stockKey(market: string, ticker: string): string {
  return `${(market || '').toUpperCase().trim()}_${(ticker || '').toUpperCase().trim()}`;
}

export function computeStockPositions(
  txs: StockTx[],
  dividends: Dividend[],
  pricesCache: Record<string, StockPriceCacheEntry>,
  fx: FxState,
  fxRatesUSD: FxRatesUSDState
): StockPosition[] {
  const groups: Record<string, StockPosition> = {};
  const sorted = [...txs].sort((a, b) => (a.date || '').localeCompare(b.date || ''));

  sorted.forEach((t) => {
    const ticker = (t.ticker || '').toUpperCase().trim();
    const market = (t.market || 'BYMA').toUpperCase().trim();
    if (!ticker) return;
    const key = stockKey(market, ticker);
    if (!groups[key]) {
      groups[key] = {
        key, ticker, market, instrumentType: t.instrumentType || 'STOCK',
        qty: 0, totalCost: 0, realizedPL: 0, currency: t.currency || 'USD',
        avgCost: 0, currentPrice: 0, priceSource: 'costo', marketValue: 0, unrealizedPL: 0, roi: null, dividendYield: null,
      };
    }
    const g = groups[key];
    g.instrumentType = t.instrumentType || g.instrumentType;
    g.currency = t.currency || g.currency;
    const qty = num(t.quantity), price = num(t.price), fee = num(t.fee);
    if (t.type === 'BUY') {
      g.qty += qty; g.totalCost += qty * price + fee;
    } else if (t.type === 'SELL') {
      const avg = g.qty > 0 ? g.totalCost / g.qty : 0;
      const costRemoved = avg * qty;
      g.realizedPL += qty * price - fee - costRemoved;
      g.qty -= qty; g.totalCost -= costRemoved;
    }
    if (g.totalCost < 0) g.totalCost = 0;
  });

  const oneYearAgo = new Date();
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
  const oneYearAgoStr = oneYearAgo.toISOString().slice(0, 10);

  return Object.values(groups)
    .map((g) => {
      g.avgCost = g.qty > 0 ? g.totalCost / g.qty : 0;
      const cached = pricesCache[g.key];
      let live = cached && typeof cached.price === 'number' ? cached.price : null;
      if (live !== null && !isPlausiblePrice(live, g.avgCost)) live = null;
      g.currentPrice = live !== null ? live : g.avgCost;
      g.priceSource = live !== null ? (cached?.source || 'vivo') : 'costo';
      g.marketValue = g.qty * g.currentPrice;
      g.unrealizedPL = (g.currentPrice - g.avgCost) * g.qty;
      g.roi = g.avgCost > 0 ? ((g.currentPrice - g.avgCost) / g.avgCost) * 100 : null;
      const divSum = dividends
        .filter((d) => (d.ticker || '').toUpperCase().trim() === g.ticker && (d.date || '') >= oneYearAgoStr)
        .reduce((a, d) => a + (convertToUSD(d.amount, d.currency, fx, fxRatesUSD) || 0), 0);
      const mvUSD = convertToUSD(g.marketValue, g.currency, fx, fxRatesUSD);
      g.dividendYield = mvUSD && mvUSD > 0 ? (divSum / mvUSD) * 100 : null;
      return g;
    })
    .sort((a, b) => a.ticker.localeCompare(b.ticker));
}

const FETCH_TIMEOUT_MS = 10000;

function fetchWithTimeout(url: string): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  return fetch(url, { signal: controller.signal }).finally(() => clearTimeout(timer));
}

let bymaCache: { data: unknown; fetchedAt: number } = { data: null, fetchedAt: 0 };

async function fetchBymaData(): Promise<unknown> {
  if (bymaCache.data && Date.now() - bymaCache.fetchedAt < 60000) return bymaCache.data;
  const res = await fetchWithTimeout('https://open.bymadata.com.ar/vanoms-be-core/rest/api/bymadata/free/cedears');
  if (!res.ok) throw new Error(`http ${res.status}`);
  const data = await res.json();
  bymaCache = { data, fetchedAt: Date.now() };
  return data;
}

function findBymaPrice(data: unknown, ticker: string): number | null {
  const d = data as { data?: unknown[]; body?: unknown[]; result?: unknown[] } | unknown[];
  const arr: unknown[] = Array.isArray(d) ? d : (d as { data?: unknown[]; body?: unknown[]; result?: unknown[] }).data
    || (d as { data?: unknown[]; body?: unknown[]; result?: unknown[] }).body
    || (d as { data?: unknown[]; body?: unknown[]; result?: unknown[] }).result
    || [];
  if (!Array.isArray(arr)) return null;
  for (const row of arr) {
    const r = row as Record<string, unknown>;
    const sym = r.symbol || r.ticker || r.simbolo || r.especie;
    if (sym && String(sym).toUpperCase().trim() === ticker) {
      const price = r.last ?? r.trade ?? r.ultimoPrecio ?? r.precio ?? r.close;
      const p = parseFloat(String(price));
      if (!isNaN(p) && p > 0) return p;
    }
  }
  return null;
}

async function fetchTwelveDataPrice(
  p: StockPosition,
  tdKey: string | null,
  cedearMap: Record<string, string>
): Promise<StockPriceCacheEntry | null> {
  if (!tdKey) return null;
  const symbol = cedearMap[p.ticker] || p.ticker;
  const url = `https://api.twelvedata.com/price?symbol=${encodeURIComponent(symbol)}&mic_code=XBUE&apikey=${encodeURIComponent(tdKey)}`;
  try {
    const res = await fetchWithTimeout(url);
    if (!res.ok) throw new Error(`http ${res.status}`);
    const data = await res.json();
    const price = parseFloat(data?.price);
    if (!isNaN(price) && price > 0) return { price, source: 'Twelve Data', updatedAt: Date.now() };
    return null;
  } catch (e) {
    console.warn(`Twelve Data fallo para ${p.ticker}:`, e);
    return null;
  }
}

async function fetchFinnhubPrice(p: StockPosition, fhKey: string | null): Promise<StockPriceCacheEntry | null> {
  if (!fhKey) return null;
  const url = `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(p.ticker)}&token=${encodeURIComponent(fhKey)}`;
  try {
    const res = await fetchWithTimeout(url);
    if (!res.ok) throw new Error(`http ${res.status}`);
    const data = await res.json();
    const price = typeof data?.c === 'number' ? data.c : NaN;
    if (!isNaN(price) && price > 0) return { price, source: 'Finnhub', updatedAt: Date.now() };
    return null;
  } catch (e) {
    console.warn(`Finnhub fallo para ${p.ticker}:`, e);
    return null;
  }
}

export async function fetchStockPrices(
  positions: StockPosition[],
  fx: FxState,
  fxRatesUSD: FxRatesUSDState,
  twelveDataApiKey: string | null,
  finnhubApiKey: string | null,
  cedearMap: Record<string, string>
): Promise<{ updates: Record<string, StockPriceCacheEntry>; failed: boolean }> {
  const openPositions = positions.filter((p) => p.qty > 0);
  const updates: Record<string, StockPriceCacheEntry> = {};
  if (!openPositions.length) return { updates, failed: false };

  const bymaPositions = openPositions.filter((p) => p.market === 'BYMA');
  const otherPositions = openPositions.filter((p) => p.market !== 'BYMA');
  let anyFailed = false;

  const resolveBymaPosition = async (p: StockPosition, bymaData: unknown | null) => {
    const priceArs = bymaData ? findBymaPrice(bymaData, p.ticker) : null;
    if (priceArs !== null) {
      const usd = convertToUSD(priceArs, 'ARS', fx, fxRatesUSD);
      if (usd !== null) {
        updates[p.key] = { price: usd, source: 'BYMA', updatedAt: Date.now() };
        return;
      }
    }
    const fallback = await fetchTwelveDataPrice(p, twelveDataApiKey, cedearMap);
    if (fallback) updates[p.key] = fallback;
    else anyFailed = true;
  };

  if (bymaPositions.length) {
    let bymaData: unknown | null = null;
    try {
      bymaData = await fetchBymaData();
    } catch (e) {
      console.warn('BYMA fallo, se intenta Twelve Data como respaldo:', e);
    }
    await Promise.all(bymaPositions.map((p) => resolveBymaPosition(p, bymaData)));
  }

  if (otherPositions.length) {
    await Promise.all(otherPositions.map(async (p) => {
      const result = await fetchFinnhubPrice(p, finnhubApiKey);
      if (result) updates[p.key] = result;
      else anyFailed = true;
    }));
  }

  return { updates, failed: anyFailed };
}
