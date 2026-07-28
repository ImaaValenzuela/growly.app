import type { CryptoTx } from '../store/StoreProvider';
import { num } from './format';

export const COINGECKO_ID_MAP: Record<string, string> = {
  BTC: 'bitcoin', ETH: 'ethereum', SOL: 'solana', USDT: 'tether', USDC: 'usd-coin', BNB: 'binancecoin',
  ADA: 'cardano', XRP: 'ripple', DOGE: 'dogecoin', DOT: 'polkadot', MATIC: 'matic-network', LTC: 'litecoin',
  AVAX: 'avalanche-2', LINK: 'chainlink', TRX: 'tron', NEXO: 'nexo',
};

export type CryptoPosition = {
  symbol: string;
  coingeckoId: string;
  qty: number;
  totalCost: number;
  avgCost: number;
  currentPrice: number;
  isLive: boolean;
  marketValue: number;
  unrealizedPL: number;
  roi: number | null;
  realizedPL: number;
};

// Live prices are only trusted if within 20x of avg cost, to guard against a bad/stale API response silently corrupting valuations.
function isPlausiblePrice(livePrice: number, avgCost: number): boolean {
  if (!(livePrice > 0)) return false;
  if (!(avgCost > 0)) return true;
  const ratio = livePrice / avgCost;
  return ratio >= 1 / 20 && ratio <= 20;
}

export function computeCryptoPositions(
  txs: CryptoTx[],
  pricesCache: Record<string, { usd: number }>
): CryptoPosition[] {
  const groups: Record<string, CryptoPosition> = {};
  const sorted = [...txs].sort((a, b) => (a.date || '').localeCompare(b.date || ''));

  sorted.forEach((t) => {
    const sym = (t.symbol || '').toUpperCase().trim();
    if (!sym) return;
    if (!groups[sym]) {
      groups[sym] = {
        symbol: sym,
        coingeckoId: COINGECKO_ID_MAP[sym] || sym.toLowerCase(),
        qty: 0, totalCost: 0, realizedPL: 0,
        avgCost: 0, currentPrice: 0, isLive: false, marketValue: 0, unrealizedPL: 0, roi: null,
      };
    }
    const g = groups[sym];
    const qty = num(t.quantity);
    const price = num(t.price);
    const fee = num(t.fee);

    switch (t.type) {
      case 'BUY':
      case 'TRANSFER':
      case 'STAKING':
      case 'AIRDROP':
      case 'FORK':
        g.qty += qty;
        g.totalCost += qty * price + (t.type === 'BUY' ? fee : 0);
        break;
      case 'SPLIT':
        g.qty += qty;
        break;
      case 'SELL': {
        const avg = g.qty > 0 ? g.totalCost / g.qty : 0;
        const costRemoved = avg * qty;
        g.realizedPL += qty * price - fee - costRemoved;
        g.qty -= qty;
        g.totalCost -= costRemoved;
        break;
      }
    }
    g.qty = parseFloat(g.qty.toFixed(8));
    if (g.totalCost < 0) g.totalCost = 0;
  });

  return Object.values(groups)
    .map((g) => {
      g.avgCost = g.qty > 0 ? g.totalCost / g.qty : 0;
      const cached = pricesCache[g.coingeckoId];
      let live = cached && typeof cached.usd === 'number' ? cached.usd : null;
      if (live !== null && !isPlausiblePrice(live, g.avgCost)) live = null;
      g.currentPrice = live !== null ? live : g.avgCost;
      g.isLive = live !== null;
      g.marketValue = g.qty * g.currentPrice;
      g.unrealizedPL = (g.currentPrice - g.avgCost) * g.qty;
      g.roi = g.avgCost > 0 ? ((g.currentPrice - g.avgCost) / g.avgCost) * 100 : null;
      return g;
    })
    .sort((a, b) => a.symbol.localeCompare(b.symbol));
}

const FETCH_TIMEOUT_MS = 10000;

export async function fetchCryptoPrices(
  positions: CryptoPosition[]
): Promise<{ data: Record<string, { usd: number }> | null; failed: boolean }> {
  const ids = Array.from(new Set(positions.map((p) => p.coingeckoId).filter(Boolean)));
  if (!ids.length) return { data: {}, failed: false };

  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(ids.join(','))}&vs_currencies=usd`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`http ${res.status}`);
    const data = await res.json();
    return { data, failed: false };
  } catch (e) {
    console.warn('CoinGecko fallo:', e);
    return { data: null, failed: true };
  } finally {
    clearTimeout(timer);
  }
}
